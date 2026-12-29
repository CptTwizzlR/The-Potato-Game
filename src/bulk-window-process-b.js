// Synliga processer för påsning och kartongpackning. Modellerna är endast dekor;
// framdriften kommer från det auktoritativa jobbets sparade tid, inga nya spelobjekt.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {bulkTier} from './bulk-production.js';
const m=(c,rough=.52,metal=.12)=>{const a=new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal});a.color.convertSRGBToLinear();return a;};
const steel=m(0x9caeaa,.38,.55), dark=m(0x30413d,.6,.35), chip=m(0xe4b45c,.72,.03), pouch=m(0xe7be66,.75,.03), label=m(0x5c7950,.65,.1),
  board=m(0xbc925f,.80,.02), boardInside=m(0xa5794b,.84,.02), tape=m(0xe2bc7e,.73,.02), bone=m(0xe6e1d3,.45,.2), teal=m(0x2a5457,.48,.25), yellow=m(0xeeb342,.56,.14);
const boxG=new T.BoxGeometry(1,1,1),cylG=new T.CylinderGeometry(1,1,1,16),sphereG=new T.SphereGeometry(1,12,8),roundedG=new RoundedBoxGeometry(1,1,1,2,.14);
function mesh(g,geo,mat,x,y,z,w=1,h=1,d=1){const a=new T.Mesh(geo,mat);a.position.set(x,y,z);a.scale.set(w,h,d);g.add(a);return a;}
const box=(g,mat,x,y,z,w,h,d)=>mesh(g,boxG,mat,x,y,z,w,h,d);
const round=(g,mat,x,y,z,w,h,d)=>mesh(g,roundedG,mat,x,y,z,w,h,d);
const cyl=(g,mat,x,y,z,r,h)=>mesh(g,cylG,mat,x,y,z,r,h,r);
const group=(g,x=0,y=0,z=0)=>{const a=new T.Group();a.position.set(x,y,z);g.add(a);return a;};
const clamp=x=>Math.max(0,Math.min(1,x));
function clock(n){const j=n?.job;return j?.qty>0?{working:true,p:clamp(1-j.remaining/Math.max(.001,j.total)),elapsed:Math.max(0,j.total-j.remaining),qty:j.qty}:{working:false,p:0,elapsed:0,qty:0};}
function tray(g){box(g,steel,0,-.52,0,1.76,.14,1.08);for(const q of [-1,1])box(g,dark,0,-.39,q*.51,1.76,.14,.08);for(let i=0;i<8;i++){const r=cyl(g,steel,-.76+i*.217,-.42,0,.055,.92);r.rotation.x=Math.PI/2;}}
function bag(g,x=0,y=0,z=0,scale=1){const a=group(g,x,y,z);a.name='bulkFinishedPouch';a.scale.setScalar(scale);round(a,pouch,0,.19,0,.27,.39,.19);box(a,pouch,0,.36,0,.30,.043,.19);box(a,pouch,0,.023,0,.30,.037,.19);box(a,label,0,.19,.099,.185,.16,.012);return a;}
function robotClaw(g,x,y,z){const base=group(g,x,y,z),arm=group(base);cyl(base,teal,0,0,0,.088,.12).rotation.x=Math.PI/2;round(arm,bone,0,-.19,0,.12,.43,.12);cyl(arm,yellow,0,-.40,0,.055,.06).rotation.x=Math.PI/2;const wrist=group(arm,0,-.40,0);box(wrist,teal,0,-.025,0,.22,.07,.092);const jaws=[-1,1].map(q=>box(wrist,steel,q*.07,-.09,0,.046,.16,.07));return {base,pose:(p,s)=>{arm.rotation.z=s*.30*Math.sin(p*2*Math.PI);wrist.rotation.z=-arm.rotation.z;jaws.forEach((v,i)=>v.position.x=(i?1:-1)*(.055+.04*(1-p)));}};}
function baggingView(g,tier){
  tray(g);const hopper=group(g,-.06,.40,-.16);box(hopper,steel,0,.075,0,.58,.12,.45);for(const q of [-1,1]){const a=box(hopper,steel,q*.20,-.085,0,.20,.34,.45);a.rotation.z=-q*.48;}box(hopper,dark,0,-.21,0,.26,.18,.27);
  for(const x of [-.66,.66])box(g,steel,x,.03,-.31,.10,1.13,.10);
  const film=cyl(g,pouch,-.69,.36,.15,.13,.31);film.rotation.z=Math.PI/2;
  const bagOpen=group(g,-.06,-.34,.04);round(bagOpen,pouch,0,.125,0,.26,.25,.19);box(bagOpen,label,0,.12,.10,.17,.12,.012);box(bagOpen,dark,0,.26,0,.20,.021,.12);
  const chips=group(bagOpen,0,.27,0);for(let i=0;i<4;i++){const x=(i%2-.5)*.084,z=(Math.floor(i/2)-.5)*.055;const c=cyl(chips,chip,x,.015,z,.065,.016);c.rotation.x=i*.22;}
  const chute=group(g,-.06,.01,.04);const falling=Array.from({length:3},(_,i)=>cyl(chute,chip,(i-1)*.063,0,0,.062,.015));
  const sealing=group(g,-.06,-.02,.04),left=box(sealing,dark,-.24,0,0,.18,.085,.29),right=box(sealing,dark,.24,0,0,.18,.085,.29);
  const finished=group(g);const pouches=[bag(finished,.24,-.355,.14,.80),bag(finished,.55,-.355,.14,.80)];
  const robot=tier===4?robotClaw(g,.65,.51,.08):null;
  const update=n=>{const c=clock(n);bagOpen.visible=c.working&&c.p<.74;finished.visible=c.working&&c.p>.52;chute.visible=c.working&&c.p<.63;sealing.visible=true;
    chips.visible=c.working&&c.p>.24;falling.forEach((a,i)=>{a.position.y=.12-((c.elapsed*.42+i*.31)%1)*.35;a.rotation.z=c.elapsed*.6+i;});
    const close=c.working?Math.sin(Math.PI*clamp((c.p-.55)/.30)):0;left.position.x=-.24+.12*close;right.position.x=.24-.12*close;
    pouches.forEach((a,i)=>{a.visible=c.p>.60+i*.12;a.position.x=.18+i*.31+Math.min(.11,Math.max(0,c.p-.68)*.22);});
    if(robot)robot.pose(c.working?c.p:0,1);
  };return {moving:[bagOpen,chute,sealing,finished,...(robot?[robot.base]:[])].map(o=>[o,'x',0]),update};
}
function openCarton(g,x,y,z){const root=group(g,x,y,z);root.name='bulkOpenCarton';box(root,boardInside,0,.021,0,.62,.042,.42);for(const s of [-1,1]){box(root,board,s*.31,.13,0,.04,.26,.42);box(root,board,0,.13,s*.21,.62,.26,.035);}const flapA=group(root,-.31,.26,0),flapB=group(root,.31,.26,0);box(flapA,board,-.145,0,0,.29,.035,.43);box(flapB,board,.145,0,0,.29,.035,.43);const smallA=group(root,0,.26,-.21),smallB=group(root,0,.26,.21);box(smallA,board,0,0,-.105,.62,.035,.21);box(smallB,board,0,0,.105,.62,.035,.21);return {root,flaps:[flapA,flapB,smallA,smallB]};}
function cartonView(g,tier){
  tray(g);const frame=group(g);for(const x of [-.68,.68])box(frame,steel,x,.02,-.31,.10,1.10,.10);box(frame,steel,0,.49,-.31,1.46,.11,.14);
  const tapeRoll=cyl(frame,tape,.48,.33,-.12,.13,.19);tapeRoll.rotation.z=Math.PI/2;
  const carton=openCarton(g,.04,-.34,.06),load=group(carton.root);const bags=[];for(let i=0;i<4;i++){const a=bag(load,(i%2-.5)*.25,.04,((i>>1)-.5)*.17,.54);a.rotation.z=(i%2?1:-1)*.10;bags.push(a);}
  const feed=bag(g,-.60,-.34,.11,.72),pusher=group(g,-.50,.24,.0);box(pusher,dark,0,-.18,0,.17,.37,.11);box(pusher,steel,.10,-.34,0,.25,.085,.20);
  const sealed=group(g,.34,-.34,.07);round(sealed,board,0,.14,0,.63,.29,.43);box(sealed,tape,0,.292,0,.09,.014,.43);box(sealed,tape,0,.18,.221,.09,.22,.013);box(sealed,label,-.19,.13,.222,.12,.08,.012);
  const robot=tier===4?robotClaw(g,.62,.50,.02):null;
  const update=n=>{const c=clock(n);carton.root.visible=c.working&&c.p<.88;sealed.visible=c.working&&c.p>=.82;feed.visible=c.working&&c.p<.48;pusher.visible=true;
    bags.forEach((a,i)=>a.visible=c.working&&c.p>.10+i*.13);
    const q=clamp((c.p-.56)/.29);carton.flaps[0].rotation.z=-Math.PI*.98*q;carton.flaps[1].rotation.z=Math.PI*.98*q;carton.flaps[2].rotation.x=Math.PI*.98*q;carton.flaps[3].rotation.x=-Math.PI*.98*q;
    pusher.position.x=-.52+(c.working?Math.sin(c.p*Math.PI)*.44:0);feed.position.x=-.61+Math.min(.28,c.p*.56);if(robot)robot.pose(c.working?c.p:0,-1);
  };return {moving:[carton.root,feed,pusher,sealed,...(robot?[robot.base]:[])].map(o=>[o,'x',0]),update};
}
export function buildBulkProcessB(interior,kind,tier=2,{width=2,height=1.4,depth=1.32}={}){
  if(kind!=='pack'&&kind!=='carton')return null;
  const root=group(interior);root.name='bulkProcess:'+kind;root.scale.set(width/2,height/1.4,depth/1.32);
  const result=(kind==='pack'?baggingView:cartonView)(root,bulkTier(tier));result.update({kind,tier,job:null});return {...result,root};
}
