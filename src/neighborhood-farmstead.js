import * as THREE from 'three';
import {hotelTexture,hotelBox,hotelContactMaterial} from './neighborhood-hotel-finish.js';
import {createHome2Furniture} from './neighborhood-home2-finish.js';
import {villaDresser} from './neighborhood-home4-finish.js';
import {basinGeometry} from './neighborhood-home2-bathroom.js';

// Gårdens två byggnader behåller skissens fotavtryck och separata infarter.
export const FARMSTEAD_SPECS={
 farmhouse:{w:7,d:6,h:5.3,story:2.86,ground:.10,doorX:3.50,front:.75,eave:3.06,ridge:5.23},
 barn:{w:10,d:9,h:6.8,story:4.20,ground:.10,doorX:5,front:.18,eave:4.37,ridge:6.73}
};
const P={cream:0xe9ddc0,white:0xf2e5ce,red:0x9b443a,red2:0xb05b4c,red3:0x8c3d32,stone:0x8f8b7b,stone2:0xb2a58c,slate:0x484c47,slate2:0x59605a,slate3:0x3d4746,oak:0xa27b4f,oak2:0xc2a16e,oak3:0x765034,iron:0x454947,brass:0xbd9e67,sage:0x5d765c,linen:0xe4d5b9,blue:0x617d8b,terr:0xa86d50,hay:0xc5ac5c,hay2:0xa8924d,concrete:0xaaa79a};
const M=new Map(),paint=c=>new THREE.Color(c).convertSRGBToLinear();
function mat(c,kind='wood'){const k=c+'|'+kind;if(!M.has(k))M.set(k,new THREE.MeshStandardMaterial({color:paint(c),roughness:kind==='metal'?.32:kind==='ceramic'?.26:kind==='fabric'?.94:.85,metalness:kind==='metal'?.42:0,map:kind==='metal'||kind==='ceramic'||kind==='glow'?null:hotelTexture(kind),emissive:kind==='glow'?paint(c):0,emissiveIntensity:kind==='glow'?.8:0}));return M.get(k);}
const glass=new THREE.MeshStandardMaterial({color:paint(0xa6c8c8),roughness:.18,metalness:.08,transparent:true,opacity:.23,depthWrite:false,side:THREE.DoubleSide});
const group=(g,n,x=0,y=0,z=0)=>{const a=new THREE.Group();a.name=n;a.position.set(x,y,z);g.add(a);return a;};
function mesh(g,geo,m,x,y,z,n=''){const a=new THREE.Mesh(geo,m);a.name=n;a.position.set(x,y,z);a.castShadow=!m.transparent;a.receiveShadow=true;g.add(a);return a;}
function box(g,c,x,y,z,w,h,d,k='wood',n='',round=false){if(Math.min(w,h,d)<.00001)return;return mesh(g,hotelBox(w,h,d,round,round),typeof c==='number'?mat(c,k):c,x,y,z,n);}
function cyl(g,c,x,y,z,r,h,k='wood',r2=r,n=''){return mesh(g,new THREE.CylinderGeometry(r2,r,h,16),typeof c==='number'?mat(c,k):c,x,y,z,n);}
function beam(g,c,a,b,w,d=w,k='wood',n='Timber brace'){const v=new THREE.Vector3(...a),q=new THREE.Vector3(...b),dir=q.clone().sub(v),m=box(g,c,...v.clone().add(q).multiplyScalar(.5).toArray(),w,dir.length(),d,k,n);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());return m;}
function tube(g,c,pts,r=.017,n='Pipe'){return mesh(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),12,r,8,false),mat(c,'metal'),0,0,0,n);}
function shadow(g,x,z,w,d,y){const m=mesh(g,new THREE.PlaneGeometry(w,d),hotelContactMaterial(),x,y,z,'Soft contact shadow');m.rotation.x=-Math.PI/2;m.castShadow=false;}
function lantern(g,x,y,z,turn=0){const t=group(g,'Enamel oil lamp',x,y,z);t.rotation.y=turn;box(t,P.iron,0,0,0,.12,.19,.065,'metal');beam(t,P.iron,[0,.06,.02],[0,.12,.20],.03,.03,'metal');box(t,0xffdb9f,0,-.055,.16,.13,.19,.13,'glow');cyl(t,P.iron,0,.075,.16,.116,.085,'metal',.035);box(t,P.iron,0,-.162,.16,.20,.045,.20,'metal');for(const X of [-.067,.067])for(const Z of [.094,.226])box(t,P.iron,X,-.055,Z,.015,.19,.015,'metal');}
function pendant(g,x,y,z,barn=false){const t=group(g,'Enamel pendant',x,y,z);cyl(t,P.iron,0,-.20,0,.015,.4,'metal');cyl(t,barn?P.iron:P.sage,0,-.46,0,.27,.15,'metal',.065);cyl(t,0xffe6ba,0,-.54,0,.22,.022,'glow');}
const rect=(x0,x1,z0,z1)=>({x0,x1,z0,z1});

