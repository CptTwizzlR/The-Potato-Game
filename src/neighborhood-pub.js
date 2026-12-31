import * as THREE from 'three';
import {hotelTexture,hotelBox,hotelContactMaterial} from './neighborhood-hotel-finish.js';
import {createHome2Furniture} from './neighborhood-home2-finish.js';
import {villaDresser} from './neighborhood-home4-finish.js';
import {basinGeometry} from './neighborhood-home2-bathroom.js';

// Landsbygdens äldre värdshus. Den tidigare byggnadsvolymens läge, bredd och djup
// behålls; entrén ligger mot infarten på norra gavelns långsida.
export const PUB={w:7.4,d:6.1,doorX:3.70,story:2.68,front:1.33,ground:.10};
const {w:W,d:D,front:F,ground:Y}=PUB;
const E=2.78,R=4.03,T=.16,LEFT=.16,RIGHT=W-.16,BACK=D-.16,C=(F+BACK)/2;
const palette={cream:0xe6d4b4,plaster:0xe1caaa,stone:0x9b8b73,warmStone:0xa79a83,darkStone:0x8c8172,green:0x385748,greenLight:0x536e54,oak:0xa57a47,oakLight:0xbe9765,oakDark:0x684a34,woodDark:0x4d3626,slate:0x424e53,slateLight:0x49565b,slateDark:0x3e4a4f,brass:0xc2a06c,iron:0x35413d,brick:0x9b6450,deepRed:0x804d45,burgundy:0x82423f,linen:0xdeccb0,white:0xf0eee4};
const mats=new Map(),paint=c=>new THREE.Color(c).convertSRGBToLinear();
function mat(c,kind='plaster'){
 const key=c+'|'+kind;if(!mats.has(key))mats.set(key,new THREE.MeshStandardMaterial({color:paint(c),roughness:kind==='metal'?.32:kind==='wood'?.77:kind==='ceramic'?.27:.89,metalness:kind==='metal'?.46:0,map:kind==='metal'||kind==='ceramic'?null:hotelTexture(kind),emissive:kind==='light'?paint(c):0,emissiveIntensity:kind==='light'?.85:0}));
 return mats.get(key);
}
const glass=new THREE.MeshStandardMaterial({color:paint(0xa6c0bd),roughness:.16,metalness:.08,transparent:true,opacity:.26,depthWrite:false,side:THREE.DoubleSide});
const white=mat(palette.white,'ceramic'),chrome=mat(0xaab4b1,'metal');
const group=(g,name,x=0,y=0,z=0)=>{const a=new THREE.Group();a.name=name;a.position.set(x,y,z);g.add(a);return a;};
function mesh(g,geo,m,x,y,z,name){
 const a=new THREE.Mesh(geo,m);a.name=name||'';a.position.set(x,y,z);a.castShadow=!m.transparent;a.receiveShadow=true;g.add(a);return a;
}
function box(g,c,x,y,z,a,b,d,kind='plaster',name='',bevel=true,soft=false){
 return mesh(g,hotelBox(a,b,d,bevel,soft),typeof c==='number'?mat(c,kind):c,x,y,z,name);
}
function cyl(g,c,x,y,z,r,h,kind='wood',r2=r,name=''){return mesh(g,new THREE.CylinderGeometry(r2,r,h,16),typeof c==='number'?mat(c,kind):c,x,y,z,name);}
function tube(g,c,pts,r=.017){return mesh(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),12,r,8,false),typeof c==='number'?mat(c,'metal'):c,0,0,0);}
function sphere(g,c,x,y,z,r,kind='stone'){return mesh(g,new THREE.SphereGeometry(r,12,8),mat(c,kind),x,y,z);}
function shadow(g,x,z,a,d,y=Y+.016){const m=mesh(g,new THREE.PlaneGeometry(a,d),hotelContactMaterial(),x,y,z);m.rotation.x=-Math.PI/2;m.castShadow=false;return m;}
function sign(g,text,subtitle,x,y,z,a,b,turn=Math.PI){
 const a1=group(g,text+' sign',x,y,z);a1.rotation.y=turn;
 box(a1,palette.woodDark,0,0,0,a+.10,b+.10,.075,'wood');
 box(a1,palette.brass,0,0,.044,a+.045,b+.045,.017,'metal');
 box(a1,palette.green,0,0,.058,a,b,.018,'wood');
 if(typeof document!=='undefined'){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=256;const ctx=canvas.getContext('2d');
  ctx.fillStyle='#304d3e';ctx.fillRect(0,0,768,256);ctx.strokeStyle='#c9ac71';ctx.lineWidth=5;ctx.strokeRect(16,16,736,224);ctx.strokeRect(26,26,716,204);ctx.fillStyle='#f0d7a4';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 68px Georgia';ctx.fillText(text,384,subtitle?104:128,700);
  if(subtitle){ctx.font='25px Georgia';ctx.fillText(subtitle,384,182,640);}
  let m=new THREE.CanvasTexture(canvas);m.encoding=THREE.sRGBEncoding;ctx.save();ctx.restore();mesh(a1,new THREE.PlaneGeometry(a-.027,b-.026),new THREE.MeshStandardMaterial({map:m,roughness:.88}),0,0,.069,'Painted lettering');
 }
 return a1;
}
function hangingLamp(g,x,y,z,drop=.28,outdoor=false){
 const a=group(g,'Warm brass pendant',x,y,z);
 box(a,palette.woodDark,0,0,0,.13,.06,.13,'wood');cyl(a,palette.brass,0,-drop/2,0,.015,drop,'metal');
 cyl(a,palette.green,0,-drop,0,.24,.14,'metal',.10,'Enamel lamp shade');
 cyl(a,mat(0xffdfac,'light'),0,-drop-.077,0,.19,.02,'light');
 if(!outdoor){const light=new THREE.PointLight(0xffdfad,.40,3.8,1.8);light.position.set(0,-drop-.16,0);a.add(light);}
}
function wallLamp(g,x,y,z,turn=Math.PI){const a=group(g,'Exterior lantern',x,y,z);a.rotation.y=turn;box(a,palette.iron,0,0,0,.14,.24,.06,'metal');tube(a,palette.iron,[[0,.1,.06],[0,.14,.16],[0,.12,.24],[0,.03,.24]],.022);box(a,0xffd5a3,0,-.045,.24,.13,.17,.13,'light');box(a,palette.iron,0,-.155,.24,.19,.045,.19,'metal');cyl(a,palette.iron,0,.06,.24,.15,.09,'metal',.05);for(const X of [-.067,.067])for(const Z of [.17,.31])box(a,palette.iron,X,-.045,Z,.016,.18,.016,'metal');}
function tileRoof(g){
 const rx=.14,slope=(R-E)/(C-F);const z0=.94,z1=D-.02;
 for(const side of [-1,1]){
  const lo=side===-1?z0:C,hi=side===-1?C:z1,cz=(lo+hi)/2,cy=R-Math.abs(cz-C)*slope,rot=side===-1?-Math.atan(slope):Math.atan(slope);
  const a=box(g,palette.slateDark,W/2,cy,cz,W-.04,.14,(hi-lo)*Math.sqrt(1+slope*slope),'stone','Tight roof deck',false);a.rotation.x=rot;
  const n=6;
  for(let j=0;j<n;j++){
   const tz=lo+(j+.5)*(hi-lo)/n,ty=R-Math.abs(tz-C)*slope+.087;
   for(let i=0;i<17;i++){const c=[palette.slate,palette.slateLight,palette.slateDark][(i+j*2)%3];const roof=box(g,c,.225+i*.432,ty,tz,.421,.046,(hi-lo)/n*Math.sqrt(1+slope*slope)+.028,'stone','Slate shingle',false);roof.rotation.x=rot;}
  }
  for(const x of [rx,W-rx]){const a=box(g,palette.woodDark,x,cy-.025,cz,.12,.18,(hi-lo)*Math.sqrt(1+slope*slope)+.05,'wood','Rake board');a.rotation.x=rot;}
  const ze=side===-1?z0:z1,ye=R-Math.abs(ze-C)*slope-.05;
  box(g,palette.woodDark,W/2,ye,ze,W-.04,.16,.11,'wood','Fascia');
  box(g,palette.iron,W/2,ye-.065,ze+(side*.045),W-.08,.09,.08,'metal','Gutter');
 }
 for(let i=0;i<17;i++)cyl(g,palette.slateDark,.23+i*.432,R+.085,C,.085,.435,'stone').rotation.z=Math.PI/2;
 // Riktig sluten gavel fyller skarven från takfot till nock.
 for(const x of [LEFT,RIGHT]){
  const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute([x,E,F,x,E,BACK,x,R,C,x,E,BACK,x,E,F,x,R,C],3));geom.computeVertexNormals();
  mesh(g,geom,mat(palette.plaster),0,0,0,'Sealed triangular gable');
  box(g,palette.oakDark,x,E+.05,C,.10,.15,BACK-F,'wood','Gable tie beam');
 }
 const chimney=group(g,'Brick chimney',1.17,0,C+.60);
 box(chimney,palette.brick,0,3.52,0,.50,1.22,.55,'stone');
 for(let i=0;i<7;i++)for(let j=0;j<2;j++){const c=[0x9b6450,0xaa745b,0x885542][(i+j)%3];box(chimney,c,-.13+j*.26,3.0+i*.155,.285,.246,.143,.025,'stone','Masonry',false);}
 box(chimney,palette.darkStone,0,4.15,0,.62,.11,.67,'stone','Chimney cap');
 for(const [x,z] of [[.23,z0-.02],[W-.23,z1+.02]]){const h=R-Math.abs(z-C)*slope-.10;tube(g,palette.iron,[[x,h,z],[x,h-.15,z],[x,h-.25,z+(z<C?.09:-.09)],[x,.25,z+(z<C?.09:-.09)],[x,.14,z+(z<C?-.065:.065)]],.043);}
}
function bottle(g,x,y,z,c){const a=group(g,'Bottle',x,y,z);cyl(a,c,0,.089,0,.038,.16,'ceramic');cyl(a,c,0,.19,0,.038,.045,'ceramic',.021);cyl(a,c,0,.225,0,.021,.055,'ceramic');cyl(a,palette.brass,0,.257,0,.024,.016,'metal');box(a,palette.linen,0,.09,.038,.049,.067,.006,'plaster');}
function mug(g,x,y,z,c=palette.white){const m=group(g,'Ceramic mug',x,y,z);cyl(m,c,0,.052,0,.053,.104,'ceramic');cyl(m,palette.woodDark,0,.105,0,.043,.005,'ceramic');const h=mesh(m,new THREE.TorusGeometry(.035,.009,8,16),mat(c,'ceramic'),.056,.055,0);h.rotation.y=0;}
function stool(g,x,z){const a=group(g,'Bar stool',x,Y,z);cyl(a,palette.woodDark,0,.34,0,.036,.66,'wood');cyl(a,palette.brass,0,.25,0,.21,.03,'metal');cyl(a,palette.burgundy,0,.69,0,.21,.11,'fabric');cyl(a,palette.oak,0,.62,0,.20,.055,'wood');cyl(a,palette.iron,0,.06,0,.17,.045,'metal');shadow(g,x,z,.64,.64);}
function chair(g,x,z,turn=0){
 const a=group(g,'Oak dining chair',x,Y,z);a.rotation.y=turn;
 box(a,palette.woodDark,0,.42,0,.43,.075,.42,'wood','Chair frame',true,true);
 box(a,palette.burgundy,0,.478,0,.39,.066,.38,'fabric','Cushion',true,true);
 for(const X of [-.16,.16])for(const Z of [-.16,.16])box(a,palette.oakDark,X,.22,Z,.047,.42,.047,'wood');
 for(const X of [-.17,.17])box(a,palette.oakDark,X,.685,-.18,.045,.45,.045,'wood');
 box(a,palette.oak,0,.86,-.18,.34,.12,.045,'wood');
 for(const X of [-.10,0,.10])box(a,palette.oakDark,X,.69,-.18,.033,.24,.035,'wood');
 shadow(g,x,z,.63,.63);
}
function table(g,x,z,out=false){
 const a=group(g,out?'Terrace table':'Pub oak table',x,Y,z);cyl(a,palette.oak,0,.75,0,.42,.08,'wood');cyl(a,palette.woodDark,0,.37,0,.09,.68,'wood');cyl(a,palette.iron,0,.041,0,.25,.07,'metal');
 const m=cyl(a,palette.white,0,.807,0,.10,.025,'ceramic');m.scale.z=.75;
 mug(a,.18,.79,-.08);
 if(!out){cyl(a,palette.brass,0,.84,.15,.048,.095,'metal');sphere(a,0xffc97f,0,.915,.15,.028,'light');}
 shadow(g,x,z,1.08,1.08);
}
function planter(g,x,z,h=.32){
 const p=group(g,'Planter with geraniums',x,Y,z);
 box(p,palette.oakDark,0,h/2,0,.62,h,.33,'wood');box(p,palette.oak,0,h-.025,0,.67,.085,.38,'wood');box(p,0x665040,0,h+.015,0,.55,.026,.29,'stone');
 for(let i=0;i<6;i++){const px=-.225+i*.09,pz=(i%2?.075:-.07),c=[0xac4c45,0xc96b59,0xe5cba0][i%3];sphere(p,0x59723c,px,h+.09,pz,.085);sphere(p,c,px,h+.185,pz,.061);}
}
export function createCountryPub(parent,{finish=true}={}){
 const root=group(parent,'Country Pub'),arch=group(root,'Exterior'),inside=group(root,'Interior'),roof=group(root,'Roof'),grounds=group(root,'Terrace'),moves=group(root,'Working doors');
 const colliders=[[]],doors=[],rect=(x0,x1,z0,z1)=>({x0,x1,z0,z1});
 const regions=[rect(LEFT+T/2,RIGHT-T/2,F+T/2,BACK-T/2)];
 const model={root,s:PUB,ground:Y,colliders,doors,regions,stair:null,bounds:{minX:-1.6,maxX:W+1.6,minZ:-1.6,maxZ:D+1.6},setView(view){roof.visible=view!=='interior';},toggleDoor(d){d.open=!d.open;d.pivot.rotation.y=d.open?d.angle:0;}};
 if(!finish){
  // Tidigare blockout i samma koordinater: endast presentation för jämförelsen.
  box(root,0xb28b56,W/2,2.1,D/2,W,4.2,D,'plaster','Former blockout',false);
  box(root,0x754f3c,W/2,4.34,D/2,W+.35,.28,D+.4,'plaster','Former flat roof',false);
  box(root,0x4a6450,W/2,2,-.08,3.1,.85,.18,'plaster');
  box(root,0x93724f,W/2,.12,-1,5.5,.24,1.9,'plaster');return model;
 }
 const furniture=createHome2Furniture(model);model.furniture=furniture;
 const obs=(x,z,a,d,label)=>{const r=rect(x-a/2,x+a/2,z-d/2,z+d/2);if(label)r.label=label;colliders[0].push(r);return r;};
 const pullbacks=[];model.pullbacks=pullbacks;
 // Möblernas fysiska fotavtryck och plats för att kunna dra stolen 60 cm.
 // Detta är avsiktligt bara planeringsdata, inga rörliga stolar.
 function seatSpace(x,z,w,d,dir,label){const occupied=obs(x,z,w,d,label),distance=.60;const pulled=rect(x+dir*distance-w/2,x+dir*distance+w/2,z-d/2,z+d/2);pullbacks.push({label,occupied,pulled,dir,distance});}
 function strip(g,axis,f,a,b,y,h,c=palette.plaster,depth=T,kind='plaster',name='Wall'){
  if(b-a<.0001||h<.0001)return;
  if(axis==='x')box(g,c,(a+b)/2,y,f,b-a,h,depth,kind,name,false);else box(g,c,f,y,(a+b)/2,depth,h,b-a,kind,name,false);
 }
 function wall(axis,f,a,b,openings=[],interior=false){
  const g=interior?inside:arch,COL=interior?palette.cream:palette.plaster;
  let from=a;for(const o of [...openings,{a:b,b:b,y0:Y,y1:E}]){
   if(from<o.a-.001){strip(g,axis,f,from,o.a,(Y+E)/2,E-Y,COL);if(axis==='x')colliders[0].push(rect(from,o.a,f-T/2,f+T/2));else colliders[0].push(rect(f-T/2,f+T/2,from,o.a));}
   if(o.b>o.a){
    strip(g,axis,f,o.a,o.b,(Y+o.y0)/2,o.y0-Y,COL);
    strip(g,axis,f,o.a,o.b,(E+o.y1)/2,E-o.y1,COL);
    if(o.kind==='window'){if(axis==='x')colliders[0].push(rect(o.a,o.b,f-T/2,f+T/2));else colliders[0].push(rect(f-T/2,f+T/2,o.a,o.b));windowFrame(axis,f,o);}
   }from=o.b;
  }
 }
 function windowFrame(axis,f,o){
  const zsign=(axis==='x'?(f===F?-1:1):(f===LEFT?-1:1)),af=(axis==='x'?zsign:zsign);
  const mid=(o.a+o.b)/2,h=o.y1-o.y0,y=o.y0+h/2;
  for(const off of [-1,1]){
   const at=f+off*(T/2+.033),c=palette.green;
   for(const v of [o.a-.035,o.b+.035])strip(arch,axis,at,v-.041,v+.041,y,h+.18,c,.072,'wood','Sash jamb');
   for(const v of [o.y0-.044,o.y1+.044])strip(arch,axis,at,o.a-.095,o.b+.095,v,.087,c,.075,'wood','Sash sill');
   strip(arch,axis,at,o.a,o.b,y,.036,c,.047,'wood','Window transom');
   strip(arch,axis,at,mid-.023,mid+.023,y,h,c,.048,'wood','Window mullion');
   for(const q of [-1,1])strip(arch,axis,at,mid+q*(o.b-o.a)*.25-.012,mid+q*(o.b-o.a)*.25+.012,y,h,c,.024,'wood');
  }
  strip(arch,axis,f,o.a,o.b,y,h,glass,.021,'plaster','Real glass pane');
  strip(arch,axis,f+af*.125,o.a-.13,o.b+.13,o.y0-.108,.085,palette.warmStone,.24,'stone','Stone window sill');
 }
 const window=(a,b)=>({a,b,y0:.97,y1:2.22,kind:'window'}),entry={a:3.15,b:4.25,y0:Y,y1:2.30,kind:'door'},wc={a:4.76,b:5.60,y0:Y,y1:2.13,kind:'door'};
 wall('x',F,LEFT,RIGHT,[window(.65,2.73),entry,window(4.66,6.70)]);
 wall('x',BACK,LEFT,RIGHT,[window(2.85,4.63)]);
 wall('z',LEFT,F,BACK,[window(2.30,3.77)]);
 wall('z',RIGHT,F,BACK,[window(1.92,3.72)]);
 // Halva väggar med sockelsten, utan att försegla glas eller dörröppning.
 for(const [axis,f,a,b] of [['x',F,LEFT,entry.a-.05],['x',F,entry.b+.05,RIGHT],['x',BACK,LEFT,RIGHT],['z',LEFT,F,BACK],['z',RIGHT,F,BACK]]){
  const side=axis==='x'?(f===F?-1:1):(f===LEFT?-1:1),v=f+side*(T/2+.026);
  for(let j=0;j<3;j++){const step=.43;for(let u=a+(j%2?-.18:0),i=0;u<b;u+=step,i++){const lo=Math.max(a,u),hi=Math.min(b,u+step-.012);if(hi>lo)strip(arch,axis,v,lo,hi,Y+.11+j*.18,.165,[palette.stone,palette.warmStone,palette.darkStone][(i+j)%3],.065,'stone','Rubble course');}}
  strip(arch,axis,v,a,b,Y+.62,.095,palette.warmStone,.10,'stone','Stone water table');
 }
 for(const x of [LEFT,RIGHT])for(const z of [F,BACK])for(let i=0;i<7;i++)box(arch,i%2?palette.warmStone:palette.stone,x+(x===LEFT?-.06:.06),.83+i*.27,z+(z===F?-.04:.04),i%2?.23:.30,.25,i%2?.30:.23,'stone','Corner quoins');
 for(const [axis,f,a,b] of [['x',F,LEFT,RIGHT],['x',BACK,LEFT,RIGHT],['z',LEFT,F,BACK],['z',RIGHT,F,BACK]])strip(arch,axis,f,a,b,E-.08,.18,palette.oakDark,.23,'wood','Timber eave band');
 tileRoof(roof);
 // Riktig entré och toalettens dörrar med separat led och geometrisk kollision.
 function door(axis,f,o,label,inward=1){
  const mid=(o.a+o.b)/2,h=o.y1-o.y0,span=o.b-o.a,x=axis==='x'?o.a:f,z=axis==='x'?f:o.a,turn=axis==='x'?0:-Math.PI/2;
  const a=group(moves,label,x,Y,z);a.rotation.y=turn;
  const pivot=group(a,'Hinge');
  const panel=label==='Entrance'?palette.green:palette.oakDark;
  box(pivot,panel,span/2,h*.33,0,span-.018,h*.66,.075,'wood','Raised lower panel');
  box(pivot,panel,span/2,h*.94,0,span-.018,h*.12,.075,'wood');
  if(label==='Entrance'){
   for(const u of [.05,span-.05])box(pivot,panel,u,h*.79,0,.10,h*.30,.075,'wood');
   box(pivot,glass,span/2,h*.79,0,span-.20,h*.245,.022,'plaster','Transom glass');
   box(pivot,panel,span/2,h*.79,0,.035,h*.27,.045,'wood');
  }else box(pivot,panel,span/2,h*.79,0,span-.018,h*.30,.075,'wood');
  for(const v of [.34,.95])for(const sign of [-1,1])box(pivot,label==='Entrance'?palette.greenLight:palette.oak,span/2,v,sign*.044,span-.19,.43,.025,'wood','Inset moulding');
  for(const side of [-1,1]){box(pivot,palette.brass,span-.13,.99,.052*side,.06,.13,.025,'metal');tube(pivot,palette.brass,[[span-.13,.98,side*.075],[span-.13,.98,side*.105],[span-.25,.98,side*.105]],.015);}
  for(const v of [o.a-.050,o.b+.05])strip(arch,axis,f,v-.05,v+.05,Y+h/2,h+.05,label==='Entrance'?palette.green:palette.oakDark,.21,'wood','Door jamb');
  strip(arch,axis,f,o.a-.10,o.b+.10,o.y1+.05,.10,label==='Entrance'?palette.green:palette.oakDark,.21,'wood','Door lintel');
  const d={axis,fixed:f,a:o.a,q:o.b,x:axis==='x'?mid:f,z:axis==='x'?f:mid,floor:0,label,open:false,pivot,angle:inward*Math.PI*.48};doors.push(d);return d;
 }
 door('x',F,entry,'Entrance',-1);
 // Trallen ligger inom tidigare fotavtryck, med fri gång i mitten.
 box(grounds,palette.oakDark,W/2,.041,F/2,W-.28,.082,F-.06,'wood','Deck foundation',false);
 for(let i=0;i<9;i++)box(grounds,i%3===0?palette.oakLight:palette.oak,W/2,.086,.08+i*.137,W-.26,.036,.131,'wood','Deck board',false);
 for(const x of [.28,W-.28]){box(grounds,palette.oakDark,x,1.20,.22,.11,2.40,.11,'wood','Porch post');box(grounds,palette.warmStone,x,.20,.22,.23,.26,.23,'stone','Post foot');const a=box(grounds,palette.oakDark,x,2.11,.39,.10,.48,.12,'wood');a.rotation.x=.58;obs(x,.22,.18,.18);}
 box(grounds,palette.oakDark,W/2,2.40,.19,W-.18,.16,.12,'wood','Porch header');
 const canopy=box(grounds,palette.slate,W/2,2.49,.72,W-.08,.11,1.38,'stone','Covered terrace');canopy.rotation.x=-.14;
 for(let i=0;i<17;i++){const a=box(grounds,i%2?palette.greenLight:palette.green,.22+i*.435,2.55,.72,.42,.035,1.38,'metal','Canopy seam',false);a.rotation.x=-.14;}
 sign(grounds,'COUNTRY PUB','EST. 1968  ·  MILLHAVEN',W/2,2.32,.08,2.85,.40);
 wallLamp(grounds,2.88,2.10,F-.18);wallLamp(grounds,4.53,2.10,F-.18);
 // Borden står centrerade i sina egna 3 m-bås. Stolarna kan dras åt sidan,
 // utan att överlappa entréns fria mittgång. Krukorna står mot fasaden.
 for(const [x,z] of [[1.65,.62],[5.75,.62]]){table(grounds,x,z,true);obs(x,z,.85,.84,'Terrace table');for(const s of [-1,1]){chair(grounds,x+s*.68,z,-s*Math.PI/2);seatSpace(x+s*.68,z,.45,.45,s,'Terrace chair');}}
 for(const x of [.55,6.86]){planter(grounds,x,1.10);obs(x,1.10,.64,.35,'Terrace planter');}
 // Pubgolv, innertak, lister och balkar. Belysningen är varm men inte ett nattfilter.
 box(inside,palette.oakLight,W/2,.064,(F+BACK)/2,W-.34,.075,BACK-F,'planks','Wide oak floor',false);
 box(inside,0xd4c19e,W/2,E-.13,(F+BACK)/2,W-.31,.10,BACK-F,'plaster','Closed ceiling',false);
 for(let z=F+.42;z<BACK;z+=.91)box(inside,palette.oakDark,W/2,E-.20,z,W-.35,.15,.13,'wood','Ceiling beam');
 for(const [axis,f,a,b] of [['x',F+.095,LEFT+.08,entry.a-.04],['x',F+.095,entry.b+.04,RIGHT-.08],['x',BACK-.095,LEFT+.08,5.23],['z',LEFT+.095,F+.10,BACK-.10],['z',RIGHT-.095,F+.10,4.39]]){
  strip(inside,axis,f,a,b,.50,.74,palette.oakDark,.055,'wood','Wainscoting');
  strip(inside,axis,f,a,b,.91,.085,palette.oak,.085,'wood','Chair rail');
  strip(inside,axis,f,a,b,Y+.055,.11,palette.woodDark,.085,'wood','Baseboard');
  for(let u=a+.22;u<b;u+=.34)strip(inside,axis,f,u-.021,u+.021,.50,.74,palette.oak,.075,'wood','Panel stile');
 }
 // Bardisk och bakomliggande hyllor; den fria passagen bakom disken ligger vid bakväggen.
 const bar=group(inside,'Oak public bar');
 box(bar,palette.oakDark,2.04,.58,3.50,.46,.94,2.83,'wood','Bar structure',true,true);
 box(bar,palette.oak,2.04,1.08,3.50,.60,.10,2.97,'wood','Rounded counter',true,true);
 for(let i=0;i<6;i++){const z=2.31+i*.47;box(bar,palette.oak,2.285,.60,z,.040,.67,.39,'wood');box(bar,palette.woodDark,2.311,.60,z,.033,.51,.28,'wood');}
 tube(bar,palette.brass,[[2.33,.22,2.10],[2.38,.22,2.16],[2.38,.22,4.85],[2.33,.22,4.91]],.026);
 for(let i=0;i<4;i++)tube(bar,palette.brass,[[2.28,.19,2.25+i*.82],[2.38,.22,2.25+i*.82]],.019);
 obs(2.04,3.50,.60,2.97,'Bar counter');
 box(bar,palette.oakDark,.53,.52,3.61,.54,.84,3.07,'wood','Back bar cabinets');box(bar,palette.oak,.53,.96,3.61,.58,.08,3.10,'wood');
 obs(.53,3.61,.58,3.10,'Back bar counter');
 for(const y of [1.35,1.83,2.24]){box(bar,palette.oak,.53,y,3.61,.52,.057,3.06,'wood','Bottle shelf');for(let i=0;i<11;i++){const z=2.20+i*.27;if((i+Math.round(y*10))%4!==0)bottle(bar,.67,y+.035,z,[0x658362,0x865640,0xa48d63][i%3]);}}
 for(const z of [2.12,3.61,5.10])box(bar,palette.oakDark,.36,1.68,z,.14,1.38,.10,'wood','Back shelf upright');
 for(const z of [2.60,3.55,4.50]){stool(bar,2.64,z);seatSpace(2.64,z,.44,.44,1,'Bar stool');}
 for(const z of [2.86,3.08,3.30]){const x=1.98;cyl(bar,palette.brass,x,1.31,z,.024,.34,'metal');tube(bar,palette.brass,[[x,1.45,z],[x+.07,1.49,z],[x+.14,1.43,z]],.022);box(bar,palette.oakDark,x,1.49,z,.045,.10,.05,'wood');}
 for(const z of [3.84,4.04])mug(bar,1.97,1.13,z);
 sign(bar,'HOUSE SPECIALS','POTATO CHIPS · TODAY',1.55,1.85,BACK-.095,1.38,.54,Math.PI);
 // Ett fyrsitsigt bord i stället för två runda trånga bord. Bänken nås
 // runt båda kortändarna och de lösa stolarna har fria bakåtytor.
 const dining=group(inside,'Dining alcove');
 const tableX=5.91,tableZ=2.90;
 box(dining,palette.oakDark,6.79,.30,tableZ,.54,.42,1.50,'wood','Bench base');
 box(dining,palette.burgundy,6.76,.53,tableZ,.55,.15,1.50,'fabric','Upholstered seat',true,true);
 for(let j=0;j<2;j++)box(dining,palette.burgundy,6.99,.81,tableZ-.375+j*.75,.16,.54,.73,'fabric','Vertical tuft',true,true);
 obs(6.76,tableZ,.58,1.50,'Banquette');
 box(dining,palette.oak,tableX,Y+.75,tableZ,.84,.09,1.08,'wood','Rounded dining tabletop',true,true);
 for(const z of [tableZ-.33,tableZ+.33]){cyl(dining,palette.woodDark,tableX,Y+.37,z,.065,.66,'wood');cyl(dining,palette.iron,tableX,Y+.04,z,.16,.07,'metal');}
 shadow(dining,tableX,tableZ,1.10,1.34);obs(tableX,tableZ,.84,1.08,'Dining table');
 for(const z of [2.52,3.28]){
  chair(dining,5.15,z,Math.PI/2);seatSpace(5.15,z,.45,.45,-1,'Dining chair');
  for(const x of [tableX-.23,tableX+.23])cyl(dining,palette.white,x,Y+.808,z,.105,.025,'ceramic');
  mug(dining,tableX+.21,Y+.80,z+.14);
 }
 cyl(dining,palette.brass,tableX,Y+.85,tableZ,.048,.095,'metal');sphere(dining,0xffc97f,tableX,Y+.925,tableZ,.028,'light');
 hangingLamp(dining,tableX,E-.22,tableZ,.44);
 sign(inside,'COUNTRY PUB','GOOD FOOD · GOOD COMPANY',6.26,1.82,4.43-.13,1.54,.56,Math.PI);
 // Värdshusets röda textilier och lokala konst. Målarnas och gardinernas
 // ytor ligger utanpå väggarna, inte i fönstrens öppningar.
 for(const x of [4.67,6.70]){box(dining,palette.brass,x,2.36,F+.12,.51,.025,.025,'metal');for(let j=0;j<5;j++)box(dining,palette.burgundy,x+(j-2)*.066,1.74,F+.13,.071,1.20,.045,'fabric','Curtain fold',true,true);}
 const painting=group(inside,'Framed hill landscape',4.40,1.75,BACK-.115);
 box(painting,palette.oakDark,0,0,0,.61,.43,.045,'wood');
 box(painting,0xc0c6b0,0,0,-.028,.54,.36,.025);
 if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=256;c.height=172;const ctx=c.getContext('2d');ctx.fillStyle='#b9c9bd';ctx.fillRect(0,0,256,172);for(let n=0;n<3;n++){ctx.beginPath();ctx.moveTo(0,104-n*13);ctx.bezierCurveTo(58,38+n*24,104,144-n*18,256,65+n*25);ctx.lineTo(256,172);ctx.lineTo(0,172);ctx.closePath();ctx.fillStyle=['#a2ad80','#748865','#52704e'][n];ctx.fill();}ctx.fillStyle='#d2c2a0';ctx.fillRect(159,108,32,19);ctx.beginPath();ctx.moveTo(154,108);ctx.lineTo(175,96);ctx.lineTo(196,108);ctx.fillStyle='#855e42';ctx.fill();const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;const pic=mesh(painting,new THREE.PlaneGeometry(.53,.35),new THREE.MeshStandardMaterial({map:t,roughness:.92}),0,0,-.045);pic.rotation.y=Math.PI;}
 for(let j=0;j<5;j++)box(inside,palette.oakDark,5.43+j*.34,.50,4.43-.105,.31,.74,.05,'wood','Dining partition panel');box(inside,palette.oak,6.27,.91,4.43-.125,1.77,.085,.08,'wood');
 const drawers=group(inside,'Oak sideboard',0,Y,0);villaDresser(drawers,furniture,3.73,5.48,.96,.45,0,Math.PI);obs(3.73,5.48,.96,.45,'Sideboard');
 // Toalett med verkligt ihåligt porslin, spegel, kakel, handfat och fungerande dörr.
 const WC=5.28,WCZ=4.43;
 wall('z',WC,WCZ,BACK,[wc],true);wall('x',WCZ,WC,RIGHT,[],true);door('z',WC,wc,'Restroom',1);
 box(inside,0xd6d2c4,(WC+RIGHT)/2,.106,(WCZ+BACK)/2,RIGHT-WC-.18,.025,BACK-WCZ-.16,'tile','Restroom tile floor',false);
 for(let i=0;i<7;i++)for(let j=0;j<6;j++){const x=WC+.13+i*.25,y=Y+.16+j*.245;if(x<RIGHT-.08)box(inside,(i+j)%5===0?0xc1cabf:0xe1dbcb,x,y,BACK-.094,.238,.238,.025,'tile','Restroom wall tile',false);}
 for(let i=0;i<6;i++)for(let j=0;j<6;j++){const z=WCZ+.13+i*.245,y=Y+.16+j*.245;if(z<BACK-.08)box(inside,(i+j)%5===0?0xc1cabf:0xe1dbcb,RIGHT-.094,y,z,.025,.235,.235,'tile','Restroom wall tile',false);}
 const tx=6.75,tz=5.575;
 function oval(profile,x,y,z,rx,rz,name){const m=mesh(inside,basinGeometry(profile),white,x,y,z,name);m.scale.set(rx,1,rz);return m;}
 oval([[0,0],[.8,0],[.92,.025],[.62,.16],[.90,.24],[0,.24]],tx,Y+.02,tz,.13,.15,'WC pedestal');
 box(inside,white,tx,Y+.49,BACK-.18,.35,.65,.16,'ceramic','WC cistern');
 oval([[0,0],[.52,0],[.80,.05],[1,.155],[.98,.20],[.85,.204],[.74,.17],[.57,.087],[.25,.04],[0,.04]],tx,Y+.26,tz,.194,.232,'Open toilet bowl');
 oval([[.92,0],[1,.014],[.98,.036],[.78,.036],[.74,.018],[.92,0]],tx,Y+.463,tz,.197,.235,'Oval seat');
 const water=mesh(inside,new THREE.CircleGeometry(.098,24),mat(0xb7c9c4,'ceramic'),tx,Y+.317,tz);water.rotation.x=-Math.PI/2;water.scale.y=1.13;cyl(inside,chrome,tx,Y+.825,BACK-.18,.025,.013,'metal');
 tube(inside,palette.iron,[[RIGHT-.12,.72,5.11],[RIGHT-.23,.72,5.11],[RIGHT-.23,.72,5.29]],.013);cyl(inside,palette.white,RIGHT-.23,.72,5.21,.06,.12,'fabric').rotation.x=Math.PI/2;obs(tx,tz,.39,.49,'WC');
 const vx=5.77,vz=5.66;
 box(inside,palette.oakLight,vx,.40,vz,.49,.59,.35,'wood','Wash basin vanity');
 box(inside,palette.oak,vx,.72,vz,.54,.06,.39,'wood');
 oval([[0,0],[.55,.006],[.85,.043],[1,.11],[.94,.137],[.83,.13],[.67,.073],[.36,.028],[0,.025]],vx,.75,vz,.241,.190,'Hollow wash basin');
 cyl(inside,chrome,vx,.778,vz,.021,.008,'metal');cyl(inside,palette.green,vx+.20,.815,vz+.12,.036,.13,'ceramic');cyl(inside,chrome,vx+.20,.89,vz+.12,.018,.035,'metal');
 tube(inside,chrome,[[vx,.84,vz+.11],[vx,.95,vz+.11],[vx,.98,vz+.035],[vx,.95,vz-.025]],.016);
 box(inside,palette.oak,vx,1.46,BACK-.085,.47,.59,.05,'wood','Mirror frame');box(inside,0x8aa7a7,vx,1.46,BACK-.12,.415,.53,.025,'ceramic','Mirror glass');obs(vx,vz,.55,.39,'WC vanity');
 tube(inside,palette.brass,[[5.47,1.10,WCZ+.13],[5.47,1.06,WCZ+.18],[5.82,1.06,WCZ+.18],[5.82,1.10,WCZ+.13]],.013);box(inside,0xd4c4a0,5.645,.92,WCZ+.19,.28,.31,.044,'fabric','Hand towel',true,true);
 sign(inside,'WC','',WC-.095,2.30,(wc.a+wc.b)/2,.37,.22,-Math.PI/2);
 hangingLamp(inside,6.42,E-.23,5.30,.16);
 hangingLamp(inside,1.89,E-.23,2.70,.30);hangingLamp(inside,1.89,E-.23,4.52,.30);hangingLamp(inside,3.8,E-.23,2.62,.20);
 return model;
}
