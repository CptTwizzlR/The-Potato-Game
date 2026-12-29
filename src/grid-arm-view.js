// Visuell robotarm för rutnätet. Spelloopen äger lasten, anslutningarna och köerna.
import * as THREE from 'three';
import { scene, M, box, cyl } from './engine.js';

const steel = M(0x9ca6a2, { metalness: .66, roughness: .32 });
const olive = M(0x61714a, { metalness: .3, roughness: .43 });
const iron = M(0x343d3a, { metalness: .4, roughness: .54 });
const rubber = M(0x1d2423, { metalness: .04, roughness: .76 });
const enamel = M(0xe4c985, { metalness: .14, roughness: .41 });
const amber = M(0xeac35c, { emissive: 0x8c4a0b, emissiveIntensity: .8 });
const idle = M(0x9aa782, { emissive: 0x374929, emissiveIntensity: .65 });
const cyan = M(0x80e4db, { emissive: 0x148a7f, emissiveIntensity: 1.1 });
const dim = M(0x173e3c, { metalness: .36 });

const views = new Map(), flights = new Map(), replicas = new Map();
let desired = new Map();
const up = new THREE.Vector3(0, 1, 0), front = new THREE.Vector3(0, 0, 1);
const reach = new THREE.Vector3(), plane = new THREE.Vector3(), end = new THREE.Vector3();
const axis = new THREE.Vector3(), bend = new THREE.Vector3(), direction = new THREE.Vector3();
const grip = new THREE.Vector3(), payload = new THREE.Vector3();

const mix = (a,b,t) => a+(b-a)*t;
const ease = t => t*t*(3-2*t);
const amount = (t,a,b) => Math.max(0,Math.min(1,(t-a)/(b-a)));
const finite = (a,n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);

function setLink(mesh,a,b) {
  direction.subVectors(b,a);
  const length = direction.length();
  mesh.position.copy(a).addScaledVector(direction,.5);
  mesh.scale.y = length;
  if (length>.0001) mesh.quaternion.setFromUnitVectors(up,direction.divideScalar(length));
}
function tubeAt(parent,y,mat,rad=.08) {
  return cyl(rad,rad,1,mat,0,y,0,parent,12);
}