export function createFarmsteadBuilding(parent,id,{finish=true}={}){
 const s=FARMSTEAD_SPECS[id];if(!s)throw Error('Unknown farmstead building '+id);
 const barn=id==='barn',{w:W,d:D,front:F,ground:Y,eave:E,ridge:R}=s,T=.16,L=.18,Rt=W-.18,B=D-.18;
 const houseColor=barn?P.red3:P.cream,trim=barn?P.white:P.sage;
 const root=group(parent,id),arch=group(root,'Exterior'),inside=group(root,'Interior'),roof=group(root,'Roof'),moves=group(root,'Opening doors');
 const colliders=[[]],doors=[],regions=[rect(L+.08,Rt-.08,F+.08,B-.08)];
 const model={root,s,ground:Y,colliders,doors,regions,stair:null,bounds:{minX:-1.6,maxX:W+1.6,minZ:-1.6,maxZ:D+1.6},setView(view){roof.visible=view!=='interior';},toggleDoor(d){d.open=!d.open;d.pivot.rotation.y=d.open?d.angle:0;if(d.other)d.other.rotation.y=d.open?-d.angle:0;}};
 if(!finish){box(root,0x92573e,W/2,s.h/2,D/2,W,s.h,D,'plaster','Former solid blockout');return model;}
 const furniture=createHome2Furniture(model);model.furniture=furniture;
 const obs=(x,z,w,d)=>colliders[0].push(rect(x-w/2,x+w/2,z-d/2,z+d/2));
 function strip(g,axis,f,a,b,y,h,c,depth=T,kind='wood',n='Wall'){
  if(axis==='x')return box(g,c,(a+b)/2,y,f,b-a,h,depth,kind,n);
  return box(g,c,f,y,(a+b)/2,depth,h,b-a,kind,n);
 }
 function barrier(axis,f,a,b){if(axis==='x')colliders[0].push(rect(a,b,f-T/2,f+T/2));else colliders[0].push(rect(f-T/2,f+T/2,a,b));}
 const externalSide=(axis,f)=>axis==='x'?(f===F?-1:1):(f===L?-1:1);
 // Träpanelen är verkliga brädor med diskret variation. Varje väggdel är delad vid sina öppningar.
 function wallPanel(axis,f,a,b,y0,y1,exterior){
  if(b-a<.0001||y1-y0<.0001)return;
  strip(exterior?arch:inside,axis,f,a,b,(y0+y1)/2,y1-y0,exterior?houseColor:P.cream,T,exterior?'wood':'plaster');
  if(exterior){
   const side=externalSide(axis,f),v=f+side*(T/2+.011);
   if(barn){let step=.24;for(let u=a,i=0;u<b;u+=step,i++){const hi=Math.min(b,u+step-.012);if(hi>u)strip(arch,axis,v,u,hi,(y0+y1)/2,y1-y0,[P.red,P.red2,P.red3][(Math.floor(u/step)+i)%3],.038,'wood','Vertical timber siding');}}
   else{let step=.19;for(let y=y0,i=0;y<y1;y+=step,i++){const hi=Math.min(y1,y+step-.013);if(hi>y)strip(arch,axis,v,a,b,(y+hi)/2,hi-y,[P.cream,0xe3d3b4,0xdac6a0][(i+Math.floor(y0/step))%3],.038,'wood','Horizontal clapboard');}}
  }
 }
 function wall(axis,f,a,b,openings=[],interior=false){
  const high=interior?E-.11:E;let from=a;
  for(const o of [...openings,{a:b,b:b,y0:Y,y1:high}]){
   if(from<o.a-.001){wallPanel(axis,f,from,o.a,Y,high,!interior);barrier(axis,f,from,o.a);}
   if(o.b>o.a){wallPanel(axis,f,o.a,o.b,Y,o.y0,!interior);wallPanel(axis,f,o.a,o.b,o.y1,high,!interior);if(o.kind==='window'){barrier(axis,f,o.a,o.b);windowFrame(axis,f,o);}}
   from=o.b;
  }
 }
 function windowFrame(axis,f,o){
  const mid=(o.a+o.b)/2,h=o.y1-o.y0,y=o.y0+h/2;
  for(const off of [-1,1]){const v=f+off*(T/2+.028);
   for(const a of [o.a-.033,o.b+.033])strip(arch,axis,v,a-.039,a+.039,y,h+.13,trim,.07,'wood','Window jamb');
   for(const q of [o.y0-.04,o.y1+.04])strip(arch,axis,v,o.a-.088,o.b+.088,q,.078,trim,.085,'wood','Window liner');
   strip(arch,axis,v,mid-.023,mid+.023,y,h,trim,.055,'wood','Mullion');
   strip(arch,axis,v,o.a,o.b,y,.035,trim,.055,'wood','Transom');
  }
  strip(arch,axis,f,o.a,o.b,y,h,glass,.018,'wood','Clear glazing');
  strip(arch,axis,f+externalSide(axis,f)*.11,o.a-.12,o.b+.12,o.y0-.10,.075,P.stone2,.24,'stone','Window sill');
 }
 function door(axis,f,o,label,dual=false){
  const span=o.b-o.a,h=o.y1-Y,mid=(o.a+o.b)/2,turn=axis==='x'?0:-Math.PI/2;
  const outer=group(moves,label,axis==='x'?o.a:f,Y,axis==='x'?f:o.a);outer.rotation.y=turn;
  const c=barn?P.oak3:P.sage,rightHinge=label==='Farmhouse entrance',angle=rightHinge?Math.PI/2:(f===F?-1:1)*Math.PI*.48;
  function leaf(p,n,length,dir=1){
   const shell=group(p,n);
   const glazed=!barn&&label==='Farmhouse entrance';
   if(glazed){
    box(shell,c,dir*length/2,h*.33,0,length-.018,h*.66,.075,'wood','Lower solid panel');
    box(shell,c,dir*length/2,h*.953,0,length-.018,h*.094,.075,'wood','Door top rail');
    for(const u of [.064,length-.064])box(shell,c,dir*u,h*.804,0,.12,h*.287,.075,'wood','Door stile');
    box(shell,glass,dir*length/2,h*.805,0,length-.25,h*.285,.018,'wood','Door glazing');
    for(const q of [-1,1])box(shell,c,dir*length/2,h*.805,q*.035,.035,h*.285,.025,'wood','Door mullion');
   }else box(shell,c,dir*length/2,h/2,0,length-.018,h,.07,'wood','Solid door');
   for(let i=0;i<Math.floor(length/.16);i++)box(shell,barn?P.oak:P.sage,dir*(i+.5)*.16,glazed?h*.31:h/2,-.048,.136,glazed?h*.62:h-.11,.024,'wood','Door boards');
   for(const k of [-1,1])for(const j of [.22,h-.21])box(shell,barn?P.oak2:P.cream,dir*length/2,j,k*.053,length-.13,.12,.035,'wood','Door crossbar');
   if(barn){for(const k of [-1,1])beam(shell,P.oak2,[dir*.14,.25,k*.06],[dir*(length-.14),h-.27,k*.06],.11,.041,'wood','Diagonal timber bracing');}
   else for(const k of [-1,1])for(const yy of glazed?[.43]:[.43,1.42]){
    box(shell,0x456047,dir*length/2,yy,k*.045,length-.19,.49,.024,'wood','Inset door panel');
    box(shell,c,dir*length/2,yy,k*.061,length-.26,.39,.018,'wood','Raised panel');
   }
   for(const k of [-1,1]){box(shell,P.iron,dir*(length-.13),1.02,k*.074,.06,.15,.027,'metal','Handle plate');tube(shell,P.brass,[[dir*(length-.13),1.02,k*.08],[dir*(length-.13),1.02,k*.12],[dir*(length-.24),1.02,k*.12]],.016,'Door handle');}
  }
  const pivot=group(outer,'Hinge',rightHinge?span:0);leaf(pivot,'Door leaf',dual?span/2:span,rightHinge?-1:1);
  let other;if(dual){other=group(outer,'Second hinge',span,0,0);leaf(other,'Second door leaf',span/2,-1);}
  for(const a of [o.a-.05,o.b+.05])strip(arch,axis,f,a-.05,a+.05,Y+h/2,h+.10,trim,.22,'wood','Door jamb');
  strip(arch,axis,f,o.a-.10,o.b+.10,o.y1+.055,.11,trim,.22,'wood','Header');
  const d={axis,fixed:f,a:o.a,q:o.b,x:axis==='x'?mid:f,z:axis==='x'?f:mid,floor:0,label,open:false,pivot,other,angle};doors.push(d);return d;
 }
 const win=(a,b,y0=barn?2.16:.92,y1=barn?3.58:2.23)=>({a,b,y0,y1,kind:'window'});
 const opening=(a,b,y1=2.26)=>({a,b,y0:Y,y1,kind:'door'});
 const ent=barn?opening(3.42,6.58,3.54):opening(3.02,3.98);
 wall('x',F,L,Rt,barn?[win(.68,2.4),ent,win(7.6,9.32)]:[win(.63,2.25),ent,win(4.72,6.34)]);
 wall('x',B,L,Rt,barn?[win(.78,2.45),win(7.55,9.22)]:[win(.71,2.38),win(4.78,6.27)]);
 wall('z',L,F,B,barn?[win(1.75,3.35),win(5.58,7.26)]:[win(1.55,2.83),win(4.03,5.23)]);
 wall('z',Rt,F,B,barn?[win(1.75,3.35),win(5.58,7.26)]:[win(1.55,2.80),win(4.39,5.28,1.42,2.2)]);
 door('x',F,ent,barn?'Barn doors':'Farmhouse entrance',barn);
 // Granitsockel och tydliga hörn-/takfotsbrädor.
 for(const [axis,f,a,b] of [['x',F,L,ent.a-.04],['x',F,ent.b+.04,Rt],['x',B,L,Rt],['z',L,F,B],['z',Rt,F,B]]){
  const v=f+externalSide(axis,f)*.10;
  for(let i=0;i<2;i++)for(let u=a+(i?-.20:0),j=0;u<b;u+=.43,j++){const lo=Math.max(a,u),hi=Math.min(b,u+.412);if(hi>lo)strip(arch,axis,v,lo,hi,Y+.105+i*.18,.17,[P.stone,P.stone2,0x999384][(i+j)%3],.09,'stone','Foundation stone');}
  strip(arch,axis,v,a,b,.48,.075,P.stone2,.11,'stone','Foundation top');
 }
 for(const x of [L,Rt])for(const z of [F,B])box(arch,trim,x,E/2,z,.17,E,.17,'wood','Corner trim');
 box(inside,barn?P.concrete:P.oak2,W/2,.055,(F+B)/2,W-.34,.09,B-F,barn?'stone':'planks','Interior floor');
 // Sadeltak med slutna gavlar och individuella profilerade takplåtar.
 const rd=group(roof,'Gabled roof');
 const run=W,span=B-F,midZ=(F+B)/2,roofZ0=Math.max(.035,F-.27),roofZ1=D-.035,slope=(R-E)/(span/2);
 for(const side of [-1,1]){
  const lo=side===-1?roofZ0:midZ,hi=side===-1?midZ:roofZ1,cz=(lo+hi)/2,cy=R-Math.abs(cz-midZ)*slope,rot=side===-1?-Math.atan(slope):Math.atan(slope),len=(hi-lo)*Math.sqrt(1+slope*slope);
  const a=box(rd,P.slate3,W/2,cy,cz,W-.04,.115,len,'metal','Tight roof deck');a.rotation.x=rot;
  const n=Math.floor(W/.27);
  for(let i=0;i<n;i++){const x=.035+(i+.5)*(W-.07)/n;const a=box(rd,[P.slate,P.slate2,P.slate3][i%3],x,cy+.06,cz,(W-.07)/n-.014,.045,len,'metal','Standing seam roof panel');a.rotation.x=rot;const v=box(rd,P.slate3,x-(W-.07)/n*.47,cy+.09,cz,.028,.034,len,'metal','Seam');v.rotation.x=rot;}
  for(const x of [.09,W-.09]){const a=box(rd,trim,x,cy-.025,cz,.14,.15,len,'wood','Rake board');a.rotation.x=rot;}
  const z=side===-1?roofZ0:roofZ1,y=R-Math.abs(z-midZ)*slope;
  box(rd,trim,W/2,y-.085,z,W-.02,.13,.12,'wood','Fascia');box(rd,P.iron,W/2,y-.13,z+side*.04,W-.08,.09,.07,'metal','Rain gutter');
 }
 const ridges=Math.ceil(W/.36),seg=(W-.04)/ridges;for(let i=0;i<ridges;i++)cyl(rd,P.slate3,.02+(i+.5)*seg,R+.025,midZ,.073,seg,'metal').rotation.z=Math.PI/2;
 for(const x of [L,Rt]){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([x,E,F,x,E,B,x,R,midZ,x,E,B,x,E,F,x,R,midZ],3));g.computeVertexNormals();mesh(roof,g,mat(houseColor,'wood'),0,0,0,'Sealed timber gable');
  beam(roof,trim,[x,E,F],[x,R,midZ],.09,.11,'wood','Gable rake');
  beam(roof,trim,[x,R,midZ],[x,E,B],.09,.11,'wood','Gable rake');
 }
 for(const [x,z] of [[.23,roofZ0+.035],[W-.23,roofZ1-.035]]){let y=R-Math.abs(z-midZ)*slope-.16;tube(arch,P.iron,[[x,y,z],[x,y-.14,z],[x,y-.27,z+(z<midZ?.10:-.10)],[x,.25,z+(z<midZ?.10:-.10)],[x,.13,z+(z<midZ?-.06:.06)]],.044,'Downpipe');}
 if(barn){
  // Takstolar och pelare i öppet högt gårdslager, siktlinje från port till bakvägg.
  for(const x of [1.05,3.60,6.40,8.95]){
   beam(inside,P.oak3,[x,E-.24,F+.04],[x,E-.24,B-.04],.19,.18,'wood','Tie beam');
   beam(inside,P.oak3,[x,E-.22,F+.08],[x,R-.22,midZ],.17,.16,'wood','Roof truss');
   beam(inside,P.oak3,[x,E-.22,B-.08],[x,R-.22,midZ],.17,.16,'wood','Roof truss');
   beam(inside,P.oak,[x,E-.24,midZ],[x,R-.27,midZ],.16,.13,'wood','King post');
   for(const side of [-1,1])beam(inside,P.oak,[x,E-.24,midZ],[x,E+.82,midZ+side*(span*.20)],.13,.13,'wood','Diagonal truss');
  }
  for(const z of [2.4,6.5])for(const x of [.55,W-.55]){box(inside,P.oak3,x,E/2,z,.18,E,.20,'wood','Support post');obs(x,z,.20,.21);}
  for(const x of [L+.12,Rt-.12]){
   for(const z of [F+.2,2.1,4.45,6.65,B-.20])box(inside,P.oak3,x,(E-.18)/2,z,.135,E-.18,.13,'wood','Interior wall post');
   box(inside,P.oak,x,1.10,(F+B)/2,.095,.12,B-F-.22,'wood','Horizontal plank brace');
  }
  for(const z of [1.7,4.4,7.25])pendant(inside,W/2,E-.40,z,true);
  // Höbalar i staplar, fri mittgång, lastpallar, riktiga möbler och verktyg.
  const haygroup=group(inside,'Stacked bound hay bales');
  function bale(x,z,y,c){box(haygroup,c,x,y+.31,z,1.01,.60,.68,'fabric','Baled straw',true);
   for(let i=0;i<13;i++){const a=box(haygroup,i%3===0?0xd4c083:0xb39d59,x-.45+i*.073,y+.618,z+.22*Math.sin(i*2.39),.11,.013,.012,'wood','Straw detail');a.rotation.y=.35*Math.sin(i*2.17);const d=box(haygroup,i%3===0?0xd4c083:0xb39d59,x-.45+i*.073,y+.09+(i%7)*.07,z-.346,.10,.01,.014,'wood','Straw detail');d.rotation.z=.45*Math.sin(i*3.1);}
  for(const off of [-.28,.28]){box(haygroup,P.hay2,x+off,y+.615,z,.022,.028,.69,'wood','Bale twine');box(haygroup,P.hay2,x+off,y+.31,z-.35,.022,.60,.018,'wood','Bale twine');}}
  for(let row=0;row<2;row++)for(let i=0;i<3;i++){bale(1.10+row*1.03,3.4+i*.72,Y,(i+row)%2?P.hay:P.hay2);if(i!==2)bale(1.10+row*1.03,3.4+i*.72,Y+.60,P.hay);}
  obs(1.62,4.11,2.08,2.15);
  for(const [x,z] of [[1.0,6.8],[2.25,7.30]]){
   for(let i=0;i<4;i++)box(inside,P.oak,x,Y+.10,z-.38+i*.25,1.0,.13,.19,'wood','Pallet slat');
   for(const a of [-.33,.33])box(inside,P.oak3,x+a,Y+.034,z,.13,.08,.92,'wood','Pallet stringer');
   for(let n=0;n<3;n++)box(inside,[0xb19a71,0xb8a47f,0xc0ad81][n],x+(n%2?.2:-.18),Y+.34+Math.floor(n/2)*.38,z+.08,.40,.37,.45,'fabric','Feed sack',true);
   obs(x,z,1.02,.93);
  }
  // Ett grovt arbetsbord vid östra väggen, öppna hyllor och jordbruksredskap.
  const bench=group(inside,'Farm workshop bench');
  box(bench,P.oak,8.88,.97,2.89,1.23,.12,2.55,'wood','Worktop',true);
  for(const x of [8.40,9.36])for(const z of [1.83,3.95])box(bench,P.oak3,x,.48,z,.12,.84,.12,'wood','Bench leg');
  box(bench,P.oak3,8.88,.27,2.89,1.08,.09,2.35,'wood','Lower shelf');obs(8.88,2.89,1.27,2.59);
  box(bench,P.oak2,9.43,1.88,2.89,.12,1.47,2.55,'wood','Tool backboard');
  for(const z of [1.98,2.31,2.63,2.95,3.30,3.65]){
   const len=.48+.11*((z*10)%3);beam(bench,P.oak3,[9.33,1.28,z],[9.33,1.28+len,z],.05,.05,'wood','Tool handle');
   if(z<2.2)box(bench,P.iron,9.30,1.37+len,z,.10,.16,.17,'metal','Spade head',true);
   else if(z<2.5){box(bench,P.iron,9.30,1.31+len,z,.10,.06,.23,'metal','Rake head');for(let j=0;j<5;j++)box(bench,P.iron,9.30,1.25+len,z-.09+j*.043,.025,.09,.019,'metal','Rake tine');}
   else if(z<2.8){box(bench,P.iron,9.30,1.32+len,z,.09,.075,.10,'metal','Hammer head',true);box(bench,P.iron,9.30,1.32+len,z+.075,.065,.09,.06,'metal','Hammer face',true);}
   else if(z<3.1){for(let j=0;j<3;j++)box(bench,P.iron,9.30,1.38+len,z-.05+j*.05,.03,.19,.015,'metal','Fork tine');box(bench,P.iron,9.30,1.31+len,z,.06,.07,.14,'metal','Fork head');}
   else box(bench,P.iron,9.30,1.31+len,z,.10,.08,.17,'metal','Tool head',true);

  }
  mesh(bench,basinGeometry([[0,0],[.65,0],[.80,.02],[1,.23],[.98,.25],[.91,.25],[.71,.045],[0,.04]]),mat(P.iron,'metal'),8.72,1.034,3.53,'Hollow galvanized bucket').scale.set(.20,1,.20);
  tube(bench,P.iron,[[8.55,1.16,3.53],[8.56,1.38,3.53],[8.72,1.46,3.53],[8.88,1.38,3.53],[8.89,1.16,3.53]],.013,'Bucket handle');box(bench,P.oak3,8.74,1.11,2.10,.38,.16,.45,'wood','Toolbox',true);box(bench,P.iron,8.74,1.225,2.10,.17,.055,.05,'metal','Toolbox handle');
  for(const z of [5.57,7.80]){const shelf=group(inside,'Timber storage rack');
   for(const x of [8.16,9.49])for(const dz of [-.63,.63])box(shelf,P.oak3,x,1.31,z+dz,.10,2.4,.10,'wood','Shelf upright');
   for(const y of [.42,1.23,2.03]){box(shelf,P.oak,8.82,y,z,1.42,.09,1.38,'wood','Shelf board');for(let i=0;i<2;i++){const zz=z-.32+i*.62;box(shelf,P.oak3,8.78,y+.085,zz,.95,.054,.45,'wood','Produce crate floor');
    for(const X of [8.33,9.23])for(const Z of [zz-.20,zz+.20])box(shelf,P.oak3,X,y+.24,Z,.055,.36,.055,'wood','Crate corner');
    for(const h of [y+.14,y+.30]){for(const X of [8.31,9.25])box(shelf,P.oak2,X,h,zz,.055,.115,.48,'wood','Crate end slat');for(const Z of [zz-.22,zz+.22])box(shelf,P.oak2,8.78,h,Z,.95,.115,.035,'wood','Crate side slat');}}}
   obs(8.82,z,1.45,1.39);
  }
  lantern(arch,2.96,2.92,F-.13,Math.PI);lantern(arch,7.04,2.92,F-.13,Math.PI);
 }else{
  // Liten stuga: kök/matplats, vardagsrum, sovrum, separat WC.
  const part=3.64,split=3.88,bedDoor=opening(2.81,3.72,2.15),bathDoor=opening(4.06,4.96,2.15);
  wall('x',part,L,Rt,[bedDoor,bathDoor],true);door('x',part,bedDoor,'Bedroom');door('x',part,bathDoor,'Bathroom');
  wall('z',split,part,B,[],true);
  box(inside,P.cream,W/2,E-.14,(F+B)/2,W-.36,.10,B-F,'plaster','Ceiling');
  for(let z=F+.51;z<B;z+=.90)box(inside,P.oak3,W/2,E-.23,z,W-.42,.15,.12,'wood','Ceiling beam');
  for(const [axis,f,a,b] of [['x',F+.105,L+.09,ent.a-.06],['x',F+.105,ent.b+.06,Rt-.09],['x',B-.105,L+.09,Rt-.09],['z',L+.105,F+.09,B-.09],['z',Rt-.105,F+.09,B-.09]])strip(inside,axis,f,a,b,Y+.055,.11,P.oak3,.06,'wood','Baseboard');
  // Veranda ligger helt inom den tidigare husgrunden och håller entrén fri.
  box(arch,P.oak3,W/2,.042,F/2,W-.28,.084,F-.03,'wood','Porch deck');
  for(let i=0;i<6;i++)box(arch,i%2?P.oak:P.oak2,W/2,.09,.08+i*.115,W-.27,.02,.109,'wood','Porch floor board');
  for(const x of [.38,W-.38]){box(arch,trim,x,1.40,.23,.12,2.58,.12,'wood','Porch upright');beam(arch,trim,[x,2.08,.23],[x,2.60,.59],.08,.08,'wood','Porch brace');obs(x,.23,.14,.14);}
  box(arch,trim,W/2,2.66,.47,W-.20,.15,.77,'wood','Porch roof');
  for(let j=0;j<20;j++)box(arch,P.slate,.20+j*.346,2.76,.46,.335,.06,.85,'metal','Porch roof seams');
  lantern(arch,2.72,1.97,F-.16,Math.PI);lantern(arch,4.28,1.97,F-.16,Math.PI);
  for(const x of [1.42,5.55]){
   box(arch,P.oak3,x,.75,F-.15,1.02,.25,.25,'wood','Window flower box');
   box(arch,P.oak2,x,.89,F-.15,1.09,.064,.30,'wood','Planter rim');
   box(arch,0x685340,x,.875,F-.15,.92,.026,.23,'stone','Planter soil');
   for(let j=0;j<7;j++){const pos=x-.43+j*.14,z=F-.14+(j%2?.055:-.055),y=.94+.025*(j%3);const plant=mesh(arch,new THREE.SphereGeometry(.082,10,7),mat(0x648047,'wood'),pos,y,z,'Foliage');plant.scale.y=1.35;mesh(arch,new THREE.SphereGeometry(.050,10,6),mat(j%3===0?0xc47784:j%3===1?0xe1b576:0xd9d8b8,'fabric'),pos,y+.087,z,'Geranium');}
  }
  for(const [x,z,turn] of [[.64,F+.12,0],[2.25,F+.12,0],[4.72,F+.12,0],[6.34,F+.12,0],[.71,B-.12,Math.PI],[2.38,B-.12,Math.PI]]){
   const curtain=group(inside,'Farmhouse linen curtain',x,0,z);curtain.rotation.y=turn;
   cyl(curtain,P.brass,0,2.38,0,.018,.49,'metal').rotation.z=Math.PI/2;
   for(let i=0;i<6;i++)box(curtain,x>4?P.blue:P.linen,-.17+i*.060,1.64,.045,.065,1.38,.05,'fabric','Curtain pleat',true);
  }
  const chimney=group(roof,'Brick chimney',2.03,0,2.13);
  box(chimney,0x9a654d,0,4.48,0,.56,1.36,.58,'stone','Brick chimney');
  for(let i=0;i<7;i++)for(let j=0;j<2;j++)box(chimney,[0xa16b50,0x855140,0xb07957][(i+j)%3],-.14+j*.28,4.13+i*.155,.303,.265,.14,.027,'stone','Brick');
  box(chimney,P.stone,0,5.19,0,.68,.09,.70,'stone','Chimney cap');
  // Kök med spis, sink, köksbänk och emaljerade burkar.
  const kitchen=group(inside,'Farmhouse kitchen');
  for(let i=0;i<3;i++){const x=.57+i*.72;box(kitchen,P.sage,x,.55,3.20,.69,.86,.61,'wood','Kitchen base cabinet');box(kitchen,P.oak2,x,.99,3.20,.72,.075,.67,'wood','Butcher block counter');box(kitchen,P.cream,x,.56,2.87,.60,.72,.045,'wood','Raised panel');box(kitchen,P.brass,x,.78,2.835,.15,.027,.035,'metal','Cupboard handle');}
  obs(1.29,3.20,2.17,.70);
  box(kitchen,P.iron,.64,1.052,3.18,.63,.04,.57,'metal','Cast iron stovetop');
  for(const x of [.48,.79])for(const z of [3.04,3.32])cyl(kitchen,P.iron,x,1.087,z,.103,.03,'metal');
  box(kitchen,P.iron,.65,.59,2.83,.56,.54,.055,'metal','Oven facade');box(kitchen,glass,.65,.57,2.789,.41,.31,.019,'wood','Oven glass');
  mesh(kitchen,basinGeometry([[0,0],[.6,0],[.95,.05],[1,.13],[.93,.15],[.69,.06],[0,.04]]),mat(P.white,'ceramic'),2.00,1.016,3.21,'Hollow farmhouse wash sink').scale.set(.245,1,.225);
  tube(kitchen,P.iron,[[2,1.05,3.40],[2,1.23,3.40],[2,1.30,3.27],[2,1.26,3.18]],.019,'Sink tap');
  for(const x of [1.02,1.25,1.48]){cyl(kitchen,P.white,x,1.17,3.37,.072,.28,'ceramic');cyl(kitchen,P.sage,x,1.318,3.37,.078,.034,'wood');}
  box(kitchen,P.oak,1.27,1.72,3.49,1.90,.075,.30,'wood','Open kitchen shelf');
  for(let i=0;i<5;i++){cyl(kitchen,P.white,.57+i*.30,1.81,3.47,.07,.11,'ceramic');cyl(kitchen,P.sage,.57+i*.30,1.87,3.47,.073,.014,'ceramic');}
  // Den mindre matplatsen har stolarna vända mot bordet, med utdragsyta.
  // Bordets bakre kant lämnar över 0,80 m fri arbetsyta framför köksbänken.
  const dining=group(inside,'Farmhouse dining table');
  const DX=1.70,DZ=1.66,TW=.72,TD=.70;
  box(dining,P.oak,DX,.83,DZ,TW,.095,TD,'wood','Dining tabletop',true);for(const x of [DX-.29,DX+.29])for(const z of [DZ-.28,DZ+.28])box(dining,P.oak3,x,.43,z,.075,.78,.075,'wood','Table leg');
  box(dining,P.linen,DX,.887,DZ,.54,.021,.62,'fabric','Linen table runner');
  cyl(dining,P.sage,DX,.99,DZ,.10,.20,'ceramic',.05,'Flower vase');for(let j=0;j<4;j++)beam(dining,0x627a4d,[DX,.99,DZ],[DX-.09+j*.055,1.24,DZ-.02+(j%2)*.07],.012,.012,'wood','Flower stem');
  obs(DX,DZ,TW,TD);
  for(const [x,turn] of [[1.09,Math.PI/2],[2.31,-Math.PI/2]]){const chair=group(dining,'Dining chair',x,Y,DZ);chair.rotation.y=turn;box(chair,P.oak,0,.45,0,.41,.075,.42,'wood','Seat',true);for(const x of [-.15,.15])for(const z of [-.15,.15])box(chair,P.oak3,x,.225,z,.047,.45,.047,'wood','Chair leg');for(const x of [-.17,.17])box(chair,P.oak3,x,.71,-.18,.045,.45,.045,'wood','Back posts');box(chair,P.oak2,0,.88,-.18,.36,.15,.055,'wood','Chair back');obs(x,DZ,.42,.41);}
  pendant(inside,DX,E-.26,DZ);
  // Vardagsrummet med stoppad soffa, soffbord, bokhylla och vävd matta.
  const living=group(inside,'Farmhouse living room');
  box(living,P.oak3,6.27,.30,2.04,.90,.38,1.9,'wood','Sofa frame',true);box(living,P.blue,6.17,.50,2.04,.76,.18,1.77,'fabric','Sofa cushions',true);box(living,P.blue,6.62,.91,2.04,.18,.84,1.90,'fabric','Sofa back',true);for(const z of [1.10,2.98])box(living,P.blue,6.23,.69,z,.85,.38,.18,'fabric','Sofa arm',true);for(const z of [1.48,2.52])box(living,P.linen,6.37,.85,z,.20,.46,.38,'fabric','Throw cushion',true);
  obs(6.27,2.04,.92,1.96);box(living,P.terr,4.95,Y+.018,2.20,1.75,.026,1.65,'fabric','Woven rug');for(const z of [1.43,2.97])box(living,P.cream,4.95,Y+.035,z,1.68,.012,.075,'fabric','Rug stripe');
  box(living,P.oak2,4.47,.51,2.20,.48,.085,.76,'wood','Coffee table',true);for(const x of [4.29,4.65])for(const z of [1.90,2.50])box(living,P.oak3,x,.29,z,.06,.42,.06,'wood','Coffee table leg');obs(4.47,2.20,.48,.76);
  box(living,P.cream,4.39,.57,2.32,.19,.042,.25,'fabric','Open book');cyl(living,P.white,4.58,.64,2.01,.068,.14,'ceramic');
  const shelf=group(living,'Bookcase');for(const x of [5.07,5.65])box(shelf,P.oak3,x,.96,3.36,.065,1.7,.32,'wood','Bookshelf sides');for(const y of [.18,.51,.84,1.17,1.72])box(shelf,P.oak,5.36,y,3.36,.63,.065,.37,'wood','Bookshelf board');for(let i=0;i<5;i++){const x=5.11+i*.106;box(shelf,[P.blue,P.terr,P.sage,P.linen][i%4],x,.64,3.34,.10,.24,.25,'fabric','Book');box(shelf,[P.sage,P.cream,P.terr][i%3],x,1.00,3.34,.10,.30,.25,'fabric','Book');}
  obs(5.36,3.36,.66,.42);
  const lamp=group(living,'Reading lamp',5.51,Y,1.02);cyl(lamp,P.iron,0,.045,0,.145,.07,'metal');cyl(lamp,P.brass,0,.76,0,.022,1.42,'metal');cyl(lamp,P.linen,0,1.50,0,.21,.25,'fabric',.10);cyl(lamp,0xffddb4,0,1.37,0,.18,.018,'glow');
  pendant(inside,5.32,E-.26,2.4);
  // Sängen står med huvudända mot västväggen så att en hel långsida kan nås.
  // Byrån står mot östväggen med cirka 0,90 m fri yta även när lådan är utdragen.
  const bedroom=group(inside,'Farmhouse bedroom');
  const bed=group(bedroom,'Bed',1.31,0,5.21);bed.rotation.y=-Math.PI/2;
  box(bed,P.oak3,0,.32,0,1.01,.36,1.90,'wood','Bed frame',true);box(bed,P.linen,0,.57,0,.95,.19,1.82,'fabric','Mattress',true);box(bed,P.sage,0,.69,-.21,.96,.13,1.34,'fabric','Quilt',true);box(bed,P.cream,0,.76,.63,.79,.18,.40,'fabric','Pillow',true);box(bed,P.oak3,0,.92,.89,1.05,.96,.08,'wood','Headboard',true);obs(1.31,5.21,1.92,1.05);
  const dresser=group(bedroom,'Dresser furniture',0,Y,0);villaDresser(dresser,furniture,3.56,5.08,1.12,.40,0,-Math.PI/2);const oldShadow=dresser.getObjectByName('Furniture contact shadow');if(oldShadow)oldShadow.parent.remove(oldShadow);shadow(dresser,3.56,5.08,.59,1.31,.023);obs(3.56,5.08,.41,1.15);
  cyl(bedroom,P.sage,3.56,1.185,4.70,.075,.22,'ceramic',.048,'Bedside lamp base');cyl(bedroom,P.cream,3.56,1.38,4.70,.17,.22,'fabric',.08,'Bedside lamp shade');
  for(let i=0;i<3;i++)box(bedroom,[P.blue,P.terr,P.linen][i],3.56,1.05+i*.039,5.28,.26,.034,.18,'fabric','Bedside book');
  box(bedroom,P.blue,1.70,Y+.018,4.14,2.05,.026,.55,'fabric','Bedroom rag rug');pendant(inside,2.25,E-.26,4.65);
  // Badrummet: riktigt ihåliga keramikkärl, spegel, dusch och kakel.
  const bath=group(inside,'Farmhouse bathroom');
  box(bath,0xc4c5b8,5.38,Y+.008,4.78,2.77,.018,2.05,'tile','Bathroom tile floor');
  for(let i=0;i<10;i++)for(let j=0;j<5;j++)box(bath,[0xddd8c7,0xc8d1c5,0xd4d7cc][(i+j)%3],4.03+i*.265,Y+.14+j*.25,B-.094,.253,.240,.025,'tile','Bathroom wall tile');
  const toilet=group(bath,'Toilet',6.32,0,4.17);toilet.rotation.y=-Math.PI/2;
  // Cistern mot östväggen, skålen och den användbara fria ytan vända västerut.
  box(toilet,P.white,0,.56,-.30,.35,.62,.21,'ceramic','Toilet cistern');
  mesh(toilet,basinGeometry([[0,0],[.8,0],[.94,.035],[.62,.16],[.9,.25],[0,.25]]),mat(P.white,'ceramic'),0,Y,0,'Toilet pedestal').scale.set(.13,1,.155);
  mesh(toilet,basinGeometry([[0,0],[.52,0],[.8,.05],[1,.155],[.98,.20],[.85,.204],[.74,.17],[.57,.087],[.25,.04],[0,.04]]),mat(P.white,'ceramic'),0,Y+.26,0,'Hollow toilet bowl').scale.set(.195,1,.23);obs(6.42,4.17,.65,.41);
  const vx=4.40,vz=5.42;box(bath,P.oak,vx,.42,vz,.62,.62,.45,'wood','Vanity cabinet',true);box(bath,P.oak2,vx,.77,vz,.67,.08,.47,'wood','Vanity countertop');
  mesh(bath,basinGeometry([[0,0],[.55,0],[.85,.043],[1,.11],[.94,.137],[.83,.13],[.67,.073],[.36,.028],[0,.025]]),mat(P.white,'ceramic'),vx,.82,vz,'Hollow wash basin').scale.set(.24,1,.18);
  tube(bath,P.iron,[[vx,.84,vz+.15],[vx,.99,vz+.15],[vx,1.025,vz+.06],[vx,.99,vz-.04]],.016,'Vanity tap');box(bath,P.oak2,vx,1.51,B-.10,.57,.65,.05,'wood','Mirror frame');box(bath,0x9eb7b5,vx,1.51,B-.13,.49,.56,.018,'ceramic','Mirror glass');obs(vx,vz,.65,.48);
  box(bath,P.white,6.26,Y+.06,5.22,.88,.12,.87,'ceramic','Shower base',true);
  // Öppen sida åt den centrala gången; den fasta skärmen står mot WC:n.
  box(bath,glass,6.26,1.03,4.79,.86,1.80,.024,'wood','Glass shower screen');box(bath,P.iron,6.26,1.93,4.79,.90,.05,.045,'metal','Shower rail');tube(bath,P.iron,[[6.71,.92,5.22],[6.71,1.89,5.22],[6.50,2.03,5.22]],.024,'Shower riser');cyl(bath,P.iron,6.49,2.02,5.22,.10,.055,'metal');obs(6.26,5.22,.90,.88);
  pendant(inside,5.35,E-.26,4.73);
 }
 return model;
}

