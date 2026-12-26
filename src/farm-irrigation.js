// Bevattningens fysiska modell och vatteneffekter. Ingen lokal ändring av jord eller skörd.
import * as THREE from 'three';
import {M, box, cyl, mesh, ctex} from './engine.js';
import {FARM} from './config.js';
import {irrigationAge} from './farming-rules.js';

const PIPE_Y=.083, HEAD_Y=.50, HEAD_Z=.10, radius=.042;
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const axis=v(0,1,0);
const JETS=5, DROPS=16, SEGMENTS=9;
function between(parent,a,b,r,material,r2=r,s=16){
  const d=b.clone().sub(a);
  const o=mesh(new THREE.CylinderGeometry(r2,r,d.length(),s),material,0,0,0,parent);
  o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(axis,d.normalize());return o;
}
function ring(parent,x,y,z,axisDir,r,material){
  const o=mesh(new THREE.TorusGeometry(r,.012,8,18),material,x,y,z,parent);
  o.quaternion.setFromUnitVectors(v(0,0,1),axisDir);return o;
}

export function makeIrrigation(plots){
  const g=new THREE.Group();g.name='Field irrigation';g.userData.count=plots.length;g.userData.heads=[];
  const pipe=M(0x263e43,{roughness:.72,metalness:.18}), joint=M(0x78949a,{roughness:.62,metalness:.45});
  const dark=M(0x243b3d,{roughness:.86,metalness:.12}), brass=M(0xb78a48,{roughness:.45,metalness:.52});
  const green=M(0x536e47,{roughness:.65,metalness:.18}), face=M(0xece7c9,{roughness:.65,metalness:0});
  const led=M(0x416945,{roughness:.55,emissive:0x172b16,emissiveIntensity:.3});
  const dropMap=ctex(32,32,(c,w,h)=>{
    c.save();c.translate(w/2,h/2);c.scale(.66,1);
    const grad=c.createRadialGradient(-3,-4,1,0,0,15);
    grad.addColorStop(0,'rgba(255,255,255,1)');grad.addColorStop(.48,'rgba(210,240,255,.92)');
    grad.addColorStop(.78,'rgba(156,214,238,.50)');grad.addColorStop(1,'rgba(140,196,226,0)');
    c.fillStyle=grad;c.fillRect(-18,-18,36,36);c.restore();
  });
  const waterMat=new THREE.PointsMaterial({color:0xd9f4ff,map:dropMap,size:.052,transparent:true,opacity:.92,depthWrite:false,alphaTest:.03});
  const jetMat=new THREE.LineBasicMaterial({color:0x9fe0fa,transparent:true,opacity:.39,depthWrite:false});
  const first=plots[0],last=plots[plots.length-1],left=first.sx-FARM.plot/2-.17;
  const zOf=p=>p.sz-FARM.plot/2-.13;
  const zStart=zOf(first)-.30,zEnd=zOf(last);
  between(g,v(left,PIPE_Y,zStart),v(left,PIPE_Y,zEnd),radius,pipe);
  // Kompakt pump och manometer, anslutna till huvudledningen.
  const pump=new THREE.Group();pump.name='Irrigation pump';pump.position.set(left,0,zStart-.44);g.add(pump);
  box(.51,.07,.63,dark,0,.035,0,pump);
  cyl(.18,.20,.27,green,0,.20,0,pump,16);
  box(.36,.20,.29,green,0,.36,0,pump);box(.30,.055,.23,dark,0,.485,0,pump);
  cyl(.12,.12,.08,joint,0,.50,.02,pump).rotation.x=Math.PI/2;
  cyl(.097,.097,.012,face,0,.50,.066,pump,24).rotation.x=Math.PI/2;
  const needle=box(.012,.068,.008,dark,.018,.524,.078,pump);needle.rotation.z=-.66;
  cyl(.025,.025,.02,led,.135,.42,.154,pump,12).rotation.x=Math.PI/2;
  between(g,v(left,PIPE_Y,zStart-.24),v(left,PIPE_Y,zStart),radius,pipe);
  cyl(.074,.074,.11,joint,left,PIPE_Y,zStart,g,14).rotation.x=Math.PI/2;
  g.userData.led=led;g.userData.needle=needle;

  for(let i=0;i<plots.length;i++){
    const p=plots[i],x=p.sx,z=zOf(p);
    if(i%3===0){
      const end=plots[Math.min(i+2,plots.length-1)].sx+FARM.plot/2+.03;
      between(g,v(left,PIPE_Y,z),v(end,PIPE_Y,z),radius,pipe);
      cyl(.069,.069,.10,joint,left,PIPE_Y,z,g,14).rotation.z=Math.PI/2;
      if(i+3>=plots.length)ring(g,left,PIPE_Y,z,v(0,0,1),.060,brass);
      cyl(.057,.057,.055,joint,end,PIPE_Y,z,g,16).rotation.z=Math.PI/2;
      // Rörklammer mot marken, längs varje rad.
      for(let xx=left+.37;xx<end;xx+=1.35){
        box(.12,.045,.12,dark,xx,.023,z,g);ring(g,xx,PIPE_Y,z,v(1,0,0),.049,joint);
      }
    }
    const base=new THREE.Group();base.name='Sprinkler '+(i+1);base.position.set(x,0,z);g.add(base);
    // T-koppling, kort vertikal stigare, mässingsmutter och vridbart munstycke.
    cyl(.064,.064,.13,joint,0,PIPE_Y,0,base,14).rotation.z=Math.PI/2;
    cyl(.050,.065,.09,brass,0,.14,0,base,8);
    cyl(.032,.035,.28,pipe,0,.31,0,base,14);
    cyl(.065,.065,.085,joint,0,.436,0,base,16);
    const head=new THREE.Group();head.position.y=.48;base.add(head);
    cyl(.080,.070,.080,dark,0,0,0,head,16);
    cyl(.067,.080,.045,brass,0,.055,0,head,14);
    between(head,v(0,0,.025),v(0,.02,HEAD_Z),.036,brass,.030,12);
    between(head,v(0,.02,HEAD_Z),v(0,.025,HEAD_Z+.025),.029,dark,.024,12);

    const pointsGeo=new THREE.BufferGeometry(),pointsPos=new Float32Array(JETS*DROPS*3);
    pointsGeo.setAttribute('position',new THREE.BufferAttribute(pointsPos,3).setUsage(THREE.DynamicDrawUsage));
    const spray=new THREE.Points(pointsGeo,waterMat);spray.name='Water droplets';spray.frustumCulled=false;spray.visible=false;base.add(spray);
    const lineGeo=new THREE.BufferGeometry(),linePos=new Float32Array(JETS*SEGMENTS*2*3);
    lineGeo.setAttribute('position',new THREE.BufferAttribute(linePos,3).setUsage(THREE.DynamicDrawUsage));
    const lines=new THREE.LineSegments(lineGeo,jetMat);lines.name='Water jets';lines.frustumCulled=false;lines.visible=false;base.add(lines);
    g.userData.heads.push({head,spray,lines,pointsPos,linePos});
  }
  return g;
}

