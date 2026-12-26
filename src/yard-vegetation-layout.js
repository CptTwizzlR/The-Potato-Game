// Visuella markytor och deterministisk vegetation. Ingen kollisions- eller spelstatus.
import { yardBoundary, yardContains } from './yard-layout.js';
const rect=(x0,x1,z0,z1)=>({x0,x1,z0,z1});
export function yardSurfaces(y){
  const a=y.pathX-y.pathWidth/2,b=y.pathX+y.pathWidth/2,w=y.work;
  return [
    {...rect(a,b,y.hd+1.35,y.base.z1+2.6),name:'Customer gravel path',height:-.012,tile:2},
    {...rect(a,y.base.x1+14,y.base.z1+1.2,y.base.z1+4),name:'Country road',height:-.020,tile:4},
    {...rect(w.x-w.w/2,w.x+w.w/2,w.z-w.d/2,w.z+w.d/2),name:'Work yard gravel',height:-.012,tile:2},
    {...rect(b-.12,y.right+2.35,y.hd+.75,y.hd+2.35),name:'Service path',height:-.010,tile:2},
    {...rect(y.right+.55,y.right+2.35,w.z+w.d/2-.2,y.hd+2.35),name:'Work yard connection',height:-.011,tile:2},
  ];
}
const dist=(r,x,z)=>Math.hypot(Math.max(r.x0-x,0,x-r.x1),Math.max(r.z0-z,0,z-r.z1));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=(x,z,k=0)=>{let n=Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(k,2246822519);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
const patch=(x,z)=>.5+.23*Math.sin(x*.71+Math.cos(z*.54)*1.7)+.17*Math.sin(z*.94+x*.23)+.1*Math.cos(x*1.6-z*1.2);
function fenceDistance(edges,x,z){return Math.min(...edges.map(([a,b,c,d])=>dist(rect(Math.min(a,c),Math.max(a,c),Math.min(b,d),Math.max(b,d)),x,z)));}
export function vegetationPlan(y,{annex=null,field=null,landWidth=8,shedW=4,shedD=3,plot=2,gap=.7}={}){
  const hard=[rect(y.left-.14,y.right+.14,-y.hd-.14,y.hd+.14)];
  if(annex)hard.push(annex);
  const routes=yardSurfaces(y),cultivated=[];
  if(field){
    const f=y.field,baseX=f.x0,near=f.z0;
    for(let i=0;i<field.plots.length;i++){
      const x=baseX+6.5+i%3*(plot+gap),z=near+2.5+Math.floor(i/3)*(plot+gap);
      cultivated.push(rect(x-plot/2-.17,x+plot/2+.17,z-plot/2-.17,z+plot/2+.17));
    }
    if(field.shelter&&field.land){const x=baseX-landWidth+2.85,z=near+2.3;hard.push(rect(x-shedW/2-.14,x+shedW/2+.14,z-shedD/2-.14,z+shedD/2+.14));}
    if(field.planter)hard.push(rect(baseX+.65,baseX+2.15,near+3.1,near+4.9));
    if(field.harvester)hard.push(rect(baseX+.76,baseX+2.04,near+6.4,near+7.6));
    if(field.plantTool||field.waterTool||field.harvestTool)hard.push(rect(baseX+2.25,baseX+4.35,near+1.05,near+2.05));
    // Smalare gräs på arbetsgångarna mellan raderna och vid maskinerna.
    routes.push(rect(baseX+4.4,f.x1,near+.8,near+1.3));
  }
  const edges=yardBoundary(y),grass=[],clover=[],flowers=[];
  // Världskoordinater som frö: utbyggnader flyttar inte befintliga tuvor.
  const step=.30, margin=4.5;
  for(let ix=Math.floor((y.x0-margin)/step);ix<=Math.ceil((y.x1+margin)/step);ix++)for(let iz=Math.floor((y.z0-margin)/step);iz<=Math.ceil((y.z1+margin)/step);iz++){
    const x=(ix+.12+hash(ix,iz,1)*.76)*step,z=(iz+.12+hash(ix,iz,2)*.76)*step;
    const owned=yardContains(y,x,z),outside=Math.min(...y.rects.map(r=>dist(r,x,z)));
    if(outside>margin||(!owned&&hash(ix,iz,3)>.36*(1-outside/(margin+1))))continue;
    const h=Math.min(...hard.map(r=>dist(r,x,z))),r=Math.min(...routes.map(r=>dist(r,x,z))),c=Math.min(...cultivated.map(r=>dist(r,x,z)));
    if(h<.13||r<.10||c<.09)continue;
    const edge=fenceDistance(edges,x,z),wild=clamp(1-Math.min(edge,h)/1.15,0,1),worn=clamp(Math.min(r,c)/.85,0,1),p=clamp(patch(x,z),0,1);
    const inField=field&&x>=y.field.x0&&x<=y.field.x1&&z>=y.field.z0&&z<=y.field.z1;
    const walk=inField?Math.min(worn,.45):worn;
    if(hash(ix,iz,4)>(.63+.25*p+.11*wild)*(.42+.58*walk))continue;
    const height=(.51+.54*hash(ix,iz,5)+p*.24+wild*.48)*(.40+.60*walk);
    const item={x,z,height,width:.85+hash(ix,iz,6)*.48,rotation:hash(ix,iz,7)*Math.PI*2,tone:clamp(p*.65+hash(ix,iz,8)*.35,0,1)};
    grass.push(item);
    if(!inField&&walk>.85&&owned){
      if(hash(ix,iz,9)<.012+.058*wild*p)clover.push({...item,height:.7+hash(ix,iz,10)*.6});
      if(hash(ix,iz,11)<.004+.018*wild*p)flowers.push({...item,height:.7+hash(ix,iz,12)*.6});
    }
  }
  return {grass,clover,flowers};
}