// Staket och grödor återanvänder blockoutens exakta avgränsningar och jordfält.
// Instanser håller nere antalet ritanrop; höjden samplas vid varje stolpe.
export function farmsteadCropRows(life){
 const field=life.surfaces.find(s=>s.type==='field');return field?life.objects.filter(o=>o.type==='crop'&&Math.abs(o.x-field.x)<field.w/2&&Math.abs(o.z-field.z)<field.d/2):[];
}
export function buildFarmsteadGrounds(parent,life,terrain){
 const root=group(parent,'Farmstead field and split rail fence'),ge=new THREE.BoxGeometry(1,1,1),batches=new Map(),tmp=new THREE.Object3D();
 function item(c,k,x,y,z,w,h,d,rx=0,ry=0,rz=0){const key=c+'|'+k;if(!batches.has(key))batches.set(key,{c,k,m:[]});tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix();batches.get(key).m.push(tmp.matrix.clone());}
 for(const b of life.boundaries.filter(b=>b.lotId==='farm')){
  const horizontal=b.w>b.d,len=horizontal?b.w:b.d,n=Math.max(1,Math.ceil(len/1.45)),step=len/n;
  for(let i=0;i<=n;i++){const o=-len/2+i*step,x=b.x+(horizontal?o:0),z=b.z+(horizontal?0:o),y=terrain.sample(x,z);item(P.oak3,'wood',x,y+.47,z,.15,.94,.15);item(P.oak2,'wood',x,y+.98,z,.18,.09,.18,0,Math.PI*.25);}
  for(let i=0;i<n;i++){const o=-len/2+(i+.5)*step,x=b.x+(horizontal?o:0),z=b.z+(horizontal?0:o),a=terrain.sample(x-(horizontal?step/2:0),z-(horizontal?0:step/2)),q=terrain.sample(x+(horizontal?step/2:0),z+(horizontal?0:step/2)),slope=Math.atan2(q-a,step),actual=Math.hypot(step,q-a);
   for(const h of [.28,.58,.86])item(h===.86?P.oak2:P.oak,'wood',x,(a+q)/2+h,z,horizontal?actual:.11,.09,horizontal?.11:actual,horizontal?0:-slope,0,horizontal?slope:0);
  }
 }
 for(const [j,row] of farmsteadCropRows(life).entries()){
  for(let z=row.z-row.d/2+.19,i=0;z<row.z+row.d/2-.15;z+=.22,i++){
   const x=row.x+Math.sin((j+2)*i*1.72)*.11,y=terrain.sample(x,z)+.08,h=.55+.19*Math.sin(i*2.7+j*.98);
   item(0x738a48,'wood',x,y+h/2,z,.020,h,.020,0,0,.063*Math.sin(i));item([0xc3ac60,0xb6a154,0xd1bb73][(i+j)%3],'fabric',x,y+h,z,.07,.17,.055,0,0,.13*Math.sin(i*4.6));
   item(0x81974b,'wood',x+.08,y+h*.54,z,.14,.026,.032,0,0,-.55);item(0x697f42,'wood',x-.065,y+h*.7,z,.14,.021,.033,0,0,.61);
  }
 }
 for(const {c,k,m} of batches.values()){const a=new THREE.InstancedMesh(ge,mat(c,k),m.length);m.forEach((v,i)=>a.setMatrixAt(i,v));a.instanceMatrix.needsUpdate=true;a.name='Farmstead field or fence instance';a.castShadow=true;a.receiveShadow=true;root.add(a);}return root;
}
