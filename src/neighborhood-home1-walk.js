import {HOME1,home1Roof} from './neighborhood-home1.js';
import {footprint} from './neighborhood-layout.js';
import {cottageTarget} from './neighborhood-home1-finish.js';
import {home1Space as space,diningBoxes,turnedBox,centeredBox} from './neighborhood-home12-space.js';

// Gör Home 1 besökbart. Lägger sig runt den befintliga kvartersnavigeringen
// (Home 2) och skickar vidare allt som inte händer vid Home 1.
const rect=(x0,x1,z0,z1)=>({x0,x1,z0,z1});
const {w,d,wall:T,ground,backWall,porch,door}=HOME1,F=d+porch;
const shell=[rect(-.12,T,-.12,d+.12),rect(w-T,w+.12,-.12,d+.12),rect(0,w,-.12,T),rect(0,door[0],d-T,d+.12),rect(door[1],w,d-T,d+.12)];
const inside=[
  rect(T,space.doors.bed[0]+.035,backWall-.06,backWall+.06),rect(space.doors.bed[1]-.035,space.doors.bath[0]+.035,backWall-.06,backWall+.06),rect(space.doors.bath[1]-.035,w-T,backWall-.06,backWall+.06),
  rect(3.84,3.96,T,backWall),
  rect(T,.86,2.86,6),rect(.90,1.46,5.50,6),...diningBoxes(space.dining), // kök och matplats
  rect(5.36,w-T,3.55,5.25),rect(4.34,5.34,5.18,5.98),rect(5.50,5.94,5.40,5.84),rect(5.36,6.24,2.8,3.09), // spis, fåtölj, bord, bokhylla
  turnedBox(space.bed.x,space.bed.z,space.bed.w,space.bed.d,space.bed.turn),turnedBox(space.nightstand.x,space.nightstand.z,space.nightstand.w,space.nightstand.d,space.nightstand.turn),centeredBox(space.wardrobe.x,space.wardrobe.z,space.wardrobe.w,space.wardrobe.d), // sovrum
  rect(5.06,6.18,.28,1.40),rect(4.10,4.52,.26,.96),rect(5.76,w-T,1.90,2.52) // badrum
];
const outside=[
  rect(w,w+.62,3.82,4.98),rect(w+.14,w+.70,.72,1.28), // skorsten, regntunna
  rect(0,2.03,F-.20,F-.04),rect(4.47,w,F-.20,F-.04),rect(.35,1.84,d+.12,d+.56),rect(4.16,6.18,d+.12,d+.52), // veranda
  rect(space.shed.x0,0,.25,.32),rect(-.78,0,.36,1.84),rect(-.66,0,2.0,3.26),rect(space.shed.x0+.025,space.shed.x0+.135,3.2,3.35),rect(-1.98,-1.52,3.52,3.98) // skjul, bänk, ved, kubbe
];
const closed=rect(door[0],door[1],d-T,d+.05);
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const hit=(boxes,x,z,r)=>boxes.some(b=>Math.hypot(x-clamp(x,b.x0,b.x1),z-clamp(z,b.z0,b.z1))<r-1e-6);
const within=(r,x,z)=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1;
const HOUSE=rect(0,w,0,d),REGION=rect(-2.6,w+1.3,-1,F+1.1);
export const home1Boxes=open=>[...shell,...inside,...outside,...(open?[]:[closed])];
// Husets egna golvhöjder; null betyder att marken utanför gäller.
export function home1Height(x,z){
  if(within(HOUSE,x,z)||(x>0&&x<w&&z>=d&&z<F))return ground;
  if(x>2.5&&x<4&&z>=F&&z<F+.36)return .08;
  return null;
}
export function walkHome1(p,dx,dz,open,extra=()=>false){
  const boxes=home1Boxes(open),n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07));
  for(let i=0;i<n;i++){
    if(!hit(boxes,p.x+dx/n,p.z,.225)&&!extra(p.x+dx/n,p.z))p.x+=dx/n;
    if(!hit(boxes,p.x,p.z+dz/n,.225)&&!extra(p.x,p.z+dz/n))p.z+=dz/n;
  }
  return p;
}
export function addHome1Walk(nav,plan,life,terrain,model){
  const b=plan.buildings.find(o=>o.id==='cottage-1');
  const origin={x:b.x-b.w/2,z:b.z-b.d/2,y:terrain.padLevel[b.id]};
  const local=(x,z)=>({x:x-origin.x,z:z-origin.z});
  const blockers=[...life.boundaries.map(footprint),
    ...life.objects.filter(o=>['tree','car','crate','bench','hedge'].includes(o.type)).map(o=>footprint(o.type==='tree'?{...o,w:.28,d:.28}:o))];
  const isNear=p=>{const a=local(p.x,p.z);return within(REGION,a.x,a.z);};
  const isInside=p=>{const a=local(p.x,p.z);return within(HOUSE,a.x,a.z);};
  const center={x:origin.x+HOME1.doorX,z:origin.z+d};
  function atDoor(p){
    const dx=center.x-p.x,dz=center.z-p.z,dist=Math.hypot(dx,dz);
    return dist<1.6&&(dist<.5||(-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)>dist*.35);
  }
  function move(p,dx,dz){
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07));
    for(let i=0;i<n;i++){
      if(!isNear(p)){model.furniture?.focus(null);nav.move(p,dx/n,dz/n);continue;}
      const q=walkHome1(local(p.x,p.z),dx/n,dz/n,model.doorOpen,(x,z)=>hit(blockers,x+origin.x,z+origin.z,.30));
      if(nav.within(q.x+origin.x,q.z+origin.z)){p.x=q.x+origin.x;p.z=q.z+origin.z;}
      p.homeFloor=0;
    }
  }
  function cameraFraction(p,dx,dz,eye,dy){
    if(!isNear(p))return nav.cameraFraction(p,dx,dz,eye,dy);
    const indoors=isInside(p),boxes=indoors?[...shell,...inside.slice(0,4),...(model.doorOpen?[]:[closed])]:null;
    for(let t=.035;t<=1;t+=.035){
      const a=local(p.x+dx*t,p.z+dz*t),y=eye+dy*t,h=y-origin.y;
      const under=a.x>-.3&&a.x<w+.3&&a.z<F;
      const stop=indoors
        ?!within(HOUSE,a.x,a.z)||hit(boxes,a.x,a.z,.11)||h>(a.z<backWall+.15?HOME1.ceiling-.18:home1Roof(a.x)-.25)
        :within(HOUSE,a.x,a.z)||hit(blockers,p.x+dx*t,p.z+dz*t,.15)||y<terrain.sample(p.x+dx*t,p.z+dz*t)+.2||(under&&a.z>d&&Math.abs(h-home1Roof(a.x))<.2);
      if(stop)return Math.max(0,t-.035);
    }
    return 1;
  }
  let active=nav.model,selected=null;
  function furnitureTarget(p){
    if(!isInside(p))return null;
    const a=local(p.x,p.z);
    // Handtag i grannrummet får inte väljas genom timmer eller innervägg.
    const room=(x,z)=>z>=backWall?'main':x<3.90?'bedroom':'bathroom';
    const current=room(a.x,a.z),targets=(model.furniture?.targets||[]).filter(t=>room(t.x,t.z)===current);
    return cottageTarget(targets,a.x,a.z,p,ground);
  }
  return {...nav,origin1:origin,center1:center,model1:model,move,cameraFraction,
    near:p=>isNear(p)||nav.near(p),
    inside:p=>isInside(p)||nav.inside(p),
    height(p){
      if(!isNear(p))return nav.height(p);
      const a=local(p.x,p.z);return home1Height(a.x,a.z)===null?terrain.sample(p.x,p.z):origin.y+home1Height(a.x,a.z);
    },
    doorTarget(p){
      if(!isNear(p)){active=nav.model;selected=null;model.furniture?.focus(null);return nav.doorTarget(p);}
      active=model;nav.model.furniture?.focus(null);selected=furnitureTarget(p);model.furniture?.focus(selected);return !!selected||atDoor(p);
    },
    describe(p){if(!isNear(p))return nav.describe?.(p)||{};const t=furnitureTarget(p);return t?{name:t.label,prompt:'E '+(t.open?'close ':'open ')+t.label.toLowerCase()}:{};},
    toggle(p){
      if(!isNear(p))return nav.toggle(p);
      const t=furnitureTarget(p);if(t){t.open=!t.open;selected=t;return true;}
      if(!atDoor(p))return false;
      const a=local(p.x,p.z);
      // Stäng inte dörren om någon står i öppningen.
      if(model.doorOpen&&a.x>door[0]-.2&&a.x<door[1]+.2&&a.z>d-.5&&a.z<d+.35)return false;
      model.doorOpen=!model.doorOpen;return true;
    },
    model:{...nav.model,
      get doorOpen(){return active===model&&selected?selected.open:active.doorOpen;},
      updateDoor(dt){nav.model.updateDoor(dt);model.updateDoor(dt);}}};
}
