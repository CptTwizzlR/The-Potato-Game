import {footprint,overlaps,containsRect,neighborhoodLayout} from './neighborhood-layout.js';

// Allt här är tillfälliga rektanglar i samma mått som byggnadsvolymerna.
// Inga funktionella NPC:er eller trafiksystem; bara en test av områdets struktur.
export function neighborhoodLifeLayout(max, plan=neighborhoodLayout(max)) {
  const structures=plan.buildings.map(footprint), occupied=[...max.rects,...structures,...plan.roads];
  const surfaces=[], objects=[];
  const surface=(type,x,z,w,d,color)=>{
    const f=footprint({x,z,w,d});
    if(occupied.some(r=>overlaps(r,f,.08))||surfaces.some(s=>overlaps(footprint(s),f,.08)))return null;
    const s={type,x,z,w,d,color};surfaces.push(s);return s;
  };
  const clear=(x,z,w,d,margin=.15)=>!occupied.some(r=>overlaps(r,footprint({x,z,w,d}),margin))&&!objects.some(o=>overlaps(footprint(o),footprint({x,z,w,d}),margin));
  const object=(type,x,z,w,d,h,color)=>{if(!clear(x,z,w,d))return null;const p={type,x,z,w,d,h,color};objects.push(p);return p;};
  const park=surface('green',max.pathX+8.5,plan.cross-12,13.4,7.5,0x557c3a);
  if(park){
    object('tree',park.x-3.6,park.z-1.1,2.1,2.1,4,0x386731);
    object('tree',park.x+3.4,park.z+1.25,2.5,2.5,4.4,0x5c8636);
    object('bench',park.x,park.z-.6,1.9,.55,.55,0x9a7047);
    object('flower',park.x-1.2,park.z+1.4,1.8,.65,.25,0xc17b90);
    object('flower',park.x+1.1,park.z+1.4,1.5,.65,.25,0xe2be55);
  }
  // Långsmal grönyta mot bostadsgatan; ligger efter den maximala odlingsytan.
  const verge=surface('green',max.pathX+1.5,plan.cross-3.6,15.0,1.9,0x597c3c);
  if(verge){
    for(let i=0;i<5;i++){
      const x=verge.x-7.5+i*3.75;
      if(i===0||i===4)object('tree',x,verge.z,1.6,1.6,3.55,0x4f7735);
      else object('hedge',x,verge.z,2.4,.65,.63,0x3c652e);
    }
  }
  // Ett litet fält åt granngården, inte spelarens odlingsmark.
  const farm=plan.buildings.find(b=>b.id==='farmhouse');
  const field=surface('field',farm.x+6.5,plan.rear+19.0,20.5,4.8,0x86613f);
  if(field)for(let i=0;i<6;i++)object('crop',field.x-5.4+i*2.15,field.z,.6,field.d-.4,.26,0x597f35);

  // Vägarna möter uppfarter på ett naturligt sätt. Välj kortaste raka förbindelsen.
  for(const [i,b] of plan.buildings.entries()){
    const f=footprint(b), lot=footprint(plan.lots.find(l=>l.id===b.lot)), links=[];
    const entryX=b.entryX??(b.id==='cottage-2'?b.x-1.65:b.x);
    const entryZ=b.entryZ??b.z;
    const width=b.id==='robotics-lab'?4.0:['warehouse','factory','greenhouse'].includes(b.type)?2.35:['office','hotel','lab'].includes(b.type)?1.65:1.15;
    for(const [roadIndex,r] of plan.roads.entries()){
      if(entryX-width/2>=r.x0&&entryX+width/2<=r.x1){
        if(f.z0>r.z1+.12)links.push({x:entryX,z:(f.z0+r.z1)/2,w:width,d:f.z0-r.z1,axis:'z',sign:-1,roadIndex});
        if(f.z1<r.z0-.12)links.push({x:entryX,z:(f.z1+r.z0)/2,w:width,d:r.z0-f.z1,axis:'z',sign:1,roadIndex});
      }
      if(entryZ-width/2>=r.z0&&entryZ+width/2<=r.z1){
        if(f.x0>r.x1+.12)links.push({x:(f.x0+r.x1)/2,z:entryZ,w:f.x0-r.x1,d:width,axis:'x',sign:-1,roadIndex});
        if(f.x1<r.x0-.12)links.push({x:(f.x1+r.x0)/2,z:entryZ,w:r.x0-f.x1,d:width,axis:'x',sign:1,roadIndex});
      }
    }
    if(b.frontSign)for(let k=links.length-1;k>=0;k--)if(links[k].axis!==(b.frontAxis||'z')||links[k].sign!==b.frontSign)links.splice(k,1);
    links.sort((a,c)=>(a.axis==='x'?a.w:a.d)-(c.axis==='x'?c.w:c.d));
    let chosen=null;
    for(const l of links){
      const f=footprint(l);
      if(occupied.some(r=>overlaps(r,f,-1e-6))||surfaces.some(s=>overlaps(footprint(s),f,.03)))continue;
      surfaces.push({...l,buildingId:b.id,type:'driveway',color:['warehouse','factory','lab'].includes(b.type)?0x777e7a:0xb6a58e});chosen=l;break;
    }
    // Stålfabriken får en separat körbar lastinfart och en personalinfart.
    if(b.id==='factory'&&chosen?.axis==='z'&&chosen.sign===-1){
      const road=plan.roads[chosen.roadIndex],x=f.x0+2.60,l={x,z:(f.z0+road.z1)/2,w:4.20,d:f.z0-road.z1,axis:'z',sign:-1,roadIndex:chosen.roadIndex};
      if(!occupied.some(r=>overlaps(r,footprint(l),-1e-6))&&!surfaces.some(s=>overlaps(footprint(s),footprint(l),.03)))surfaces.push({...l,buildingId:b.id,type:'driveway',color:0x777e7a});
    }
    // Obsidian: fyra markerade bilplatser och en gemensam körbar gårdsplan innanför gallret.
    if(b.id==='robotics-lab'&&chosen?.axis==='z'&&chosen.sign===-1){
      const x0=chosen.x+chosen.w/2,x1=lot.x1-1.10,z0=lot.z0+1.15,z1=f.z0-.32;
      const apron={type:'parking',buildingId:b.id,x:(x0+x1)/2,z:(z0+z1)/2,w:x1-x0,d:z1-z0,color:0x777e7a};
      surfaces.push(apron);
      const bayWidth=2.40,bayDepth=4.05,first=x0+.20+bayWidth/2,bayZ=z1-bayDepth/2;
      for(let j=0;j<4;j++){
        const x=first+j*bayWidth;
        const car=object('car',x,bayZ,1.67,3.55,1.34,[0x48565e,0x89969b,0x354653,0x656969][j]);
        if(car)Object.assign(car,{lotId:b.id,detail:true});
        surfaces.push({type:'parking-mark',x:x-bayWidth/2,z:bayZ,w:.075,d:bayDepth,color:0xd9d8bd});
        if(j===3)surfaces.push({type:'parking-mark',x:x+bayWidth/2,z:bayZ,w:.075,d:bayDepth,color:0xd9d8bd});
      }
    }
    // Små gröna tomtytor, olika sidor och indragna från gatan.
    if(b.type==='home'||b.type==='farm'||b.type==='hotel'||b.type==='pub'){
      const corners=[
        {x:b.x-b.w/2-3.1,z:b.z,w:5.0,d:5.2},{x:b.x+b.w/2+3.1,z:b.z,w:5.0,d:5.2},
        {x:b.x,z:b.z-b.d/2-2.65,w:5.8,d:4.2},{x:b.x,z:b.z+b.d/2+2.65,w:5.8,d:4.2}
      ];
      for(const q of i%2?[...corners].reverse():corners){
        if(!containsRect(lot,footprint(q)))continue;
        const lawn=surface('garden',q.x,q.z,q.w,q.d,i%2?0x648944:0x72974a);
        if(!lawn)continue;
        object('tree',q.x+.35,q.z-.4,1.6,1.6,3.2+i%3*.45,i%2?0x47702e:0x668d38);
        object('hedge',q.x,q.z+q.d/2-.3,q.w-.25,.45,.72,0x355d2d);
        object('flower',q.x-.55,q.z+.42,.65,.5,.28,i%2?0xb8707b:0xe4c45a);
        break;
      }
    }
    // Parkeringsplatser och lastytor; medvetet enkla block i skissfasen.
    if(chosen && b.id!=='factory' && b.id!=='robotics-lab' && (['warehouse','factory','office','hotel','lab'].includes(b.type)||i%2===0)){
      const q=chosen.axis==='z'?[{x:chosen.x+3.6,z:chosen.z},{x:chosen.x-3.6,z:chosen.z}]:[{x:chosen.x,z:chosen.z+3.6},{x:chosen.x,z:chosen.z-3.6}];
      for(const c of q){
        const lot=surface('parking',c.x,c.z,chosen.axis==='z'?4.8:3.1,chosen.axis==='z'?3.1:4.8,0x8c9188);
        if(!lot)continue;
        lot.buildingId=b.id;
        for(let j=0;j<2;j++){
          const x=c.x+(chosen.axis==='z'?(j?1.1:-1.1):0),z=c.z+(chosen.axis==='x'?(j?1.2:-1.2):0);
          // Bilar och leveranslådor som rektangulära volymer.
          if(['warehouse','factory'].includes(b.type))object('crate',x,z,.9,.9,.95,0xb38a5b);
          else object('car',x,z,chosen.axis==='z'?1.55:2.8,chosen.axis==='z'?2.8:1.55,1.35,[0x9a5743,0x58728f,0x868c65][(i+j)%3]);
        }
        break;
      }
    }
  }
  // Gårdens olika grönsaksbäddar har egen jord och olika gröna skissvolymer.
  const veg=plan.lots.find(l=>l.id==='vegetable-farm');
  for(const [j,z] of [-4.6,4.6].entries()){
    const bed=surface('vegetable-field',veg.x-4.9,veg.z+z,13.2,7.9,0x76513a);
    if(bed)for(let i=0;i<6;i++)object('crop',bed.x-5.3+i*2.12,bed.z,.82,bed.d-.55,.30,[0x58874b,0x8db353,0x367342][(i+j)%3]);
  }
  // Några större parkeringsblock i de lediga ytorna mellan huvudgatorna.
  const premises=id=>plan.lots.find(l=>l.id===id);
  const tower=premises('tall-office'),hotel=premises('hotel'),warehouse=premises('warehouse-2');
  const lots=[
    {x:tower.x-4.8,z:tower.z+8.0,w:8.0,d:4.2},
    {x:hotel.x+5.0,z:hotel.z-6.6,w:8.0,d:4.6},
    {x:warehouse.x-7.5,z:warehouse.z-5.8,w:4.8,d:4.8}
  ];
  for(const [i,p] of lots.entries()){
    if(!surface('parking',p.x,p.z,p.w,p.d,0x899083))continue;
    for(const [j,dx] of [-2.4,0,2.4].entries())object(i===2?'crate':'car',p.x+dx,p.z,1.45,2.75,1.25,[0x9a5743,0x58728f,0x868c65][j]);
  }
  // Först några större träd vid bakre delen, sedan lägre grönska längs vägar.
  let seed=9034;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<110;i++){
    const x=max.x0-9+rand()*(max.x1-max.x0+69),z=max.z0-9+rand()*(max.z1-max.z0+70);
    if(containsRect(footprint(plan.lots.find(l=>l.id==='robotics-lab')),footprint({x,z,w:2.5,d:2.5})))continue;
    if(surfaces.some(s=>overlaps(footprint(s),footprint({x,z,w:2.5,d:2.5}),.45)))continue;
    if(i%3===0){const w=1.7+rand()*.95;object('tree',x,z,w,w,3.1+rand()*2.2,[0x41652d,0x587b39,0x718e43][i%3]);}
    else if(i%3===1)object('hedge',x,z,1.8,.8,.75,0x456f32);
    else object('flower',x,z,.8,.65,.19,[0xd6ac40,0xb47c8c,0xf2e5ad][i%3]);
  }
  // Små människor som volymmarkörer vid entréer, inte aktiva NPC:er.
  for(const [i,s] of surfaces.filter(s=>s.type==='driveway').slice(0,8).entries()){
    const x=s.x+(s.axis==='z'?s.w/2+.5:0),z=s.z+(s.axis==='x'?s.d/2+.5:0);
    object('person',x,z,.42,.3,1.68,[0x9d6947,0x537188,0x826341][i%3]);
  }
  // Tomtgränser i enkla rektangulära volymer. Öppningar följer
  // de verkliga uppfarterna och parkeringsytorna, inte godtyckliga glipor.
  const boundaries=[];
  const styles={
    'cottage-1':{type:'plot-hedge',h:1.04,t:.70,color:0x385c30},
    'cottage-2':{type:'plot-fence',h:.88,t:.20,color:0xd9ccb0},
    'cottage-3':{type:'plot-hedge',h:1.18,t:.78,color:0x466c31},
    'cottage-4':{type:'plot-fence',h:.95,t:.22,color:0x936b49},
    'cottage-5':{type:'plot-hedge',h:.90,t:.65,color:0x50723a},
    'farm':{type:'plot-fence',h:.99,t:.24,color:0x936e4d},
    'vegetable-farm':{type:'plot-fence',h:.88,t:.22,color:0x9c8060},
    'warehouse-2':{type:'plot-fence',h:1.15,t:.22,color:0x707c73},
    'robotics-lab':{type:'plot-fence',h:2.85,t:.12,color:0x39464d},
    'factory':{type:'plot-fence',h:1.85,t:.12,color:0x65706b},
  };
  const accesses=surfaces.filter(s=>s.type==='driveway'||s.type==='parking').map(footprint);
  for(const l of plan.lots){
    const style=styles[l.id];if(!style)continue;
    const r=footprint(l),inset=.45,t=style.t;
    const x0=r.x0+inset,x1=r.x1-inset,z0=r.z0+inset,z1=r.z1-inset;
    for(const [axis,fixed,start,end] of [
      ['x',z0,x0-t/2,x1+t/2],['x',z1,x0-t/2,x1+t/2],
      ['z',x0,z0+t/2,z1-t/2],['z',x1,z0+t/2,z1-t/2],
    ]){
      const cross=axis==='x'?'z':'x';
      let spans=[[start,end]];
      // Håll minst en halv meters marginal på båda sidor om infarten.
      for(const a of accesses){
        if(fixed+t/2<a[cross+'0']-.5||fixed-t/2>a[cross+'1']+.5)continue;
        const lo=a[axis+'0']-.5,hi=a[axis+'1']+.5;
        spans=spans.flatMap(([p,q])=>lo>=q||hi<=p?[[p,q]]:[[p,Math.max(p,lo)],[Math.min(q,hi),q]].filter(([u,v])=>v-u>.25));
      }
      for(const [p,q] of spans){
        const mid=(p+q)/2;
        boundaries.push({...style,lotId:l.id,x:axis==='x'?mid:fixed,z:axis==='x'?fixed:mid,w:axis==='x'?q-p:t,d:axis==='z'?q-p:t});
      }
    }
  }
  // Träd och mindre dekorationsblock får inte hamna mitt i tomtgränsen.
  return {surfaces,objects:objects.filter(o=>!boundaries.some(b=>overlaps(footprint(b),footprint(o),.10))),boundaries};
}
