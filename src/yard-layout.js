// Plan B: en kompakt gårdsplan. Nya markbitar läggs till när de köps, inte i förväg.
export function yardLayout(place,{field=false,land=false,annex=false,annexWidth=10,landWidth=8}={}) {
  if (!place.shopDivider) return null;
  const left=place.x0 ?? -place.w/2, right=left+place.w, hd=place.d/2;
  const lane=place.salesWall.laneX ?? place.salesWall.doorX, exit=place.salesWall.exitX ?? lane;
  const pathX=(lane+exit)/2,pathWidth=Math.abs(exit-lane)+1.8;
  const base={x0:left-2.5,x1:right+4,z0:-hd-2.5,z1:hd+8.0};
  // Behåll fältets 16 × 15 m från ritningen, med ett separat kundstråk intill.
  const fx1=pathX-pathWidth/2-1.6;
  const plot={x0:fx1-16,x1:fx1,z0:hd+1.8,z1:hd+16.8};
  const rects=[base];
  if(field)rects.push({x0:plot.x0-.8-(land?landWidth:0),x1:plot.x1+.8,z0:plot.z0-.8,z1:plot.z1+.8});
  if(annex)rects.push({x0:left-annexWidth-2.55,x1:left+.5,z0:-hd-2.5,z1:hd+1.2});
  const x0=Math.min(...rects.map(r=>r.x0)),x1=Math.max(...rects.map(r=>r.x1));
  const z0=Math.min(...rects.map(r=>r.z0)),z1=Math.max(...rects.map(r=>r.z1));
  return {left,right,hd,x0,x1,z0,z1,base,rects,pathX,pathWidth,
    customerZ:base.z1+.4,field:plot,work:{x:right+2.10,z:0,w:2.9,d:6.5}};
}
export function outdoorsAt(y,x,z) {
  return !!y && (x<y.left || x>y.right || Math.abs(z)>y.hd);
}
export function yardContains(y,x,z,margin=0) {
  return !!y && y.rects.some(r=>x>=r.x0-margin && x<=r.x1+margin && z>=r.z0-margin && z<=r.z1+margin);
}
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
// Välj närmaste användbara plats på den ägda tomten för äldre sparningar.
export function nearestYardPoint(y,x,z,margin=.45) {
  if(!y)return {x,z};
  let best=null,dist=Infinity;
  for(const r of y.rects){
    const p={x:clamp(x,r.x0+margin,r.x1-margin),z:clamp(z,r.z0+margin,r.z1-margin)};
    const d=Math.hypot(p.x-x,p.z-z);if(d<dist){best=p;dist=d;}
  }
  return best;
}
// Kantlinjer från föreningen av markrektanglar: inga staket mellan redan ägda delar.
export function yardBoundary(y) {
  const xs=[...new Set(y.rects.flatMap(r=>[r.x0,r.x1]))].sort((a,b)=>a-b);
  const zs=[...new Set(y.rects.flatMap(r=>[r.z0,r.z1]))].sort((a,b)=>a-b);
  const cells=xs.slice(0,-1).map((x,i)=>zs.slice(0,-1).map((z,j)=>yardContains(y,(x+xs[i+1])/2,(z+zs[j+1])/2)));
  const segments=[];
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
    if(!cells[i][j])continue;
    if(!cells[i-1]?.[j])segments.push([xs[i],zs[j],xs[i],zs[j+1]]);
    if(!cells[i+1]?.[j])segments.push([xs[i+1],zs[j],xs[i+1],zs[j+1]]);
    if(!cells[i][j-1])segments.push([xs[i],zs[j],xs[i+1],zs[j]]);
    if(!cells[i][j+1])segments.push([xs[i],zs[j+1],xs[i+1],zs[j+1]]);
  }
  // Slå samman kollineära linjer så att långa staket får jämn stolpindelning.
  const grouped=new Map();
  for(const [x,z,X,Z] of segments){
    const vertical=x===X,key=vertical?'x'+x:'z'+z;
    const runs=grouped.get(key)||[];runs.push(vertical?[z,Z]:[x,X]);grouped.set(key,runs);
  }
  const out=[];
  for(const [key,runs] of grouped){
    const c=Number(key.slice(1)),v=key[0]==='x';
    runs.sort((a,b)=>a[0]-b[0]);let [a,b]=runs[0];
    const emit=()=>out.push(v?[c,a,c,b]:[a,c,b,c]);
    for(const [l,r] of runs.slice(1)){if(Math.abs(l-b)<1e-8)b=r;else{emit();a=l;b=r;}}
    emit();
  }
  return out;
}