// Den nedre cylinderbasen står på en egen platta, aldrig över själva bandet.
function rack(record,parent=scene) {
  const { pick, drop } = record;
  const dx = drop[0]-pick[0], dz=drop[2]-pick[1];
  const d = Math.hypot(dx,dz);
  const px=d>.001 ? -dz/d : 0, pz=d>.001 ? dx/d : 1;
  const base=record.base || [pick[0]+px*.78,pick[1]+pz*.78];
  const root = new THREE.Group();
  root.name = `Grid transfer arm ${record.id}`;
  root.position.set(base[0],0,base[1]);
  parent?.add(root);
  box(.63,.09,.63,iron,0,.045,0,root);
  for(const x of [-.235,.235]) for(const z of [-.235,.235])
    cyl(.041,.045,.034,steel,x,.106,z,root,6);
  cyl(.24,.29,.12,steel,0,.16,0,root,16);
  cyl(.194,.23,.70,olive,0,.55,0,root,16);
  cyl(.217,.205,.065,iron,0,.84,0,root,16);
  cyl(.23,.23,.15,steel,0,.96,0,root,16);

  const shoulder = new THREE.Vector3(0,1.14,0);
  const turret = new THREE.Group();
  turret.position.set(0,.99,0);
  root.add(turret);
  box(.38,.25,.36,olive,0,.11,0,turret);
  box(.25,.105,.07,enamel,0,.125,.186,turret);
  box(.11,.042,.016,iron,-.031,.125,.229,turret);
  const pilot = cyl(.039,.039,.037,idle,.136,.253,.165,turret,12);
  box(.063,.075,.025,record.sensor?cyan:dim,.098,.125,.229,turret);

  const upper=tubeAt(root,0,olive,.118), fore=tubeAt(root,0,steel,.087);
  const upperJoint=cyl(.156,.156,.236,iron,0,0,0,root,16);
  const foreJoint=cyl(.118,.118,.218,olive,0,0,0,root,16);
  const forePin=cyl(.056,.056,.235,steel,0,0,0,root,12);
  const wrist=new THREE.Group();
  root.add(wrist);
  cyl(.094,.094,.093,iron,0,.054,0,wrist,12);
  box(.20,.105,.174,olive,0,-.013,0,wrist);
  box(.12,.034,.017,record.sensor?cyan:dim,0,-.017,.096,wrist);
  const jaws=[-1,1].map(side=>{
    const j=new THREE.Group();
    wrist.add(j);
    box(.043,.091,.069,steel,0,-.077,0,j);
    box(.074,.042,.069,rubber,-side*.016,-.132,0,j);
    return j;
  });

  // Två ledade länkar med en teleskopisk underarm för anslutningar längre bort.
  const toward=new THREE.Vector3(pick[0]-base[0],0,pick[1]-base[1]);
  if(toward.lengthSq()<.001)toward.set(0,0,-1);
  toward.normalize();
  const parked = toward.clone().multiplyScalar(.61);
  parked.y=1.44;
  const place=(point,closed) => {
    wrist.position.copy(point);
    reach.subVectors(point,shoulder);
    axis.copy(reach).normalize();
    if(axis.lengthSq()<.001)axis.copy(front);
    const yaw = Math.atan2(point.x,point.z);
    const facing = Math.abs(point.x)+Math.abs(point.z)>.002 ? yaw : Math.atan2(toward.x,toward.z);
    turret.rotation.y=wrist.rotation.y=facing;
    plane.copy(up).addScaledVector(axis,-up.dot(axis));
    if(plane.lengthSq()<.001)plane.copy(front).addScaledVector(axis,-front.dot(axis));
    plane.normalize();
    const length = reach.length(), upperLen=Math.max(.87,length*.44), foreLen=Math.max(.79,length-upperLen+.13);
    const along=(upperLen*upperLen-foreLen*foreLen+length*length)/(2*Math.max(.2,length));
    const height=Math.sqrt(Math.max(.04,upperLen*upperLen-along*along));
    bend.copy(shoulder).addScaledVector(axis,Math.max(-.34,along)).addScaledVector(plane,height);
    setLink(upper,shoulder,bend);
    setLink(fore,bend,point);
    upperJoint.position.copy(shoulder);
    forePin.position.copy(bend);
    foreJoint.position.copy(bend);
    const swivel = facing+Math.PI*.5;
    for(const j of [upperJoint,foreJoint,forePin]) {
      end.set(Math.sin(swivel),0,Math.cos(swivel));
      j.quaternion.setFromUnitVectors(up,end);
    }
    const gap=mix(.119,.078,closed);
    jaws[0].position.x=-gap;
    jaws[1].position.x=gap;
  };
  place(parked,0);
  return { root, place, parked, pilot, key: record.key };
}

// Fristående katalogmodell: samma armrigg, utan registrering i spelscenen.
export function gridArmPreview(){
  return rack({id:'catalogue',base:[0,0],pick:[0,-.8],drop:[.6,.9,.4],sensor:false,key:'catalogue'},null).root;
}

export function showGridArm(id, visible, point) {
  const view=views.get(id);if(!view)return;
  view.root.visible=visible;if(point)view.root.position.set(point[0],0,point[1]);
}

function reconcile(id) {
  if(flights.has(id)||replicas.has(id))return;
  const old=views.get(id), model=desired.get(id);
  if(old && old.key!==model?.key) {
    scene.remove(old.root);
    old.root.traverse(o=>o.geometry?.dispose());
    views.delete(id);
  }
  if(model&&!views.has(id))views.set(id,rack(model));
}

export function syncGridArmViews(arms) {
  const previous=desired;
  desired=new Map(arms.filter(r=>r.id!==undefined&&finite(r.base,2)).map(r=>{
    const base=r.base.slice(), configured=finite(r.pick,2)&&finite(r.drop,3);
    const pick=configured?r.pick.slice():[base[0],base[1]-.6], drop=configured?r.drop.slice():[base[0],.9,base[1]+.6];
    const sensor=!!r.sensor;
    return [r.id,{ id:r.id,pick,drop,base,sensor,key:[...pick,...drop,...base,sensor,configured].join(':') }];
  }));
  for(const id of previous.keys())if(!desired.has(id))reconcile(id);
  for(const id of desired.keys())reconcile(id);
}
export const gridArmVisualBusy = id => flights.has(id)||replicas.has(id);

