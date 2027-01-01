import {footprint,neighborhoodLayout,detailedOrigin,MILLHAVEN_STAIR,OBSIDIAN_STAIR,OBSIDIAN_LIFT} from './neighborhood-layout.js';
import {neighborhoodLifeLayout} from './neighborhood-life-layout.js';

// Hela kvarteret kan ligga i kuperad terräng. Potatisfarmen med dess
// framtida utbyggnader och den befintliga kundvägen förblir på samma nivå.
export const TERRAIN_BASE=-.035;
export function terrainBounds(max){
  return {x0:max.x0-64,x1:max.x1+104,z0:max.z0-65,z1:max.z1+115};
}
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distance=(x,z,r)=>Math.hypot(Math.max(r.x0-x,0,x-r.x1),Math.max(r.z0-z,0,z-r.z1));
const bump=(x,z,cx,cz,rx,rz)=>Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2));
const expand=(r,m)=>({x0:r.x0-m,x1:r.x1+m,z0:r.z0-m,z1:r.z1+m});
export function createNeighborhoodTerrain(max, plan=neighborhoodLayout(max)){
  const protectedRects=[
    ...max.rects,
    // Bevara hela kundvägen inklusive mötet med huvudgatan.
    {x0:max.pathX-max.pathWidth/2-.65,x1:max.pathX+max.pathWidth/2+.65,z0:max.hd,z1:plan.gateRoad+2.6}
  ];
  const townRects=[...plan.lots.map(footprint),...plan.roads,...protectedRects];
  const nearest=(x,z,rects)=>{let gap=Infinity;for(const r of rects)gap=Math.min(gap,distance(x,z,r));return gap};
  // Ås i öster, lägre stråk vid hotell/bostäder, ny ås längre in i orten.
  // Samma höjdfält under gata, tomt och trädgård.
  const townHills=[
    [max.x1+40,plan.gateRoad-10,32,31,8.0],
    [max.x0+55,plan.cross+18,24,29,6.6],
    [max.x0+6,plan.cross+10,25,25,-5.2],
    [max.x0+8,plan.rear+18,23,20,2.4],
    [max.x1+65,plan.cross+27,30,27,-2.5]
  ];
  const hills=[
    [max.x0-25,plan.cross-8,29,25,10.6],
    [max.x0-30,plan.rear+25,31,29,12.0],
    [max.x1+66,plan.cross+13,32,31,11.0],
    [max.x1+16,max.z0-28,32,23,9.5],
    [max.x1+20,plan.rear+36,31,26,10.2],
    [max.x1+12,plan.cross+13,20,19,4.0],
    [max.x0-33,plan.gateRoad-1,19,18,-8.6],
    [max.x1+49,plan.rear+14,21,19,-9.6],
    [max.x1+46,max.z0-14,22,18,-4.0],
    [max.x0-3,plan.rear+38,21,23,-4.0],
    [max.x0-13,max.z0-35,31,25,9.4]
  ];
  const sumHills=(list,x,z)=>{let h=0;for(const [cx,cz,rx,rz,a] of list)h+=a*bump(x,z,cx,cz,rx,rz);return h};
  const ownedBlend=(x,z)=>smooth((nearest(x,z,protectedRects)-2.1)/10);
  const base=(x,z)=>{
    const fade=ownedBlend(x,z);if(!fade)return 0;
    const outer=smooth((nearest(x,z,townRects)-.8)/13.5);
    return clamp(sumHills(townHills,x,z)*(1-outer)+sumHills(hills,x,z)*outer,-4.9,11.5)*fade;
  };
  // Långsträckta väglutningar planeras först, samma höjd på båda
  // körfälten och plana gemensamma korsningar. Husbackarna anpassas
  // sedan till vägen, inte tvärtom.
  function profile(anchors,axis){
    return (x,z)=>{
      const u=axis==='x'?x:z;
      for(let i=0;i<anchors.length;i++){
        const [p,y,w]=anchors[i];
        if(u<=p+w)return y;
        const next=anchors[i+1];
        if(!next)return y;
        const [q,h,v]=next;
        if(u<q-v){
          const t=smooth((u-p-w)/(q-v-p-w));
          return y+(h-y)*t;
        }
      }
      return anchors.at(-1)[1];
    };
  }
  const j=plan.junction,c=plan.cross,r=plan.rear,w=plan.west,g=plan.gateRoad;
  // Varje korsning har en fyra meter lång plan del åt båda hållen.
  // Maxlutning dimensioneras till ca 12 %, mjuk start och slut.
  const gateJ=.35,crossJ=1.7,westCross=-1.7,westRear=-1.8;
  const profiles=[
    profile([[max.x1+2.7,0,0],[j,gateJ,4],[max.x1+66,4.1,0]],'x'),
    profile([[plan.roads[1].z0,2.4,0],[g,gateJ,4],[c,crossJ,4]],'z'),
    profile([[w,westCross,4],[j,crossJ,4],[max.x1+66,3.8,0]],'x'),
    profile([[c,westCross,4],[r,westRear,4]],'z'),
    profile([[w,westRear,4],[max.x1+24,3.6,0]],'x')
  ];
  const grades=plan.roads.map((r,i)=>({r,level:profiles[i]}));
  const roadShoulder=1.65;
  const roadBlend=(x,z)=>{
    let total=0,weighted=0,strongest=0;
    for(const g of grades){
      const gap=distance(x,z,g.r);
      if(gap<=roadShoulder)return {weight:1,level:g.level(x,z)};
      const weight=1-smooth((gap-roadShoulder)/7);
      if(weight>0){total+=weight;weighted+=weight*g.level(x,z);strongest=Math.max(strongest,weight)}
    }
    return {weight:strongest,level:total?weighted/total:0};
  };
  const distanceBetween=(a,b)=>Math.hypot(Math.max(a.x0-b.x1,b.x0-a.x1,0),Math.max(a.z0-b.z1,b.z0-a.z1,0));
  const nearestRoad=f=>grades.reduce((best,g)=>distanceBetween(f,g.r)<distanceBetween(f,best.r)?g:best);
  const life=neighborhoodLifeLayout(max,plan),driveways=life.surfaces.filter(s=>s.type==='driveway');
  const driveById=new Map(driveways.map(d=>[d.buildingId,d]));
  const pads=plan.buildings.map(b=>{
    const f=footprint(b),d=driveById.get(b.id),nearest=d?grades[d.roadIndex]:nearestRoad(f);
    const gap=d?(d.axis==='x'?d.w:d.d):distanceBetween(f,nearest.r);
    const road=nearest.level(b.x,b.z);
    // Bevara höjdskillnaderna mellan kvarterets gator, utan att skapa
    // hoppbackar från gatan till de enskilda husen.
    const allowed=Math.max(.08,(gap-3.15)*.15);
    return {id:b.id,r:expand(f,1.25),level:clamp(base(b.x,b.z),road-allowed,road+allowed)};
  });
  const padLevel=Object.fromEntries(pads.map(p=>[p.id,p.level]));
  const access=driveways.map(d=>{
    const axis=d.axis,center=axis==='x'?d.x:d.z,len=axis==='x'?d.w:d.d;
    const road=grades[d.roadIndex];
    const start=center-d.sign*len/2;
    const building=padLevel[d.buildingId];
    // Plant vid husgrunden och vid vägkanten. Övergången har lång,
    // mjuk ramp däremellan och samma tvärfall som vägen vid infarten.
    const accessLevel=(x,z)=>{
      const u=axis==='x'?x:z;
      const t=smooth(((u-start)*d.sign-1.25)/Math.max(.4,len-2.9));
      return building+(road.level(x,z)-building)*t;
    };
    return {id:d.buildingId,r:footprint(d),level:accessLevel,type:'driveway'};
  });
  const accessById=new Map(access.map(a=>[a.id,a]));
  for(const p of life.surfaces.filter(s=>s.type==='parking')){
    const f=footprint(p),connection=accessById.get(p.buildingId)||nearestRoad(f);
    const nearPad=pads.reduce((best,pad)=>distanceBetween(f,pad.r)<distanceBetween(f,best.r)?pad:best);
    const near=distanceBetween(f,nearPad.r);
    const target=near<.7?nearPad.level:connection.level(p.x,p.z);
    // Parkering är en egen avplanad yta, inte en del av backen.
    const parkingRoad=nearestRoad(f);
    const level=p.buildingId?connection.level:distanceBetween(f,parkingRoad.r)<2.7?parkingRoad.level:()=>target;
    access.push({r:f,level,type:'parking'});
  }
  function accessBlend(x,z){
    let total=0,weighted=0,strongest=0;
    for(const a of access)if(a.type==='driveway'&&distance(x,z,a.r)<=.8)return {weight:1,level:a.level(x,z)};
    for(const a of access)if(a.type==='parking'&&distance(x,z,a.r)<=1.2)return {weight:1,level:a.level(x,z)};
    for(const a of access){
      const gap=distance(x,z,a.r);
      if(gap<=1.05)return {weight:1,level:a.level(x,z)};
      const weight=1-smooth((gap-1.05)/3.2);
      if(weight>0){total+=weight;weighted+=weight*a.level(x,z);strongest=Math.max(strongest,weight)}
    }
    return {weight:strongest,level:total?weighted/total:0};
  }
  function height(x,z){
    const owned=ownedBlend(x,z);if(!owned)return 0;
    const graded=roadBlend(x,z);
    if(graded.weight===1)return graded.level;
    const local=accessBlend(x,z);
    for(const p of pads)if(distance(x,z,p.r)===0)return p.level;
    if(local.weight===1)return local.level;
    const roadY=base(x,z)*(1-graded.weight)+graded.level*graded.weight;
    const natural=roadY*(1-local.weight)+local.level*local.weight;
    let sum=0,weighted=0,strongest=0;
    for(const p of pads){
      const gap=distance(x,z,p.r);
      const weight=(1-smooth(gap/5.5))*(1-graded.weight)*(1-local.weight);
      if(weight>0){sum+=weight;weighted+=weight*p.level;strongest=Math.max(strongest,weight)}
    }
    return sum?natural*(1-strongest*owned)+weighted/sum*strongest*owned:natural;
  }
  // Ett gemensamt höjdrutnät. All väg- och tomtgeometri följer exakt
  // samma trianglar som marken, så inga svävande vägar eller tomter uppstår.
  const bounds=terrainBounds(max);
  const nx=Math.ceil(bounds.x1-bounds.x0),nz=Math.ceil(bounds.z1-bounds.z0);
  const dx=(bounds.x1-bounds.x0)/nx,dz=(bounds.z1-bounds.z0)/nz;
  const samples=new Float64Array((nx+1)*(nz+1));samples.fill(NaN);
  const gridHeight=(i,j)=>{
    const index=j*(nx+1)+i;
    if(Number.isNaN(samples[index]))samples[index]=height(bounds.x0+i*dx,bounds.z0+j*dz);
    return samples[index];
  };
  function sample(x,z){
    const U=clamp((x-bounds.x0)/dx,0,nx),V=clamp((z-bounds.z0)/dz,0,nz);
    const i=Math.min(Math.floor(U),nx-1),j=Math.min(Math.floor(V),nz-1),u=U-i,v=V-j;
    const a=gridHeight(i,j),b=gridHeight(i,j+1),d=gridHeight(i+1,j);
    return u+v<=1?a+(d-a)*u+(b-a)*v:gridHeight(i+1,j+1)*(u+v-1)+b*(1-u)+d*(1-v);
  }
  // Endast den faktiska trappöppningen i fabriken grävs ur; markhöjden
  // och alla övriga tomter bevaras oförändrade.
  const factory=plan.buildings.find(b=>b.id==='factory'),o=factory&&detailedOrigin(factory),S=MILLHAVEN_STAIR;
  const excavations=o?[{x0:o.x+S.x0,x1:o.x+S.x1,z0:o.z+S.z0,z1:o.z+S.z2}]:[];
  const lab=plan.buildings.find(b=>b.id==='robotics-lab'),lo=lab&&detailedOrigin(lab);if(lo)for(const h of [OBSIDIAN_STAIR,OBSIDIAN_LIFT])excavations.push({x0:lo.x+h.x0,x1:lo.x+h.x1,z0:lo.z+h.z0,z1:lo.z+(h.z2??h.z1)});
  return {height,sample,bounds,nx,nz,dx,dz,gridHeight,padLevel,protectedRects,excavations};
}
