import { randomBytes, randomUUID } from 'node:crypto';

// Endast Vites lokala devserver. Ingen spelstatus lagras eller laddas upp.
export default function coopDevRelay() {
  const rooms = new Map(), codes=new Map();
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789', room=/^[a-f0-9]{48}$/, host=/^[a-f0-9]{64}$/, pin=/^[A-HJ-NP-Z2-9]{6}$/;
  function roomCode(req,res,action){
    const reply=(status,value)=>res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(value));
    if(req.method!=='POST')return reply(405,null);
    let raw='',tooLarge=false;
    req.setEncoding('utf8');
    req.on('data',chunk=>{
      if(tooLarge)return;
      if(raw.length+chunk.length>512){tooLarge=true;return reply(413,null);}
      raw+=chunk;
    });
    req.on('end',()=>{
      if(tooLarge)return;
      let body;
      try{body=JSON.parse(raw);}catch{return reply(400,null);}
      if(!body||typeof body!=='object')return reply(400,null);
      const now=Date.now();
      for(const [code,rec] of codes)if(!rec.saved&&rec.expires+900000<=now)codes.delete(code);
      const permanent=[...codes.entries()].find(([,rec])=>rec.saved&&rec.room===body.room&&rec.host===body.host);
      if(action==='open-saved'){
        if(!room.test(body.room||'')||!host.test(body.host||''))return reply(400,null);
        const prior=[...codes.entries()].filter(([,rec])=>!rec.saved&&rec.room===body.room&&rec.host===body.host)
          .sort((a,b)=>b[1].expires-a[1].expires);
        let [code,rec]=permanent || prior.find(([key])=>key===body.preferred) || prior[0] || [];
        if(!code){
          if(codes.size>=500)return reply(429,null);
          do{code=Array.from(randomBytes(6),n=>alphabet[n&31]).join('');}while(codes.has(code));
        }
        const expires=now+120000, lease=randomUUID();
        codes.set(code,{room:body.room,host:body.host,saved:true,expires,lease});
        return reply(200,{code,expires_at:new Date(expires).toISOString(),lease});
      }
      if(action==='open'){
        if(!room.test(body.room||'')||!host.test(body.host||''))return reply(400,null);
        for(const rec of codes.values())if(!rec.saved&&rec.room===body.room&&rec.host===body.host)rec.closed=true;
        if(codes.size>=500)return reply(429,null);
        let code;
        do{code=Array.from(randomBytes(6),n=>alphabet[n&31]).join('');}while(codes.has(code));
        const expires=now+300000;
        codes.set(code,{room:body.room,host:body.host,expires,closed:false});
        return reply(200,{code,expires_at:new Date(expires).toISOString()});
      }
      if(!pin.test(body.code||''))return reply(400,null);
      const rec=codes.get(body.code);
      if(action==='find'||action==='find-saved'){
        if(!rec)return reply(200,null);
        if(rec.closed || rec.expires<=now || (rec.saved && !rec.lease))return reply(200,
          (rec.saved&&action==='find-saved')?{offline:true}:null);
        return reply(200,{room:rec.room,host:rec.host});
      }
      if(action==='touch-saved'||action==='close-saved'){
        const touch=action==='touch-saved';
        if(!rec?.saved||rec.room!==body.room||!rec.lease||rec.lease!==body.lease)return reply(200,touch?null:false);
        rec.expires=touch?now+120000:0;
        if(!touch)rec.lease=null;
        return reply(200,touch?{expires_at:new Date(rec.expires).toISOString()}:true);
      }
      if(!rec||rec.saved||rec.closed||rec.expires<=now||rec.room!==body.room)return reply(200,false);
      rec.closed=true;return reply(200,true);
    });
  }
  return { name: 'potato-coop-dev-relay', apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const registry=/^\/__potato_room_code\/(open-saved|find-saved|touch-saved|close-saved|open|find|close)$/.exec(req.url);
        const path = /^\/__potato_coop\/([a-f0-9]{48})$/.exec(req.url);
        if (!path&&!registry) return next();
        if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) {
          res.writeHead(403).end(); return;
        }
        if(registry)return roomCode(req,res,registry[1]);
        const id = path[1];
        if (req.method === 'GET') {
          if (!rooms.has(id)) rooms.set(id, new Set());
          const listeners = rooms.get(id); listeners.add(res);
          res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'Connection': 'keep-alive' });
          res.write(': open\n\n');
          const hb = setInterval(() => res.write(': keep-alive\n\n'), 15000);
          res.on('close', () => { clearInterval(hb); listeners.delete(res); if (!listeners.size) rooms.delete(id); });
        } else if (req.method === 'POST') {
          let body = '', tooBig = false;
          req.setEncoding('utf8');
          req.on('data', (b) => {
            if (tooBig) return;
            if (body.length + b.length > 96000) { tooBig = true; res.writeHead(413).end(); return; }
            body += b;
          });
          req.on('end', () => {
            if (tooBig) return;
            try {
              const data = JSON.stringify(JSON.parse(body));
              for (const listener of rooms.get(id) || []) listener.write('data: ' + data + '\n\n');
              res.writeHead(204).end();
            } catch (_) { res.writeHead(400).end(); }
          });
        } else res.writeHead(405).end();
      });
    },
  };
}