export function startGridArmVisualFlight(id,item,fromXYZ,toXYZ) {
  const view=views.get(id);
  if(!view||!desired.has(id)||flights.has(id)||!item?.g||!finite(fromXYZ,3)||!finite(toXYZ,3))return false;
  const from = new THREE.Vector3(...fromXYZ), to=new THREE.Vector3(...toXYZ);
  const duration=Math.max(.62,Math.min(1.75,from.distanceTo(to)*.24+.50));
  flights.set(id,{ item,view,from,to,age:0,carryEnd:.29+duration,restEnd:.77+duration,dropped:false });
  view.pilot.material=amber;
  item.g.position.copy(from);
  item.g.visible=true;
  return true;
}

function paintFlight(f,t,item,onFinish) {
  const {view,from,to,carryEnd,restEnd}=f, base=view.root.position;
  const a=amount(t,0,.21), close=amount(t,.21,.29);
  const b=amount(t,.29,carryEnd), c=amount(t,carryEnd,restEnd);
  if(t<.29) {
    if(item?.g){item.g.position.copy(from);item.g.visible=true;}
    grip.copy(from).sub(base);
    grip.y+=.19;
    grip.lerpVectors(view.parked,grip,ease(a));
    view.place(grip,close);
  } else if(t<carryEnd) {
    payload.lerpVectors(from,to,ease(b));
    payload.y+=Math.sin(Math.PI*b)*.80;
    if(item?.g){item.g.position.copy(payload);item.g.visible=true;}
    grip.copy(payload).sub(base);
    grip.y+=.19;
    view.place(grip,1);
  } else {
    if(!f.dropped) {
      f.dropped=true;
      if(item?.g)item.g.position.copy(to);
      onFinish?.();
    }
    grip.copy(to).sub(base);
    grip.y+=.19;
    grip.lerp(view.parked,ease(c));
    grip.y+=Math.sin(Math.PI*c)*.61;
    view.place(grip,1-amount(c,0,.37));
  }
}
function parkFlight(view) {
  view.pilot.material=idle;
  view.place(view.parked,0);
}
export function tickGridArmVisuals(dt,onFinish) {
  const step = Number.isFinite(dt) ? Math.max(0,dt) : 0;
  for(const [id,f] of flights) {
    const t=f.age+=step;
    paintFlight(f,t,f.item,()=>onFinish?.(id,f.item));
    if(t>=f.restEnd) {
      parkFlight(f.view);
      flights.delete(id);
      reconcile(id);
    }
  }
}

export function gridArmFlightSnapshot(idOf) {
  return [...flights].map(([id,f])=>[id,idOf(f.item),f.from.toArray(),f.to.toArray(),+f.age.toFixed(3),f.carryEnd,f.restEnd]);
}
export function applyGridArmFlightSnapshot(records) {
  const wanted=new Set(), cargo=new Set();
  for(const r of Array.isArray(records)?records.slice(0,8):[]){
    if(!Array.isArray(r)||r.length!==7)continue;
    const [id,it,src,dst,age,carryEnd,restEnd]=r,view=views.get(id);
    if(wanted.has(id)||!view||!desired.has(id)||!Number.isSafeInteger(it)||it<1||!finite(src,3)||!finite(dst,3)||
       !Number.isFinite(age)||age<0||!Number.isFinite(carryEnd)||carryEnd<.29||carryEnd>3||
       !Number.isFinite(restEnd)||restEnd<carryEnd||restEnd>4)continue;
    wanted.add(id);cargo.add(it);
    let f=replicas.get(id);
    if(!f||f.itemId!==it||age+.02<f.hostAge){
      f={itemId:it,view,from:new THREE.Vector3(...src),to:new THREE.Vector3(...dst),age,carryEnd,restEnd,dropped:age>=carryEnd};
      replicas.set(id,f);
    }
    view.pilot.material=amber;
    f.hostAge=age;f.age=Math.max(f.age,age);
  }
  for(const [id,f] of replicas)if(!wanted.has(id)){
    parkFlight(f.view);replicas.delete(id);reconcile(id);
  }
  return cargo;
}
export function tickGridArmReplicas(dt,findItem) {
  const step=Number.isFinite(dt)?Math.max(0,dt):0;
  for(const f of replicas.values()){
    const age=f.age=Math.min(f.restEnd,Math.min(f.hostAge+.35,f.age+step));
    const it=f.hostAge<f.carryEnd?findItem(f.itemId):null;
    paintFlight(f,age,it);
    if(age>=f.carryEnd&&it?.g)it.g.position.copy(f.to);
  }
}