export function animateIrrigation(group,field,time){
  if(!group)return;
  let active=false;
  group.userData.heads.forEach((s,i)=>{
    const age=field.irrigation?irrigationAge(field.plots[i],time):null;
    const on=age!==null;s.spray.visible=s.lines.visible=on;
    if(!on)return;
    active=true;
    const turn=Math.sin(age*3.4+i*.44)*.22;s.head.rotation.y=turn;
    // En liten, bågformad vattenridå. Fas och svep följer värdens delade bevattningstid.
    const startX=Math.sin(turn)*HEAD_Z,startZ=Math.cos(turn)*HEAD_Z;
    function put(arr,k,j,u){
      const spread=(j-2)*.34,reach=1.98-Math.abs(j-2)*.12;
      arr[k]=startX+(spread+Math.sin(turn)*.60)*u;
      arr[k+1]=HEAD_Y*(1-u)+.16*u+2.10*u*(1-u);
      arr[k+2]=startZ+reach*u;
    }
    for(let j=0;j<JETS;j++){
      for(let k=0;k<DROPS;k++){
        const u=(age*1.52+k/DROPS+j*.037)%1,idx=(j*DROPS+k)*3;
        put(s.pointsPos,idx,j,u);
      }
      for(let k=0;k<SEGMENTS;k++){
        const idx=(j*SEGMENTS+k)*6;put(s.linePos,idx,j,k*.065);put(s.linePos,idx+3,j,(k+1)*.065);
      }
    }
    s.spray.geometry.attributes.position.needsUpdate=true;s.lines.geometry.attributes.position.needsUpdate=true;
  });
  group.userData.led.emissiveIntensity=active?2.2:.12;
  group.userData.needle.rotation.z=active?-.66:.8;
}

export function disposeIrrigation(g){
  const geos=new Set(),mats=new Set();
  g.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material);});
  geos.forEach(o=>o.dispose());mats.forEach(o=>{o.map?.dispose();o.dispose();});
}
