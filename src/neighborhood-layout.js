export const MILLHAVEN_STAIR={x0:19.02,x1:22.28,split:20.65,z0:1.35,z1:2.35,z2:5.35};
export const OBSIDIAN_STAIR={x0:15.92,x1:18.43,split:17.175,z0:12.4,z1:13.45,z2:16.4,mirrorZ:true};
export const OBSIDIAN_LIFT={x0:18.55,x1:20.33,z0:12.4,z1:16.4,doorA:18.85,doorB:20.03};
// Uppmätta yttermått för prototyper inklusive tak, veranda och tillbyggnader.
export const DETAILED_BUILDINGS={
 'cottage-3':{x0:-.36,x1:10.33,z0:-.38,z1:6.71,h:5.11,doorX:3.75,sign:1},
 'cottage-4':{x0:-2.84,x1:12.06,z0:-.38,z1:8.33,h:7.62,doorX:4.55,sign:1},
 'cottage-5':{x0:-.38,x1:11.28,z0:-.36,z1:8.34,h:7.09,doorX:4.60,sign:1},
 'warehouse-1':{x0:0,x1:13,z0:0,z1:10,h:6.4,doorX:6.5,sign:-1},
 'warehouse-2':{x0:0,x1:14,z0:0,z1:11,h:7.8,doorX:7,doorZ:5.5,axis:'x',sign:-1},
 'small-office':{x0:0,x1:11,z0:0,z1:6.8,h:6.6,doorX:5.35,sign:-1},
 'tall-office':{x0:0,x1:11,z0:0,z1:7.4,h:17,doorX:5.35,sign:1},
 'farmhouse':{x0:0,x1:7,z0:0,z1:6,h:5.3,doorX:3.50,sign:-1},
 'barn':{x0:0,x1:10,z0:0,z1:9,h:6.8,doorX:5,sign:-1},
 'country-pub':{x0:0,x1:7.4,z0:0,z1:6.1,h:4.2,doorX:3.70,sign:-1},
 'factory':{x0:0,x1:23,z0:0,z1:13.5,h:8.55,doorX:18.05,sign:-1},
 'robotics-lab':{x0:1.5,x1:20.5,z0:2.5,z1:16.5,h:7.45,doorX:8.15,sign:-1},
 'hotel':{x0:-.44,x1:15.44,z0:-.50,z1:13.04,h:11.24,doorX:7.50,sign:1}
};
export function detailedOrigin(b){const s=DETAILED_BUILDINGS[b.id];return s?{x:b.x-(s.x0+s.x1)/2,z:b.z-(s.z0+s.z1)/2}:null;}
// Blockout: mått i spelmeter. Separata tomter, med plats för trädgårdar och parkering.
export function neighborhoodLayout(max) {
  const east=max.x1, south=max.z1, north=max.z0, left=max.x0;
  const gateRoad=max.base.z1+2.6, junction=east+12, cross=south+20;
  const rear=cross+28, west=left-18, half=2.2;
  const roads=[
    {x0:max.pathX-max.pathWidth/2,x1:east+66,z0:gateRoad-half,z1:gateRoad+half},
    {x0:junction-half,x1:junction+half,z0:north-17,z1:cross+half},
    {x0:west-half,x1:east+66,z0:cross-half,z1:cross+half},
    {x0:west-half,x1:west+half,z0:cross-half,z1:rear+half},
    {x0:west-half,x1:east+24,z0:rear-half,z1:rear+half}
  ];
  // Tomter mellan 224 och 588 m², samtliga mindre än spelaren redan från start.
  const lots=[
    {id:'cottage-1',type:'home',x:left+1.5,z:cross-9.6,w:16,d:14},
    {id:'cottage-2',type:'home',x:left+20.7,z:cross+11.1,w:15,d:17},
    {id:'cottage-3',type:'home',x:left+58.7,z:cross+14.6,w:15,d:17},
    {id:'cottage-4',type:'home',x:east+26.5,z:gateRoad-11.9,w:16.5,d:16},
    {id:'cottage-5',type:'home',x:east+25.5,z:gateRoad+13.1,w:17,d:18},
    {id:'hotel',type:'hotel',x:left-1.3,z:cross+13.6,w:24,d:19},
    {id:'farm',type:'farm',x:left+4.7,z:rear+12.6,w:27,d:20},
    {id:'warehouse-1',type:'warehouse',x:left+40.7,z:rear+12.6,w:23,d:19},
    {id:'warehouse-2',type:'warehouse',x:east+25.5,z:gateRoad-33.4,w:21,d:18},
    {id:'small-office',type:'office',x:left+39.7,z:cross+13.6,w:19,d:19},
    {id:'tall-office',type:'office',x:east+49.5,z:gateRoad-14.9,w:22,d:22},
    {id:'factory',type:'factory',x:east+51.25,z:gateRoad+13.5,w:27.5,d:19},
    {id:'robotics-lab',type:'lab',x:east+42,z:cross+15.6,w:22.8,d:25.8},
    {id:'vegetable-farm',type:'vegetables',x:west-16.5,z:cross+13.5,w:27,d:20},
    {id:'country-pub',type:'pub',x:east+16,z:rear+12,w:14,d:16}
  ];
  const byId=Object.fromEntries(lots.map(l=>[l.id,l]));
  const house=(id,name,type,w,d,h,dx=0,dz=0,lot=id)=>{
    const l=byId[lot];return {id,name,type,w,d,h,x:l.x+dx,z:l.z+dz,lot};
  };
  const buildings=[
    house('cottage-1','Home 1','home',6.5,6.2,5.1,-.9,-1.2),
    house('cottage-2','Home 2','home',7.5,6.2,5.75,1,1.3),
    house('cottage-3','Home 3','home',6.5,6.2,6.4,0,1.25),
    house('cottage-4','Home 4','home',7.5,6.2,5.1,0,-1.2),
    house('cottage-5','Home 5','home',6.5,6.2,5.75,0,1.0),
    house('hotel','Hotel','hotel',15,10,13,0,0.5),
    house('farmhouse','Farmhouse','farm',7,6,5.3,-7,-3,'farm'),
    house('barn','Barn','farm',10,9,6.8,6,-1,'farm'),
    house('warehouse-1','Warehouse 1','warehouse',13,10,6.4,1,2.0),
    house('warehouse-2','Warehouse 2','warehouse',14,11,7.8,1,0),
    house('small-office','Office','office',11,6.8,6.6,-.8,1.5),
    house('tall-office','Office tower','office',11,7.4,17,1,-1.6),
    house('factory','Millhaven Manufacturing','factory',15,10,7,0,1.3),
    house('robotics-lab','Obsidian Applied Science','lab',19,14,7.45,0,2.9),
    house('vegetable-greenhouse','Vegetable farm','greenhouse',7,13,3.8,7.5,0,'vegetable-farm'),
    house('country-pub','Country Pub','pub',7.4,6.1,4.2,0,1.3)
  ];
  for(const b of buildings){const m=DETAILED_BUILDINGS[b.id];if(m){b.w=m.x1-m.x0;b.d=m.z1-m.z0;b.h=m.h;b.frontSign=m.sign;b.frontAxis=m.axis||'z';b.entryX=detailedOrigin(b).x+m.doorX;if(m.axis==='x')b.entryZ=detailedOrigin(b).z+m.doorZ;}}
  return {roads,lots,buildings,gateRoad,junction,cross,rear,west};
}
export function footprint({x,z,w,d}) {return {x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2};}
export function overlaps(a,b,margin=0) {return a.x0<b.x1+margin&&a.x1>b.x0-margin&&a.z0<b.z1+margin&&a.z1>b.z0-margin;}
export function containsRect(a,b,margin=0) {return a.x0+margin<=b.x0&&a.x1-margin>=b.x1&&a.z0+margin<=b.z0&&a.z1-margin>=b.z1;}
