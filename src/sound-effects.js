// Lokala, egenproducerade ljudeffekter. Inga ljudfiler hämtas och inga spelvärden ändras.
export const SOUND_RATE=22050;
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const SOUND_LENGTH={wood:.25,tile:.21,gravel:.36,grass:.31,land:.26,wash:2.4,peel:.43,cut:.18,fryer:3.2,season:.52,bag:.48,motor:3,belt:3,wind:4,rain:4,register:.58,parcel:.32,click:.10};
export const SOUND_LOOPS=new Set(['wash','fryer','motor','belt','wind','rain']);
const smooth=(x)=>x*x*(3-2*x);
export function renderEffect(name,seed=1,rate=SOUND_RATE){
  const duration=SOUND_LENGTH[name];if(!duration)throw new Error('Unknown sound effect');
  let state=(seed|0)||1, low=0,mid=0,fast=0,pop=0;
  const random=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;};
  const data=new Float32Array(Math.round(duration*rate));
  const loop=SOUND_LOOPS.has(name);
  for(let i=0;i<data.length;i++){
    const t=i/rate,n=random()*2-1;
    low+=(n-low)*.027;mid+=(n-mid)*.16;fast+=(n-fast)*.60;
    const high=n-fast,grit=fast-mid;
    const decay=(speed,start=0)=>t<start?0:Math.exp(-(t-start)*speed);
    const tone=(hz)=>Math.sin(TAU*hz*t);
    const phase=t%(.15+.04*(seed%3));
    let v=0;
    switch(name){
      case 'wood':v=(low*.9+tone(95)*.16+mid*.45)*decay(16)+grit*.10*decay(28,.055);break;
      case 'tile':v=(tone(108)*.11+mid*.45+high*.12)*decay(23)+grit*.1*decay(36,.025);break;
      case 'gravel':v=(grit*.75+high*.35+mid*.24)*(decay(11)+.54*decay(29,.10))*(.55+.45*Math.abs(tone(29)));break;
      case 'grass':v=(low*.65+grit*.35+high*.14)*(decay(12)+.28*decay(20,.09));break;
      case 'land':v=(low*.9+tone(65)*.22+mid*.35)*decay(22);break;
      case 'wash':v=grit*(.45+.13*tone(4))+high*.20+mid*(.28+.07*tone(2.5));break;
      case 'peel':v=(grit*.78+mid*.36)*Math.sin(Math.PI*clamp(t/.38,0,1))**1.4*(.77+.22*tone(15));break;
      case 'cut':v=(mid*.45+low*.6+tone(168)*.16+tone(410)*.075)*decay(32)+high*.3*decay(105)+grit*.16*decay(50,.05);break;
      case 'fryer':if(random()<.014)pop=(random()*.8+.2);pop*=.92;v=grit*.45+high*.45+mid*.19+pop*n*.24;break;
      case 'season':v=(high*.35+grit*.61+mid*.12)*Math.sin(Math.PI*clamp(t/.5,0,1))*(.55+.45*Math.abs(tone(8)));break;
      case 'bag':v=(high*.55+grit*.8+mid*.28)*(decay(8)+.55*decay(21,.21))*(.6+.4*Math.abs(tone(13)));break;
      case 'motor':v=(tone(72)*.16+tone(144)*.08+tone(216)*.035+low*.28+mid*.10)*(1+.035*tone(3));break;
      case 'belt':v=low*.38+mid*.16+tone(92)*.07+grit*.18*Math.exp(-phase*28);break;
      case 'wind':v=low*(.69+.14*tone(.75))+(mid-low)*.14;break;
      case 'rain':if(random()<.0035)pop=.4+.6*random();pop*=.95;v=grit*.36+high*.20+mid*.23+pop*high*.60;break;
      case 'register':v=(tone(880)*.16+tone(1260)*.09+tone(1950)*.045)*decay(8,.035)+grit*.42*decay(48)+mid*.29*decay(33,.32);break;
      case 'parcel':v=(low*.67+mid*.6+grit*.16+tone(70)*.13)*decay(14)+grit*.2*decay(22,.085);break;
      case 'click':v=(mid*.5+high*.18+tone(285)*.08)*decay(55);break;
    }
    const env=loop?1:smooth(clamp(t/.006,0,1))*smooth(clamp((duration-t)/.028,0,1));
    data[i]=clamp(v*env,-.8,.8);
  }
  // Mjuk övergång vid loopgränsen, utan att förlora anslaget för engångsljud.
  if(loop){const edge=Math.round(rate*.020);for(let i=0;i<edge;i++){const f=smooth(i/edge);data[i]*=f;data[data.length-1-i]*=f;}}
  data[0]=0;data[data.length-1]=0;
  return data;
}
// Mono-källans volym och stereoplats relativt spelarens blick; inga förändringar i spelstate.
export function spatialSound(listener,x,z,range=6){
  if(![listener?.x,listener?.z,listener?.yaw,x,z,range].every(Number.isFinite)||range<=0)return {volume:0,pan:0};
  const dx=x-listener.x,dz=z-listener.z,d=Math.hypot(dx,dz);
  const f=clamp(1-d/range,0,1);
  return {volume:f*f,pan:clamp((dx*Math.cos(listener.yaw)-dz*Math.sin(listener.yaw))/Math.max(1.6,d),-.85,.85)};
}
export function stepSurface(yard,point,inside,floor=0){
  if(inside)return floor>0?'tile':'wood';
  if(yard&&point.z>yard.hd&&Math.abs(point.x-yard.pathX)<yard.pathWidth/2+.18)return 'gravel';
  return 'grass';
}
