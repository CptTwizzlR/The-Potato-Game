import * as THREE from 'three';
import {PREMISES,ANNEX,FARM_SITE} from '../src/config.js';
import {yardLayout,yardBoundary} from '../src/yard-layout.js';
import {neighborhoodLayout} from '../src/neighborhood-layout.js';
import {buildNeighborhoodBlockout} from '../src/neighborhood-world.js';
import {createNeighborhoodTerrain} from '../src/neighborhood-terrain.js';
import {makeTerrainMesh} from '../src/neighborhood-terrain-mesh.js';
const starter=PREMISES.starter, start=yardLayout(starter), max=yardLayout(PREMISES.starter_extended,{field:true,land:true,annex:true,annexWidth:ANNEX.w,landWidth:FARM_SITE.width}),plan=neighborhoodLayout(max);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.85;document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0xc3dce6);scene.fog=new THREE.Fog(0xc3dce6,300,450);
const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,300);
scene.add(new THREE.HemisphereLight(0xfff9eb,0x758176,.72));
const sun=new THREE.DirectionalLight(0xfff2d9,1.1);sun.position.set(-38,65,-32);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-65,right:65,top:65,bottom:-65,near:1,far:170});sun.target.position.set(6,0,20);scene.add(sun,sun.target);
const material=(color)=>new THREE.MeshStandardMaterial({color,roughness:1});
const box=(x,y,z,w,h,d,color,shadow=true,parent=scene)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(color));m.position.set(x,y,z);m.castShadow=shadow;m.receiveShadow=true;parent.add(m);return m;};
const terrain=createNeighborhoodTerrain(max,plan);
scene.add(makeTerrainMesh(terrain,material(0x73954e)));
buildNeighborhoodBlockout(scene,max,terrain);
const yard=new THREE.Group(), future=new THREE.Group();scene.add(yard,future);
function rect(r,color,y=.012,parent=yard){box((r.x0+r.x1)/2,y,(r.z0+r.z1)/2,r.x1-r.x0,.02,r.z1-r.z0,color,false,parent)}
rect(start.base,0xc0c49b);rect({x0:start.pathX-start.pathWidth/2,x1:start.pathX+start.pathWidth/2,z0:start.hd,z1:plan.gateRoad},0xc5b6a2,.028);
for(const r of max.rects)rect(r,0xc3d3a6,.008,future);
function segments(y,parent,color,height=.65){for(const [x,z,X,Z] of yardBoundary(y)){const d=Math.hypot(X-x,Z-z);let m=box((x+X)/2,height,(z+Z)/2,d,.09,.08,color,false,parent);m.rotation.y=-Math.atan2(Z-z,X-x)}}
segments(start,yard,0x795b3e);segments(max,future,0x49794b,.05);
const factory=box(starter.x0+starter.w/2,starter.wallH/2,0,starter.w,starter.wallH,starter.d,0xa98d68);const roof=box(factory.position.x,starter.wallH+.12,0,starter.w+.3,.24,starter.d+.32,0x657554);
const roofH=starter.roofH-starter.wallH, gable=new THREE.Shape();gable.moveTo(-starter.d/2,0);gable.lineTo(0,roofH);gable.lineTo(starter.d/2,0);gable.closePath();const rg=new THREE.ExtrudeGeometry(gable,{depth:starter.w,bevelEnabled:false});rg.translate(0,0,-starter.w/2);const rm=new THREE.Mesh(rg,material(0x677b54));rm.rotation.y=Math.PI/2;rm.position.set(factory.position.x,starter.wallH,0);rm.castShadow=true;scene.add(rm);
const extended=new THREE.Group();scene.add(extended);box(starter.x0+starter.w+4,starter.wallH/2,0,8,starter.wallH,starter.d,0xa4b98e,true,extended);box(starter.x0+starter.w+4,starter.wallH+.1,0,8,.2,starter.d,0x748f65,true,extended);
rect(max.field,0xa38a65,.04,future);
for(let i=0;i<8;i++){const x=max.field.x0+1+i*2;box(x,.09,(max.field.z0+max.field.z1)/2,.28,.13,max.field.z1-max.field.z0-.7,0x776b4d,false,future)}
const player=new THREE.Group();scene.add(player);const personX=start.pathX,personZ=start.base.z1-1.0;const torso=box(personX,1.13,personZ,.42,.67,.26,0x466579,false,player);box(personX,1.68,personZ,.29,.29,.27,0xd4b18f,false,player);for(const dx of [-.12,.12])box(personX+dx,.41,personZ,.19,.8,.2,0x4e5056,false,player);
const labels=document.getElementById('labels'), labelList=[];
function label(text,sub,x,y,z){const el=document.createElement('div');el.className='label';el.innerHTML='<b>'+text+'</b>'+(sub?'<span>'+sub+'</span>':'');labels.appendChild(el);labelList.push({el,p:new THREE.Vector3(x,y,z)});}
label('PLAYER FARM','Largest plot • ground level 0 m',factory.position.x,starter.roofH+.9,0);
for(const b of plan.buildings){if(b.id==='barn')continue;const l=plan.lots.find(l=>l.id===b.lot),y=terrain.padLevel[b.id];label(b.id==='farmhouse'?'Neighbor farm':b.name,Math.round(l.w*l.d)+' m² · '+(y>=0?'+':'')+y.toFixed(1)+' m',b.x,b.h+y+.65,b.z)}
const targetHome=plan.buildings.find(b=>b.id==='cottage-2'),homeY=terrain.padLevel[targetHome.id];
let current='overview';
const cams={overview:[[-38,166,-80],[6,0,43]],gate:[[personX,1.68,personZ],[24,4,30]],third:[[personX-1,3.8,personZ-4.2],[24,4,27]],expanded:[[-38,166,-80],[6,0,43]],landscape:[[-24,22,-25],[25,3,48]],newwest:[[-77,27,42],[-58,0,59]],neweast:[[94,26,10],[66,4,43]],home:[[targetHome.x+10,homeY+6.6,targetHome.z-12],[targetHome.x,homeY+2.7,targetHome.z]]};
for(const [key,id] of [['home3','cottage-3'],['home4','cottage-4'],['home5','cottage-5'],['hotel','hotel']]){
 const b=plan.buildings.find(o=>o.id===id),y=terrain.padLevel[id],hotel=id==='hotel';cams[key]=[[b.x+13+(hotel?3:0),y+9+(hotel?3:0),b.z+16+(hotel?5:0)],[b.x,y+b.h*.39,b.z]];
}
const closeup=which=>which.startsWith('home')||which==='hotel';
function draw(which=current){current=which;future.visible=extended.visible=which==='expanded';player.visible=which!=='gate';const [pos,target]=cams[which];camera.position.set(...pos);camera.fov=which==='overview'||which==='expanded'?43:which==='landscape'?62:closeup(which)?51:70;camera.near=which==='overview'||which==='expanded'?2:which==='landscape'?1:.25;camera.updateProjectionMatrix();camera.lookAt(...target);renderer.render(scene,camera);for(const {el,p} of labelList){const v=p.clone().project(camera);el.hidden=closeup(which)||v.z>1||v.z<-1||Math.abs(v.x)>0.96||Math.abs(v.y)>.96||((which==='gate'||which==='third')&&el.textContent.includes('PLAYER FARM'));if(!el.hidden){el.style.left=((v.x+1)/2*innerWidth)+'px';el.style.top=((1-v.y)/2*innerHeight)+'px'}}document.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.camera===which));document.getElementById('caption').textContent=which==='expanded'?'Expanded land and field · reserved volumes':'Neighborhood preview · not the live game'}
document.querySelectorAll('button').forEach(b=>b.onclick=()=>draw(b.dataset.camera));window.addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();draw()});window.blockoutDraw=draw;draw();
