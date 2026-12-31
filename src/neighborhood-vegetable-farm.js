import * as THREE from 'three';
import {footprint,overlaps} from './neighborhood-layout.js';
import {hotelTexture} from './neighborhood-hotel-finish.js';
import {appendTerrainRect} from './neighborhood-terrain-mesh.js';

const U=new THREE.Vector3(0,1,0);
const palette={
 frame:0x768a71, beam:0xcad3bd, dark:0x485b4d, rim:0x97aaa1,
 wood:0x99724a, woodLight:0xbb976a, end:0x705238,
 soil:0x68472f, gravel:0xbda993, mortar:0xc9baa4,
 stone:0xbcb2a0, steel:0x657275, pot:0xb96e4b,
};
const TAU=Math.PI*2;
const rand=(i)=>{const a=Math.sin(i*12.9898+7.13)*43758.5453;return a-Math.floor(a);};
const color=c=>new THREE.Color(c).convertSRGBToLinear();
const makeMaterial=(c,opts={})=>new THREE.MeshStandardMaterial({color:color(c),roughness:.88,...opts});
// Liten bladgeometri: böjd mittnerv och spets. Alla plantor delas i instansgrupper.
function leafGeometry(){
 const p=[],uv=[],idx=[];
 for(let i=0;i<=6;i++){
  const t=i/6,r=Math.pow(Math.sin(Math.PI*t),.8)*.5;
  for(let j=-1;j<=1;j++){
   p.push(j*r,t*t*.37+(.10*Math.sin(t*Math.PI)*(1-Math.abs(j))),t);
   uv.push((j+1)/2,t);
  }
  if(i)for(let k=0;k<2;k++){const a=(i-1)*3+k,b=i*3+k;idx.push(a,b,a+1,b,b+1,a+1);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
function makeBatcher(group){
 const geos={box:new THREE.BoxGeometry(1,1,1),cylinder:new THREE.CylinderGeometry(.5,.5,1,10),plant:new THREE.SphereGeometry(.5,9,7),fruit:new THREE.SphereGeometry(.5,10,8),leaf:leafGeometry(),cone:new THREE.ConeGeometry(.5,1,8),pot:new THREE.CylinderGeometry(.52,.38,1,10),ring:new THREE.TorusGeometry(.5,.05,6,12),torus:new THREE.TorusGeometry(.5,.07,6,18)};
 const materials={
  wood:makeMaterial(0xffffff,{map:hotelTexture('wood')}),
  stone:makeMaterial(0xffffff,{map:hotelTexture('stone')}),
  metal:makeMaterial(0xffffff,{metalness:.28,roughness:.55}),
  leaf:makeMaterial(0xffffff,{side:THREE.DoubleSide,roughness:1}),
  solid:makeMaterial(0xffffff),
 };
 const groups=new Map(),tmp=new THREE.Object3D();
 function item(shape,material,c,x,y,z,w,h,d,r=null){
  const key=shape+'|'+material;
  if(!groups.has(key))groups.set(key,{shape,material,instances:[]});
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);
  if(r?.isQuaternion)tmp.quaternion.copy(r);else tmp.rotation.set(...(r||[0,0,0]));
  tmp.updateMatrix();groups.get(key).instances.push([tmp.matrix.clone(),color(c)]);
 }
 const box=(c,x,y,z,w,h,d,mat='solid',r=null)=>item('box',mat,c,x,y,z,w,h,d,r);
 function beam(c,a,b,width,depth=width,mat='metal'){
  const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),dir=bv.clone().sub(av);
  const mid=av.add(bv).multiplyScalar(.5);
  item('box',mat,c,mid.x,mid.y,mid.z,width,dir.length(),depth,new THREE.Quaternion().setFromUnitVectors(U,dir.normalize()));
 }
 function done(){
  for(const [key,{shape,material,instances}] of groups){
   const mesh=new THREE.InstancedMesh(geos[shape],materials[material],instances.length);
   for(let i=0;i<instances.length;i++){mesh.setMatrixAt(i,instances[i][0]);mesh.setColorAt(i,instances[i][1]);}
   mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
   mesh.name='Vegetable farm / '+key;mesh.castShadow=shape!=='leaf'||instances.length<400;mesh.receiveShadow=true;group.add(mesh);
  }
 }
 return {item,box,beam,done};
}
const cropPalettes=[
 [0x476c3b,0x699653,0x88af69], // kål
 [0x739449,0x9eb95c,0xbed178], // sallad
 [0x396641,0x598d49,0x78a45a], // morot
 [0x526c48,0x6d8d58,0x964451], // rödbeta
 [0x566e33,0x729344,0x96a654], // squash
];
function addCrop(batch,kind,x,y,z,i,scale=1){
 const {item,beam}=batch,c=cropPalettes[kind],a=rand(i)*TAU,s=(.86+.25*rand(i+16))*scale;
 const leaf=(j,w,h,d,pitch=0,radius=.0)=>{
  const ang=a+j*2.399963;
  item('leaf','leaf',c[j%3],x+Math.sin(ang)*radius*s,y+.025*s,z+Math.cos(ang)*radius*s,w*s,h*s,d*s,[-pitch,ang,0]);
 };
 if(kind===0||kind===1){
  item('plant','solid',kind===0?0x678e52:0x8eaa61,x,y+.095*s,z,.19*s,.21*s,.19*s);
  for(let j=0;j<8;j++)leaf(j,kind===0?.37:.28,.27,.31,j%2?.28:.12,.02);
  for(let j=0;j<6;j++)leaf(j+8,.25,.32,.20,.52);
 }else if(kind===2||kind===3){
  if(kind===2)item('cone','solid',0xdda04e,x,y+.06*s,z,.10*s,.17*s,.10*s,[Math.PI,0,0]);
  else item('plant','solid',0x8c4c48,x,y+.025*s,z,.12*s,.10*s,.12*s);
  for(let j=0;j<6;j++){
   const ang=a+j*TAU/6;
   const tip=[x+Math.cos(ang)*.11*s,y+(.28+rand(i+j)*.10)*s,z+Math.sin(ang)*.11*s];
   beam(kind===3?0x884953:c[j%3],[x,y+.035*s,z],tip,.014*s,.014*s,'solid');
   item('leaf','leaf',c[j%3],tip[0],tip[1]-.12*s,tip[2],.095*s,.30*s,.18*s,[-.5,ang,.1]);
  }
 }else{
  for(let j=0;j<6;j++)leaf(j,.38,.35,.37,.14,.025);
  const angle=a+.5,xx=x+Math.sin(angle)*.19*s,zz=z+Math.cos(angle)*.19*s;
  item('fruit','solid',0xd78b3c,xx,y+.105*s,zz,.29*s,.22*s,.27*s);
  // Pumpans rundade klyftor, stjälk och färgskiftningar.
  for(let j=0;j<6;j++){
   const r=j*TAU/6;
   item('fruit','solid',j%2?0xc27b37:0xe29b49,xx+.055*Math.cos(r)*s,y+.09*s,zz+.055*Math.sin(r)*s,.20*s,.19*s,.20*s,[0,r,0]);
  }
  beam(0x6f7445,[xx,y+.18*s,zz],[xx+.022*s,y+.25*s,zz],.022*s,.022*s,'solid');
 }
}
function glassMesh(parent,name,quads,opacity=.19){
 const verts=[],uv=[];
 for(const a of quads){for(const i of [0,1,2,0,2,3]){verts.push(...a[i]);uv.push(i===1||i===2?1:0,i<2?0:1);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 const m=new THREE.Mesh(g,makeMaterial(0xa6c8c0,{roughness:.16,metalness:.08,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide}));
 m.name=name;m.castShadow=false;m.receiveShadow=false;parent.add(m);return m;
}
function signTexture(){
 if(typeof document==='undefined')return null;
 const c=document.createElement('canvas');c.width=512;c.height=192;
 const ctx=c.getContext('2d');ctx.fillStyle='#eee6d0';ctx.fillRect(0,0,512,192);
 ctx.strokeStyle='#526f53';ctx.lineWidth=7;ctx.strokeRect(12,12,488,168);
 ctx.fillStyle='#456244';ctx.font='bold 50px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('VEGETABLE FARM',256,77);
 ctx.font='25px sans-serif';ctx.fillText('FRESH  •  LOCAL  •  GROWN',256,133);
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;
}
// Arbetsbänkarna bildar tre sektioner per sida. Tvärgång vid skjutdörren,
// cirka 0,85 m längs väggarna och sammanhängande mittgång.
export const GREENHOUSE_WORK_LAYOUT={
 benchWidth:1.28,benchDepth:2.20,benchX:1.87,benchZ:[-4.50,-1.45,3.10],
 pottingWidth:2.70,pottingDepth:.87,pottingEndOffset:.80,
 cratesX:[-1.65,1.65],cratesEndOffset:.43,crateWidth:.66,crateDepth:.49
};
function makeGreenhouse(group,b,terrain,drive){
 const origin=terrain.padLevel[b.id],shell=new THREE.Group();shell.name='Glazed working greenhouse';shell.position.set(b.x,origin,b.z);group.add(shell);
 const batch=makeBatcher(shell),{box,beam,item}=batch;
 const W=b.w/2-.10,D=b.d/2-.08,E=2.40,R=3.74,work=GREENHOUSE_WORK_LAYOUT;
 const aX=drive?.axis==='x'?(drive.sign>0?W:-W):0,aZ=drive?.axis==='z'?(drive.sign>0?D:-D):0;
 const sideDoor=aX!==0,doorDir=sideDoor?Math.sign(aX):Math.sign(aZ)||-1;
 const roofY=x=>R-(R-E)*Math.abs(x)/W;
 // Sockel med separata betongfundament, stengolv, karmar i lackerat trä/metall.
 box(palette.mortar,0,.065,0,b.w-.05,.13,b.d-.05,'stone');
 for(const s of [-1,1]){
  box(palette.stone,s*(W-.11),.19,0,.21,.36,D*2,'stone');
  box(palette.stone,0,.19,s*(D-.11),W*2-.25,.36,.21,'stone');
  for(const h of [.37,E-.07])box(palette.frame,s*W,h,0,.13,.14,D*2,'metal');
  for(const h of [.37,E-.07])box(palette.frame,0,h,s*D,W*2,.14,.13,'metal');
 }
 // Glasväggar i 8 fack längs långsidorna, varje stolpe på en riktig grund.
 const spans=8,step=2*D/spans,roofQuads=[],wallQuads=[];
 for(let j=0;j<=spans;j++){
  const z=-D+j*step;
  for(const s of [-1,1]){
   beam(palette.frame,[s*W,.23,z],[s*W,E,z],.085,.10);
   beam(palette.beam,[s*W,E,z],[0,R,z],.10,.10);
   box(palette.dark,s*W,.31,z,.20,.17,.22,'metal');
  }
  if(j===0||j===spans||j%2===0)beam(palette.rim,[-W+.03,E-.07,z],[W-.03,E-.07,z],.075,.075);
  if(j===spans)continue;
  for(const s of [-1,1]){
   const z0=z+.055,z1=z+step-.055,xx=s*W;
   const isDoor=sideDoor&&s===doorDir&&(j===spans/2-1||j===spans/2);
   if(!isDoor){
    wallQuads.push([[xx,.44,z0],[xx,.44,z1],[xx,E-.12,z1],[xx,E-.12,z0]]);
    box(palette.rim,xx,1.31,z+step/2,.055,.055,step-.07,'metal');
   }else{
    // Bred skjutdörr; lägre spröjs och dubbla handtag synliga från infarten.
    box(palette.frame,xx,.44,z+step/2,.11,.14,step-.06,'metal');
    box(palette.frame,xx,2.13,z+step/2,.11,.12,step-.06,'metal');
    box(palette.frame,xx,1.27,z+step/2,.10,.08,step-.06,'metal');
    wallQuads.push([[xx,.55,z0],[xx,.55,z1],[xx,2.07,z1],[xx,2.07,z0]]);
    const zz=(j===spans/2-1?z1-.13:z0+.13);
    beam(palette.dark,[xx+s*.07,.95,zz],[xx+s*.07,1.24,zz],.035,.035);
   }
   for(let k=0;k<2;k++){
    const x0=s*(W*(k/2)+.045),x1=s*(W*((k+1)/2)-.045);
    // Övre mittfacket har ett par öppningsbara takluckor som fast visuell detalj.
    if(k===0&&(j===2||j===5)&&s<0){
     const y0=roofY(x0),y1=roofY(x1)+.14;
     roofQuads.push([[x0,y0,z0],[x1,y1,z0],[x1,y1,z1],[x0,y0,z1]]);
     beam(palette.beam,[x0,y0,z0],[x1,y1,z0],.06,.06);
     beam(palette.beam,[x0,y0,z1],[x1,y1,z1],.06,.06);
     box(palette.rim,x1,y1,z+step/2,.065,.065,step-.05,'metal');
    }else roofQuads.push([[x0,roofY(x0),z0],[x1,roofY(x1),z0],[x1,roofY(x1),z1],[x0,roofY(x0),z1]]);
   }
  }
 }
 for(const s of [-1,1]){
  for(const x of [-W,-W/2,0,W/2,W]){
   beam(palette.frame,[x,.25,s*D],[x,roofY(x),s*D],.09,.09);
   if(x===0)box(palette.dark,x,1.30,s*D,.06,.06,.10,'metal');
   if(x<W){
    const l=x+.055,r=x+W/2-.055;
    wallQuads.push([[l,.44,s*D],[r,.44,s*D],[r,roofY(r)-.08,s*D],[l,roofY(l)-.08,s*D]]);
   }
  }
  box(palette.rim,0,1.30,s*D,W*2,.055,.055,'metal');
  // Tvärbalk i gaveln och ventiler i den övre triangeln.
  beam(palette.frame,[-W,E,s*D],[W,E,s*D],.10,.085);
  box(palette.frame,0,E+.27,s*D,1.04,.60,.075,'metal');
  for(let j=0;j<5;j++)box(palette.dark,0,E+.06+j*.104,s*D+(s*.06),.83,.045,.045,'metal');
  if(!sideDoor&&s===doorDir){
   // Gavelentré när befintlig uppfart ansluter från gaveln.
   for(const x of [-.89,0,.89])beam(palette.frame,[x,.38,s*D+s*.05],[x,2.12,s*D+s*.05],.10,.10);
   box(palette.frame,0,2.12,s*D+s*.05,1.88,.11,.11,'metal');
   box(palette.frame,0,.45,s*D+s*.06,1.88,.10,.11,'metal');
   for(const x of [-.13,.13])beam(palette.dark,[x,.96,s*D+s*.10],[x,1.25,s*D+s*.10],.036,.036);
  }
 }
 for(const s of [-1,1]){
  box(palette.beam,s*W/2,roofY(s*W/2),0,.070,.080,D*2,'metal');
  // Hängrännor med stuprör, kontaktytan följer fasaden.
  box(palette.rim,s*(W+.025),E-.10,0,.13,.13,D*2,'metal');
  for(const z of [-D+.13,D-.13]){
   item('cylinder','metal',palette.rim,s*(W+.01),1.24,z,.095,2.17,.095);
   beam(palette.rim,[s*(W+.01),.16,z],[s*(W-.14),.12,z],.08,.08,'metal');
  }
  // Stabiliserande diagonaler på båda långsidorna.
  beam(palette.frame,[s*W,.44,-D+.07],[s*W,E-.12,-D+step-.07],.045,.045);
  beam(palette.frame,[s*W,.44,D-.07],[s*W,E-.12,D-step+.07],.045,.045);
 }
 box(palette.beam,0,R,0,.115,.11,D*2,'metal');
 glassMesh(shell,'Side and gable panes',wallQuads,.15);glassMesh(shell,'Glazed roof and open vents',roofQuads,.23);

 // Separata gångar och planteringsbänkar under genomskinligt glas.
 for(let z=-D+.36;z<D-.18;z+=.52){
  box(0xc9bfab,0,.142,z,2.38,.045,.48,'stone');
 }
 // Tvärgång mellan båda bänkraderna ligger fri direkt innanför sidoentrén.
 for(let x=-W+.36;x<W-.18;x+=.52)box(0xc9bfab,x,.143,.65,.48,.045,1.70,'stone');
 for(const s of [-1,1])for(let n=0;n<3;n++){
  const x=s*work.benchX,z=work.benchZ[n],w=work.benchWidth,d=work.benchDepth;
  box(palette.wood,x,.68,z,w,.16,d,'wood');
  box(palette.soil,x,.80,z,w-.19,.18,d-.19);
  for(const xx of [x-w/2+.065,x+w/2-.065])for(const zz of [z-d/2+.10,z+d/2-.10]){
   box(palette.end,xx,.36,zz,.11,.66,.11,'wood');
  }
  for(const side of [-1,1]){
   const xx=x+side*(w/2-.09);
   beam(palette.end,[xx,.18,z-d/2+.12],[xx,.63,z-d/2+.58],.065,.065,'wood');
   beam(palette.end,[xx,.18,z+d/2-.12],[xx,.63,z+d/2-.58],.065,.065,'wood');
  }
  for(const xx of [x-w/2+.045,x+w/2-.045])box(palette.woodLight,xx,.90,z,.085,.24,d,'wood');
  for(const zz of [z-d/2+.045,z+d/2-.045])box(palette.woodLight,x,.90,zz,w,.24,.085,'wood');
  if(n!==2||s===-1){
   for(let i=0;i<2;i++)for(let j=0;j<5;j++){
    const px=x-.40+i*.79,pz=z-.94+j*.47;
    addCrop(batch,(n+(s<0?0:1))%5,px,.90,pz,100+n*24+i*8+j+(s<0?0:88),.83);
   }
  }else{
   // Höga tomatplantor knutna mot spaljén.
   for(let j=0;j<4;j++){
    const zz=z-.94+j*.59;
    beam(palette.woodLight,[x,.89,zz],[x,2.08,zz],.037,.037,'wood');
    beam(0x51723e,[x-.09,.9,zz],[x+.08,1.94,zz],.027,.027,'solid');
    for(let k=0;k<4;k++){
     const y=1.04+k*.22;
     const ang=(j+k)*2.399963,dx=Math.sin(ang)*.19,dz=Math.cos(ang)*.19;
     beam(0x557644,[x,y,zz],[x+dx,y+.035,zz+dz],.015,.015,'solid');
     item('leaf','leaf',0x527c3b,x+dx*.7,y,zz+dz*.7,.20,.33,.31,[-.40,ang,.10]);
     item('leaf','leaf',0x72974a,x+dx*.65,y+.09,zz+dz*.65,.17,.31,.26,[-.40,ang+1.6,.18]);
     beam(0x52783c,[x,y+.16,zz],[x+.15,y+.08,zz+.06],.014,.014,'solid');
     item('fruit','solid',k%3?0xb94f38:0xcf7a41,x+.15,y+.03,zz+.06,.115,.115,.115);
     item('leaf','leaf',0x53713c,x+.15,y+.084,zz+.06,.085,.075,.09,[0,ang,0]);
    }
   }
   beam(palette.woodLight,[x,2.04,z-d/2],[x,2.04,z+d/2],.045,.045,'wood');
  }
 }
 // Potting bench, trädgårdsredskap, krukor och skördekorgar.
 const tz=D-work.pottingEndOffset;
 box(palette.woodLight,0,.91,tz,work.pottingWidth,.12,work.pottingDepth,'wood');
 for(const x of [-1.22,1.22])for(const z of [tz-.33,tz+.33])box(palette.end,x,.45,z,.12,.90,.12,'wood');
 box(palette.wood,0,.27,tz,2.55,.09,.75,'wood');
 for(let i=0;i<5;i++){
  const x=-1.05+i*.46;
  item('pot','solid',palette.pot,x,1.16,tz,.31,.36,.31);
  item('cylinder','solid',palette.soil,x,1.32,tz,.25,.035,.25);
  item('ring','solid',0xcd8b64,x,1.33,tz,.32,.32,.32,[Math.PI/2,0,0]);
  if(i%2===0)addCrop(batch,i%3,x,1.34,tz,600+i,.65);
 }
 const crate=(x,z)=>{
  box(palette.end,x,.19,z,.66,.10,.49,'wood');
  for(const s of [-1,1]){
   for(let j=0;j<3;j++){
    box(palette.woodLight,x+s*.30,.23+j*.096,z,.052,.075,.49,'wood');
    box(palette.woodLight,x,.23+j*.096,z+s*.22,.66,.075,.05,'wood');
   }
  }
  for(let j=0;j<6;j++)item('fruit','solid',j%2?0xb75c3f:0x879653,x-.20+j%3*.19,.39,z+(j>2?.10:-.10),.17,.14,.16);
 };
 for(const x of work.cratesX)crate(x,-D+work.cratesEndOffset);
 item('cylinder','metal',0x617c6e,2.7,.38,D-.50,.40,.65,.40);
 item('cylinder','metal',palette.rim,2.7,.69,D-.50,.43,.075,.43);
 beam(palette.steel,[2.7,.47,D-.47],[2.28,.65,D-.47],.090,.090,'metal');
 item('torus','metal',palette.steel,2.70,.57,D-.50,.50,.42,.42,[0,0,0]);
 for(let i=0;i<3;i++){
  const x=-W+.36+i*.34;
  beam(palette.woodLight,[x,.16,-D+.3],[x+.09,1.30,-D+.21],.045,.045,'wood');
  box(palette.steel,x,.23,-D+.3,.23,.19,.05,'metal',[.15,0,0]);
 }
 batch.done();

 // Namnskylt på växthusets synliga entrésida.
 const texture=signTexture();
 const plaque=new THREE.Mesh(new THREE.PlaneGeometry(1.95,.73),texture?new THREE.MeshBasicMaterial({map:texture}):makeMaterial(0xece3cd));
 plaque.name='Vegetable farm name plaque';
 if(sideDoor){plaque.position.set(aX+doorDir*.085,1.9,-1.92);plaque.rotation.y=doorDir*Math.PI/2;}
 else {plaque.position.set(1.95,1.85,aZ+doorDir*.085);plaque.rotation.y=doorDir<0?Math.PI:0;}
 shell.add(plaque);return shell;
}
let soilMap;
function soilTexture(){
 if(soilMap)return soilMap;
 const n=128,a=new Uint8Array(n*n*4);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i,large=Math.sin(i*.27)*Math.cos(j*.21),grain=rand(k*1.39);
  const v=Math.max(70,Math.min(255,214+large*18+(grain-.5)*53+(rand(k*7.7)>.91?-61:0)));
  a[k*4]=a[k*4+1]=a[k*4+2]=v;a[k*4+3]=255;
 }
 const t=new THREE.DataTexture(a,n,n,THREE.RGBAFormat);
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
 soilMap=t;return t;
}
function texturedField(terrain,f){
 const p=[];appendTerrainRect(p,terrain,footprint(f),.091);
 const uv=[];for(let i=0;i<p.length;i+=3)uv.push(p[i]*.72,p[i+2]*.72);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 const m=new THREE.Mesh(g,makeMaterial(0x876b4f,{map:soilTexture()}));m.name='Rich worked soil';m.receiveShadow=true;return m;
}
function ridgeGeometry(terrain,row){
 const x0=row.x-row.w/2,x1=row.x+row.w/2,z0=row.z-row.d/2,z1=row.z+row.d/2;
 const p=[],uv=[],idx=[],C=6,N=Math.ceil(row.d/.36);
 for(let j=0;j<=N;j++)for(let k=0;k<=C;k++){
  const x=x0+(x1-x0)*k/C,z=z0+(z1-z0)*j/N;
  p.push(x,terrain.sample(x,z)+.065+.12*Math.sin(Math.PI*k/C),z);
  uv.push(x*.75,z*.75);
  if(j&&k){const a=(j-1)*(C+1)+k-1,b=j*(C+1)+k-1;idx.push(a,b,a+1,b,b+1,a+1);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
export function vegetableCropRows(life){
 const beds=life.surfaces.filter(x=>x.type==='vegetable-field');
 return life.objects.filter(o=>o.type==='crop'&&beds.some(b=>overlaps(footprint(o),footprint(b))));
}
// Endast visuell miljö. Fotavtryck, odlingsfält, infart och kollisioner kommer fortfarande från layouten.
export function buildVegetableFarm(parent,plan,life,terrain){
 const b=plan.buildings.find(o=>o.id==='vegetable-greenhouse'),lot=plan.lots.find(o=>o.id==='vegetable-farm');
 if(!b||!lot)return null;
 const root=new THREE.Group();root.name='Vegetable farm detailed environment';parent.add(root);
 const shell=makeGreenhouse(root,b,terrain,life.surfaces.find(s=>s.type==='driveway'&&s.buildingId===b.id));
 const batch=makeBatcher(root),{box,beam,item}=batch;
 const rows=vegetableCropRows(life),soilMaterials=[0x65462f,0x6a4832,0x735137].map(c=>makeMaterial(c,{map:soilTexture()}));
 for(const field of life.surfaces.filter(s=>s.type==='vegetable-field'))root.add(texturedField(terrain,field));
 rows.forEach((row,i)=>{
  const soil=new THREE.Mesh(ridgeGeometry(terrain,row),soilMaterials[i%3]);soil.receiveShadow=true;soil.name='Terrain-following vegetable row';root.add(soil);
  const kind=i%5,n=Math.floor(row.d/(kind===4?.65:.44));
  for(let j=0;j<n;j++){
   const z=row.z-row.d/2+.30+j*(row.d-.60)/Math.max(1,n-1),x=row.x+(rand(i*60+j)-.5)*.13;
   addCrop(batch,kind,x,terrain.sample(x,z)+.182,z,i*61+j,.86+rand(j+i*7)*.15);
  }
  const x=row.x,z=row.z-row.d/2+.08,y=terrain.sample(x,z);
  box(palette.wood,x,y+.30,z,.045,.51,.045,'wood');
  box(0xbba77b,x,y+.50,z,.25,.15,.043,'wood');
 });
 // Rustika stolpar och räcken ersätter den ursprungliga massiva volymen.
 // Höjden och placeringen bevaras; varje sektion följer markhöjden.
 const fences=life.boundaries.filter(o=>o.lotId===lot.id);
 for(const fence of fences){
  const along=fence.w>fence.d,L=along?fence.w:fence.d,n=Math.max(1,Math.ceil(L/1.82));
  const point=(k,h)=>{
   const d=-L/2+.075+(L-.15)*k/n,x=fence.x+(along?d:0),z=fence.z+(along?0:d);
   return [x,terrain.sample(x,z)+h,z];
  };
  for(let i=0;i<=n;i++){
   const [x,y,z]=point(i,0);
   box(palette.wood,x,y+.42,z,.14,.87,.14,'wood');
   box(palette.woodLight,x,y+.88,z,.18,.07,.18,'wood');
   if(i===n)continue;
   for(const h of [.29,.63])beam(palette.wood,point(i,h),point(i+1,h),.092,.13,'wood');
   const a=point(i,.12),b=point(i+1,.12);
   beam(0x8b8b73,a,b,.018,.018,'metal');
  }
 }
 batch.done();
 root.userData={rows:rows.length,fenceSections:fences.length};return root;
}
