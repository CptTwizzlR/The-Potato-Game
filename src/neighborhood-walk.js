import {HOME_OVEN} from './home-oven-rules.js';
import {HOME2} from './neighborhood-home2.js';
import {home2FurnitureTarget} from './neighborhood-home2-finish.js';
import {home2Space as space,diningBoxes,centeredBox} from './neighborhood-home12-space.js';
import {footprint,DETAILED_BUILDINGS} from './neighborhood-layout.js';

// Kollisioner i husets lokala meter. Dörrar och trappa följer referensmodellens öppningar.
const rect=(x0,x1,z0,z1)=>({x0,x1,z0,z1});
const walls=[rect(0,.20,0,6.2),rect(7.30,7.5,0,6.2),rect(0,7.5,0,.20)];
const front=[rect(0,4.94,6,6.22),rect(5.86,7.5,6,6.22)];
const ground=[
  rect(4.44,4.56,.2,3.50),rect(4.44,4.56,4.65,6),
  rect(4.56,space.bathDoor[0]+.0275,space.bathWall-.06,space.bathWall+.06),rect(space.bathDoor[1]-.0275,7.30,space.bathWall-.06,space.bathWall+.06),
  rect(.33,4.23,.33,.95),rect(.33,.96,.95,2.2),
  ...diningBoxes(space.dining),rect(.36,1.21,3.75,5.67),
  centeredBox(space.coffee.x,space.coffee.z,space.coffee.w,space.coffee.d),rect(3.74,4.16,4.67,5.75),
  rect(6.32,7.15,.3,1.18),rect(4.75,5.3,.35,.77),rect(5.53,5.98,.35,1.04),
  rect(6.03,6.13,2,5.43)
];
const upper=[
  rect(0,7.5,6,6.2),rect(.2,4.5,3.04,3.16),
  rect(4.44,4.56,.2,space.bedroomDoors[0][0]+.0275),rect(4.44,4.56,space.bedroomDoors[0][1]-.0275,space.bedroomDoors[1][0]+.0275),rect(4.44,4.56,space.bedroomDoors[1][1]-.0275,6),
  ...space.beds.map(b=>rect(b.x-.02,b.x+b.w+.02,b.z-.02,b.z+b.d)),rect(3.35,4.20,.35,.97),
  rect(2.03,3.75,5.29,5.91),rect(2.14,2.61,.44,.92),
  centeredBox(space.desk.x,space.desk.z,space.desk.w,space.desk.d),centeredBox(space.desk.chairX,space.desk.chairZ,.48,.48)
];
const stairRail=rect(6.03,6.13,2,5.43);
const stair=(x,z)=>x>6.13&&x<7.13&&z>=2&&z<=5.55;
const indoors=(x,z)=>x>0&&x<HOME2.w&&z>0&&z<HOME2.d;
const closeToHouse=(x,z)=>x>-1&&x<8.5&&z>-1&&z<7.5;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
export function houseSpace(x,z,floor=0,open=false){
  return [...walls,...(floor?upper:[...front,...ground]),...(floor?[stairRail,rect(6.03,7.30,5.53,5.63)]:[]),...(open||floor?[]:[rect(4.94,5.86,6.0,6.2)])];
}
export function localHeight(x,z,floor){
  if(!indoors(x,z))return null;
  if(stair(x,z))return HOME2.ground+(HOME2.upper-HOME2.ground)*clamp((5.55-z)/3.55,0,1);
  return floor?HOME2.upper:HOME2.ground;
}
export function insideRect(r,x,z,margin=0){
  return x>r.x0-margin&&x<r.x1+margin&&z>r.z0-margin&&z<r.z1+margin;
}
function blocked(boxes,x,z,r){
  return boxes.some(b=>Math.hypot(x-clamp(x,b.x0,b.x1),z-clamp(z,b.z0,b.z1))<r-1e-6);
}
export function walkHome(p,dx,dz,open){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07));
  for(let i=0;i<n;i++){
    const x=p.x,z=p.z;
    let boxes=houseSpace(x,z,p.floor,open);
    // Foten på trappan avgör nivån; vid övre landningen byts våningen.
    const onStair=stair(x,z);
    if(onStair)boxes=[...walls,...front,stairRail];
    if(!blocked(boxes,x+dx/n,z,.225))p.x+=dx/n;
    if(!blocked(boxes,p.x,z+dz/n,.225))p.z+=dz/n;
    if(onStair && p.z<2 && p.x>6.13)p.floor=1;
    if(onStair && p.z>5.55)p.floor=0;
    if(!indoors(p.x,p.z))p.floor=0;
    // Längs trappan är sidorna stängda; ingen åtkomst genom sidan eller underifrån.
    if(onStair&&p.x<6.36&&p.z>=2&&p.z<=5.55)p.x=6.36;
  }
  return p;
}
export function createNeighborhoodWalk(plan,life,terrain,model){
  const b=plan.buildings.find(o=>o.id==='cottage-2');
  const origin={x:b.x+b.w/2,z:b.z+b.d/2,y:terrain.padLevel[b.id]};
  const toLocal=(x,z)=>({x:origin.x-x,z:origin.z-z});
  const center=()=>({x:origin.x-HOME2.doorX,z:origin.z-HOME2.d});
  const blockers=[...plan.buildings.filter(o=>o!==b&&!DETAILED_BUILDINGS[o.id]).map(footprint),...life.boundaries.map(footprint),
    ...life.objects.filter(o=>['tree','car','crate','bench','hedge'].includes(o.type)).map(o=>footprint(o.type==='tree'?{...o,w:.28,d:.28}:o))];
  const within=(x,z)=>insideRect(terrain.bounds,x,z,-.6);
  function near(p){const a=toLocal(p.x,p.z);return closeToHouse(a.x,a.z);}
  function inside(p){const a=toLocal(p.x,p.z);return indoors(a.x,a.z);}
  function height(p){const a=toLocal(p.x,p.z);return (localHeight(a.x,a.z,p.homeFloor||0)??(terrain.sample(p.x,p.z)-origin.y))+origin.y;}
  function move(p,dx,dz){
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07));
    for(let i=0;i<steps;i++){
      const a=toLocal(p.x,p.z),u=dx/steps,v=dz/steps;
      if(closeToHouse(a.x,a.z)||closeToHouse(a.x-u,a.z-v)){
        const q=walkHome({...a,floor:p.homeFloor||0},-u,-v,model.doorOpen);
        const X=origin.x-q.x,Z=origin.z-q.z;
        if(within(X,Z)&&!blocked(blockers,X,Z,.30)){p.x=X;p.z=Z;p.homeFloor=q.floor;}
      }else{
        if(within(p.x+u,p.z)&&!blocked(blockers,p.x+u,p.z,.30))p.x+=u;
        if(within(p.x,p.z+v)&&!blocked(blockers,p.x,p.z+v,.30))p.z+=v;
        p.homeFloor=0;
      }
    }
  }
  let selected=null;
  function furnitureTarget(p){return inside(p)?home2FurnitureTarget(model.furniture?.targets||[],toLocal(p.x,p.z),p):null;}
  function doorTarget(p){
    selected=furnitureTarget(p);model.furniture?.focus(selected);if(selected)return true;
    const c=center(),dx=c.x-p.x,dz=c.z-p.z,dist=Math.hypot(dx,dz);
    return !p.homeFloor&&dist<1.6&&(dist<.5||(-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)>dist*.35);
  }
  function ovenTarget(p){
    const l=toLocal(p.x,p.z);
    if(p.homeFloor||!inside(p)||l.x<1.78||l.x>4.24||l.z<1.02||l.z>2.18)return false;
    const dx=origin.x-HOME_OVEN.x-p.x,dz=origin.z-HOME_OVEN.z-p.z,dist=Math.hypot(dx,dz);
    return dist<1.65&&(-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)>dist*.45;
  }
  function toggle(p){
    if(!doorTarget(p))return false;
    if(selected){selected.open=!selected.open;return true;}
    const a=toLocal(p.x,p.z);
    if(model.doorOpen&&a.x>4.7&&a.x<6.1&&a.z>5.75&&a.z<6.5)return false;
    model.doorOpen=!model.doorOpen;return true;
  }
  function cameraFraction(p,dx,dz,eye,dy){
    const a=toLocal(p.x,p.z),boxes=inside(p)?houseSpace(a.x,a.z,p.homeFloor,model.doorOpen):blockers;
    let f=1;
    for(let t=.035;t<=1;t+=.035){
      const x=p.x+dx*t,z=p.z+dz*t,y=eye+dy*t;
      if(inside(p)){
        const q=toLocal(x,z);
        if(!indoors(q.x,q.z)||blocked(boxes,q.x,q.z,.11)||y>origin.y+(p.homeFloor||stair(a.x,a.z)?HOME2.eaves:HOME2.upper-.18)-.10){f=Math.max(0,t-.035);break;}
      }else if(blocked(blockers,x,z,.15)||y<terrain.sample(x,z)+.2||(inside({x,z})&&!inside(p))){f=Math.max(0,t-.035);break;}
    }
    return f;
  }
  return {origin,center,within,near,inside,height,move,doorTarget,ovenTarget,toggle,cameraFraction,describe(){return selected?{name:selected.label,prompt:"E "+(selected.open?"close ":"open ")+selected.label.toLowerCase(),open:selected.open}:{};},model};
}
