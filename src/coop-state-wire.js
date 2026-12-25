// The relay bounds each signed message. Pack unusually large worlds without
// changing the normal state format, then split only when gzip alone isn't enough.
const FRAME_CHARS = 42000, PART_CHARS = 42000, MAX_PARTS = 12, MAX_BYTES = 2 * 1024 * 1024;
const encode = new TextEncoder(), decode = new TextDecoder('utf-8', { fatal: true });

function base64(bytes) {
  let s = '';
  for (let i=0;i<bytes.length;i+=8192) s+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(s);
}
export async function stateWire(frame) {
  const json=JSON.stringify(frame);
  if(json.length<=FRAME_CHARS)return [{kind:'state',body:frame}];
  let bytes=encode.encode(json), gz=false;
  if(bytes.length>MAX_BYTES)throw Error('Factory state is too large');
  if(typeof CompressionStream==='function'){
    const packed=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
    if(packed.length<bytes.length){bytes=packed;gz=true;}
  }
  const data=base64(bytes), total=Math.ceil(data.length/PART_CHARS);
  if(total>MAX_PARTS)throw Error('Factory state is too large to send');
  return Array.from({length:total},(_,i)=>({kind:'statePart',body:{
    n:frame.n,i,total,gz,data:data.slice(i*PART_CHARS,(i+1)*PART_CHARS),
  }}));
}

async function unpack(data,gz){
  const packed=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
  if(!gz)return JSON.parse(decode.decode(packed));
  const reader=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const chunks=[];let size=0;
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.length;
      if(size>MAX_BYTES){await reader.cancel();return null;}
      chunks.push(value);
    }
    const raw=new Uint8Array(size);
    let at=0;for(const c of chunks){raw.set(c,at);at+=c.length;}
    return JSON.parse(decode.decode(raw));
  } finally {reader.releaseLock();}
}
export function makeStateAssembler(){
  const pending=new Map();
  return async m=>{
    const {from,e,n,i,total,data,gz}=m;
    if(!Number.isSafeInteger(n)||n<1||!Number.isInteger(total)||total<1||total>MAX_PARTS||
      !Number.isInteger(i)||i<0||i>=total||typeof gz!=='boolean'||typeof data!=='string'||
      data.length<1||data.length>PART_CHARS||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))return null;
    const k=from+':'+e+':'+n;
    let rec=pending.get(k);
    if(!rec){
      if(pending.size>=4)pending.delete(pending.keys().next().value);
      rec={parts:new Array(total),total,gz,count:0};pending.set(k,rec);
    }
    if(rec.total!==total||rec.gz!==gz||rec.parts[i]!==undefined)return null;
    rec.parts[i]=data;
    if(++rec.count<total)return null;
    pending.delete(k);
    const frame=await unpack(rec.parts.join(''),gz);
    return frame?.n===n ? frame : null;
  };
}
