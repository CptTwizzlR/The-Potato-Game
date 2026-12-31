import * as THREE from 'three';
import {cottageMaterial,cottageFurniture} from './neighborhood-home1-finish.js';
import {home1Space as space} from './neighborhood-home12-space.js';

// Home 1: snickarens timmerstuga, 6,5 × 6,2 m, ett plan med öppet tak och loft.
// Lokalt z=6,2 är entrésidan (gaveln mot gatan). Verandan når 1,2 m framför huset.
export const HOME1={w:6.5,d:6.2,h:5.1,wall:.22,ground:.16,eaves:2.9,ceiling:2.33,loft:2.45,backWall:2.75,
  doorX:3.25,door:[2.79,3.71],porch:1.2,shed:{x0:space.shed.x0,z0:.25,z1:3.35}};
export const HOME1_OPENINGS=[
  {side:'front',start:1.00,end:2.15,bottom:.95,top:2.10,kind:'window',box:true},
  {side:'front',start:2.79,end:3.71,bottom:.16,top:2.22,kind:'door'},
  {side:'front',start:4.35,end:5.50,bottom:.95,top:2.10,kind:'window',box:true},
  {side:'front',start:2.80,end:3.70,bottom:3.20,top:4.05,kind:'window'},
  {side:'back',start:1.15,end:2.35,bottom:1.05,top:2.05,kind:'window'},
  {side:'back',start:4.95,end:5.60,bottom:1.40,top:2.05,kind:'window'},
  {side:'back',start:2.90,end:3.60,bottom:3.25,top:3.95,kind:'window'},
  {side:'left',start:3.90,end:5.15,bottom:1.15,top:2.10,kind:'window'}
];
const RIDGE=HOME1.h-.09, SLOPE=(RIDGE-HOME1.eaves)/(HOME1.w/2);
// Takets undersida i lokala meter; används även av kameran.
export const home1Roof=x=>RIDGE-SLOPE*Math.abs(x-HOME1.w/2);
const paint=hex=>new THREE.Color(hex).convertSRGBToLinear();
const C={logs:[0xb5834f,0xad7a48,0xbd8c58,0xa87545],end:0xd9b27c,plaster:0xe9dcc0,frame:0x3f6257,sill:0x35534a,stone:[0x8f8c83,0x9d998d,0x7f7e78,0xa8a294],
  mortar:0x77746c,oak:0x9a6f45,pine:0xc79c66,dark:0x5b432f,iron:0x33383a,steel:0xaeb4b3,cream:0xefe3c8,brass:0xc2a05a,
  slate:[0x55646d,0x5f6f77,0x4d5b64,0x68777c],moss:0x71804f,linen:0xe6dcc6,mustard:0xc99a3f,rust:0xa8563a,sage:0x8ea284};

export function buildHome1(parent,position={x:0,y:0,z:0},rotation=0,{finish=true}={}){
  const root=new THREE.Group();root.name='Home 1 · log cottage';
  root.position.set(position.x,position.y,position.z);root.rotation.y=rotation;parent.add(root);
  const {w,d,wall:T,ground,eaves,ceiling,loft,backWall,shed}=HOME1, groups={}, batches=new Map(), tmp=new THREE.Object3D(), assetParts=[];
  const geo={box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(1,1,1,finish?20:12)};
  const group=name=>{if(!groups[name]){groups[name]=new THREE.Group();groups[name].name=name;root.add(groups[name]);}return groups[name];};
  function add(shape,g,color,x,y,z,W,H,D,rx=0,ry=0,rz=0,{alpha=1,glow=0}={}){
    if(W<=0||H<=0||D<=0)return;
    const k=[shape,g,color,alpha,glow].join('|');
    if(!batches.has(k))batches.set(k,{shape,g,color,alpha,glow,m:[]});
    tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(W,H,D);tmp.updateMatrix();batches.get(k).m.push(tmp.matrix.clone());
  }
  const box=(...a)=>add('box',...a);
  const block=(g,c,x,y,z,W,H,D)=>box(g,c,x+W/2,y+H/2,z+D/2,W,H,D);
  // Cylindrar längs respektive axel: r = radie, l = längd.
  const cylX=(g,c,x,y,z,r,l)=>add('cyl',g,c,x,y,z,r,l,r,0,0,Math.PI/2);
  const cylY=(g,c,x,y,z,r,l,o)=>add('cyl',g,c,x,y,z,r,l,r,0,0,0,o);
  const cylZ=(g,c,x,y,z,r,l)=>add('cyl',g,c,x,y,z,r,l,r,Math.PI/2,0,0);
  let seed=71;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];

  // ---- Grund, golv och veranda ----
  block('base',C.mortar,.03,-.35,.03,w-.06,.44,d-.06);
  const stones=(g,axis,fixed,a,b,y0,y1,t)=>{
    for(let y=y0;y<y1-.02;){
      const H=Math.min(y1-y,.15+rand()*.05);
      for(let u=a;u<b-.02;){
        const L=Math.min(b-u,.26+rand()*.26),D=t+rand()*.05;
        axis==='x'?box(g,pick(C.stone),u+L/2,y+H/2,fixed,L-.02,H-.018,D):box(g,pick(C.stone),fixed,y+H/2,u+L/2,D,H-.018,L-.02);
        u+=L;
      }
      y+=H;
    }
  };
  for(const z of [0,d])stones('base','x',z,-.06,w+.06,-.32,.17,.20);
  for(const x of [0,w])stones('base','z',x,0,d,-.32,.17,.20);
  block('floor',C.pine,T,ground-.05,T,w-2*T,.05,d-2*T);
  for(let x=T+.2;x<w-T-.04;x+=.21)box('floor',0x9c7548,x,ground+.002,d/2,.009,.004,d-2*T);
  const pz=d+HOME1.porch;
  block('porch',C.dark,.1,-.30,d+.06,w-.2,.38,HOME1.porch-.12);
  for(let i=0;i<9;i++)block('porch',i%2?0xa9835a:0xb18b60,.02,.09,d+.10+i*.122,w-.04,.07,.114);
  block('porch',0x9d998d,2.50,-.20,pz,1.50,.28,.36);

  // ---- Timmerväggar: riktiga hål för fönster och dörr ----
  const sides={front:{len:w,axis:'x',at:d,sign:1},back:{len:w,axis:'x',at:0,sign:-1},left:{len:d,axis:'z',at:0,sign:-1},right:{len:d,axis:'z',at:w,sign:1}};
  const face=(g,c,side,u,y,W,H,D,off=0,o)=>{
    const s=sides[side],p=s.at+s.sign*off;
    s.axis==='x'?box(g,c,u,y,p,W,H,D,0,0,0,o):box(g,c,p,y,u,D,H,W,0,0,0,o);
  };
  const spans=(a,b,holes)=>{
    let r=[[a,b]];
    for(const o of holes)r=r.flatMap(([p,q])=>o.end<=p||o.start>=q?[[p,q]]:[[p,o.start],[o.end,q]].filter(([u,v])=>v-u>.001));
    return r;
  };
  const R=.135,STEP=.25;
  for(const [side,s] of Object.entries(sides)){
    const g='wall-'+side,open=HOME1_OPENINGS.filter(o=>o.side===side),gable=s.axis==='x';
    const top=gable?RIDGE-.03:eaves;
    const width=y=>y<=eaves?[0,s.len]:[w/2-(RIDGE-y)/SLOPE,w/2+(RIDGE-y)/SLOPE];
    // Innerväggens kärna i tunna skikt, så att gavlarna följer taket.
    const cuts=[...new Set([ground,eaves,top,...open.flatMap(o=>[o.bottom,o.top])])].filter(y=>y<=top).sort((a,b)=>a-b);
    for(let i=0;i<cuts.length-1;i++){
      const n=cuts[i]>=eaves?Math.ceil((cuts[i+1]-cuts[i])/.065):1,h=(cuts[i+1]-cuts[i])/n;
      for(let j=0;j<n;j++){
        const y=cuts[i]+j*h,[a,b]=width(y);
        for(const [p,q] of spans(a,b,open.filter(o=>o.bottom<y+h/2&&o.top>y+h/2))){
          face(g,C.plaster,side,(p+q)/2,y+h/2,q-p,h,T,-T/2);face(g,C.logs[3],side,(p+q)/2,y+h/2,q-p,h,.03,.012);
        }
      }
    }
    // Rundtimmer. Långsidornas stockar ligger en halv stock högre, med knutar i hörnen.
    for(let y=ground+(gable?.10:.10+STEP/2),i=0;y<top-.05;y+=STEP,i++){
      if(!gable&&y>eaves)break;
      let [a,b]=width(y+(y>eaves-.1?R*.3:0));
      const knots=y<eaves-.05;
      if(knots){a-=.27;b+=.27;}
      if(b-a<.2)continue;
      for(const [p,q] of spans(a,b,open.filter(o=>o.bottom<y+R*.75&&o.top>y-R*.75))){
        const at=s.at-s.sign*.02,c=C.logs[(i*3+(gable?0:1))%4],m=(p+q)/2;
        gable?cylX(g,c,m,y,at,R,q-p):cylZ(g,c,at,y,m,R,q-p);
        if(knots)for(const [e,dir] of [[p,-1],[q,1]])if(e===a||e===b)
          gable?cylX(g,C.end,e+dir*.003,y,at,R*.86,.012):cylZ(g,C.end,at,y,e+dir*.003,R*.86,.012);
      }
    }
    for(const o of open){
      const U=(o.start+o.end)/2,Y=(o.bottom+o.top)/2,W=o.end-o.start,H=o.top-o.bottom,B=.10;
      for(const u of [o.start-B/2+.01,o.end+B/2-.01]){face(g,C.frame,side,u,Y,B,H+2*B,.17,.055);face(g,C.pine,side,u,Y,.08,H+.12,.03,-T-.01);}
      face(g,C.frame,side,U,o.top+B/2-.01,W+2*B+.06,B,.19,.06);
      face(g,C.pine,side,U,o.top+.03,W+.16,.08,.03,-T-.01);
      // Karmbrädor täcker stockarnas ändar i öppningen.
      for(const u of [o.start+.012,o.end-.012])face(g,C.pine,side,u,Y,.034,H,T+.13,-T/2+.065);
      face(g,C.pine,side,U,o.top-.012,W,.034,T+.13,-T/2+.065);
      if(o.kind==='door')continue;
      face(g,C.pine,side,U,o.bottom+.012,W,.034,T+.13,-T/2+.065);
      face(g,C.sill,side,U,o.bottom-.04,W+.28,.07,.24,.075);
      face(g,C.pine,side,U,o.bottom-.03,W+.16,.05,.16,-T-.05);
      face(g,0x86a6a8,side,U,Y,W,H,.02,-.06,{alpha:.42});
      face(g,C.cream,side,U,Y,.045,H,.05,-.03);
      if(H>.8)face(g,C.cream,side,U,Y+.16,W,.04,.05,-.03);
      for(const u of [o.start+.025,o.end-.025])face(g,C.cream,side,u,Y,.05,H,.05,-.03);
      for(const y of [o.bottom+.025,o.top-.025])face(g,C.cream,side,U,y,W,.05,.05,-.03);
      if(o.box){ // Blomlådor med lavendel och gula blommor
        face(g,C.oak,side,U,o.bottom-.20,W+.10,.22,.24,.24);
        for(let k=0;k<9;k++){
          const u=o.start+(k+.5)*W/9;
          face(g,k%2?0x5f7f46:0x73904f,side,u,o.bottom-.03,.13,.16+.05*(k%3),.19,.24);
          face(g,[0x8f7bb0,0xe7c25a,0xa892c4][k%3],side,u,o.bottom+.09+.03*(k%3),.075,.09,.09,.27);
        }
      }
      if(side==='left'||(side==='back'&&W>1))for(const [u,sx] of [[o.start-.26,-1],[o.end+.26,1]]){ // Fönsterluckor
        face(g,C.frame,side,u,Y,.32,H+.10,.045,.145);
        for(const y of [-.3,.3])face(g,C.sill,side,u,Y+y*H,.27,.07,.03,.175);
      }
    }
  }
  // Gröna plankdörren, med tittruta och järnbeslag.
  const [dx0,dx1]=HOME1.door,dw=dx1-dx0;
  for(let i=0;i<5;i++)block('door',i%2?0x456f62:0x3d6459,dx0+.02+i*(dw-.04)/5,ground+.02,d-.10,(dw-.04)/5-.008,2.02,.07);
  for(const y of [.55,1.75]){block('door',C.iron,dx0+.03,ground+y,d-.034,.62,.06,.015);block('door',C.iron,dx0+.03,ground+y,d-.112,.62,.06,.015);}
  for(const z of [d-.02,d-.115])box('door',0xe9cf8d,HOME1.doorX,ground+1.55,z,.26,.26,.015,0,0,Math.PI/4);
  for(const z of [d,d-.14])cylZ('door',C.brass,dx1-.12,ground+1.0,z,.04,.07);

  // ---- Tak: brant skiffer med mossa, framdraget över verandan ----
  const over=.42,z0=-.38,z1=pz+.18,run=w/2+over,ang=Math.atan(SLOPE),len=run/Math.cos(ang),L=z1-z0;
  for(const s of [-1,1]){
    const at=(t,lift)=>[w/2+s*(t*Math.cos(ang)+lift*Math.sin(ang)),RIDGE-t*Math.sin(ang)+lift*Math.cos(ang)],rz=-s*ang;
    let [x,y]=at(len/2,.05);
    box('roof',0xa98053,x,y,(z0+z1)/2,len,.08,L,0,0,rz);
    const rows=13,h=len/rows,cols=21,cw=L/cols;
    for(let j=0;j<rows;j++)for(let i=-1;i<cols;i++){
      const a=Math.max(0,i*cw+(j%2)*cw/2),b=Math.min(L,(i+1)*cw+(j%2)*cw/2);if(b-a<.03)continue;
      const mossy=rand()<.045+.10*(j/rows)**2;
      [x,y]=at((j+.5)*h,.115+rand()*.012);
      box('roof',mossy?C.moss:pick(C.slate),x,y,z0+(a+b)/2,h+.03,.035,b-a-.012,0,0,rz-s*.05);
    }
    // Vindskivor med liten överkorsning vid nocken samt takfot.
    for(const z of [z0-.02,z1+.02]){[x,y]=at(len/2-.10,.05);box('roof',C.frame,x,y,z,len+.32,.20,.06,0,0,rz);}
    [x,y]=at(len+.01,.05);box('roof',C.frame,x,y,(z0+z1)/2,.05,.15,L,0,0,rz);
    for(const z of [.9,2.72,4.15,5.55,pz-.12]){[x,y]=at(len/2-.12,-.06);box('beams',C.oak,x,y,z,len-.30,.13,.11,0,0,rz);}
  }
  box('roof',0x45525a,w/2,RIDGE+.165,(z0+z1)/2,.30,.06,L+.02);
  cylZ('beams',C.oak,w/2,RIDGE-.20,(z0+z1)/2,.09,L-.2);
  // Bindbjälkar över stora rummet.
  for(const z of [4.15,5.55])box('beams',C.oak,w/2,eaves-.12,z,w-.1,.16,.14);
  // Verandans stolpar, bjälke, räcke, bänk och lykta.
  for(const x of [.16,1.95,4.55,w-.16]){
    cylY('porch',C.logs[1],x,(eaves-.18+.16)/2+.02,pz-.12,.085,eaves-.34);
    for(const s of [-1,1])if(x+s*.3>0&&x+s*.3<w)box('porch',C.oak,x+s*.18,eaves-.42,pz-.12,.07,.46,.07,0,0,-s*.78);
  }
  cylX('porch',C.logs[0],w/2,eaves-.16,pz-.12,.10,w+.5);
  for(const [a,b] of [[.16,1.95],[4.55,w-.16]]){
    for(const y of [.45,.92])cylX('porch',C.oak,(a+b)/2,y,pz-.12,.035,b-a);
    for(let x=a+.22;x<b-.1;x+=.23)cylY('porch',C.pine,x,.68,pz-.12,.022,.47);
  }
  box('porch',C.oak,1.10,.60,d+.36,1.45,.06,.38);box('porch',C.oak,1.10,.88,d+.20,1.45,.24,.04);
  for(const x of [.48,1.72])box('porch',C.dark,x,.37,d+.36,.07,.42,.34);
  box('porch',C.mustard,.62,.72,d+.30,.34,.30,.13,-.25);
  box('porch',C.iron,3.98,1.98,d+.22,.05,.05,.24);box('porch',C.iron,3.98,1.90,d+.32,.17,.04,.17);
  box('porch',0xffd890,3.98,1.77,d+.32,.12,.21,.12,0,0,0,{glow:.65});box('porch',C.iron,3.98,1.65,d+.32,.16,.03,.16);
  // Vedtrave och stövlar på andra sidan entrén.
  function firewood(g,x0,x1,z,depth,y0,rows){
    for(let j=0;j<rows;j++)for(let i=0;;i++){
      const r=.062+rand()*.012,x=x0+.07+(j%2)*.07+i*.142;if(x>x1-.06)break;
      cylZ(g,pick(C.logs),x,y0+.07+j*.124,z,r,depth);cylZ(g,C.end,x,y0+.07+j*.124,z,r*.85,depth+.012);
    }
  }
  firewood('porch',4.75,6.15,d+.32,.34,.16,5);
  for(const x of [4.22,4.38]){box('porch',C.dark,x,.30,d+.24,.10,.28,.12);box('porch',C.dark,x,.20,d+.30,.10,.09,.24);}

  // ---- Murad skorsten på högra gaveln/långsidan ----
  block('chimney',C.mortar,w+.03,-.35,3.85,.55,2.75,1.10);
  block('chimney',C.mortar,w+.03,2.3,4.05,.50,3.25,.70);
  const mason=(x,X,z,Z,y0,y1)=>{for(const u of [z,Z])stones('chimney','x',u,x,X,y0,y1,.07);stones('chimney','z',X,z,Z,y0,y1,.07);stones('chimney','z',x,z,Z,Math.max(y0,2.9),y1,.07);};
  mason(w+.03,w+.60,3.85,4.95,-.3,2.40);mason(w+.03,w+.55,4.05,4.75,2.40,5.55);
  box('chimney',0x8a867b,w+.29,5.60,4.40,.72,.10,.90);
  for(const z of [4.23,4.57]){cylY('chimney',C.rust,w+.29,5.76,z,.10,.24);cylY('chimney',0x2b2522,w+.29,5.885,z,.075,.012);}
  // Regntunna och krukor vid husets högra sida.
  cylY('garden',C.oak,w+.42,.42,1.0,.28,.86);for(const y of [.16,.66])cylY('garden',C.iron,w+.42,y,1.0,.287,.04);
  cylY('garden',0x5e8590,w+.42,.856,1.0,.25,.012);
  for(const [x,z,c] of [[.62,pz+.25,0x8f7bb0],[5.85,pz+.25,0xe7c25a]]){
    cylY('garden',C.rust,x,.12,z,.16,.30);
    for(let i=0;i<7;i++)box('garden',i%2?0x5f7f46:c,x+Math.sin(i*2.4)*.10,.36+.05*(i%3),z+Math.cos(i*2.4)*.10,.10,.17,.10,0,i,0);
  }

  if(finish){
    // Takfot, hängrännor och stuprör som ansluter till den befintliga regntunnan.
    const edgeX=w+.405,edgeY=home1Roof(edgeX)+.07;
    for(const x of [-.40,edgeX]){
      cylZ('roof',0x444b49,x,edgeY,d/2+.63,.055,d+HOME1.porch+.68);
      for(let z=.14;z<pz+.04;z+=.90)box('roof',0x33383a,x,edgeY+.02,z,.14,.08,.05);
      box('roof',0x3f6257,x,edgeY-.07,3.54,.085,.12,pz+.56);
    }
    const bend=(x,z,y,Y)=>{
      cylY('garden',C.iron,x,(y+Y)/2,z,.046,Y-y);
      for(const h of [y+.22,y+(Y-y)*.57])box('garden',C.iron,x-.02,h,z,.13,.06,.10);
    };
    bend(w+.19,1.0,.95,edgeY-.17);
    box('garden',C.iron,w+.30,edgeY-.12,1.0,.29,.085,.086,0,0,-.55);
    box('garden',C.iron,w+.29,.93,1.0,.27,.078,.075,0,0,-.25);
    bend(-.16,.19,.3,edgeY-.18);
    // Gavelbärning över verandans tvärbjälke.
    const Y=eaves-.16,Z=pz-.12,top=RIDGE-.15;
    box('porch',C.oak,w/2,(top+Y)/2,Z,.12,top-Y,.12);
    for(const ss of [-1,1]){
      const xx=w/2+ss*1.12,h=Y+.62;
      box('porch',C.oak,xx,h,Z,Math.hypot(2.24,1.24),.108,.125,0,0,-ss*Math.atan2(1.24,2.24));
    }
    // Trappans slitna sten nosas av en riktig trälist. Diskreta järnbeslag.
    box('porch',C.oak,3.25,.098,pz+.024,1.46,.045,.085);
    for(const y of [.57,1.77])for(const x of [2.91,3.18,3.39])cylZ('door',0x66696a,x,ground+y,d-.016,.014,.016);
    box('door',C.dark,3.58,ground+.91,d-.020,.085,.20,.027);
    cylZ('door',C.iron,3.58,ground+.90,d+.004,.025,.013);
    // Krukjord, blommande kvistar och en matta i den befintliga verandans entré.
    box('porch',0x5b432f,3.25,.167,d+.48,.74,.018,.48);
    for(let i=0;i<12;i++)box('porch',i%2?0xa9835a:0xb18b60,2.914+.061*i,.178,d+.48,.035,.005,.42);
    for(const [x,z] of [[.62,pz+.25],[5.85,pz+.25]])cylY('garden',0x5b432f,x,.274,z,.139,.021);
  }

  // ---- Snickarskjulet mot vänster vägg: hyvelbänk, motorsåg och ved ----
  const sx=shed.x0,sz=(shed.z0+shed.z1)/2,sd=shed.z1-shed.z0;
  for(const z of [shed.z0+.06,shed.z1-.06])box('shed',C.oak,sx+.08,1.00,z,.11,2.08,.11);
  box('shed',C.oak,sx+.08,2.03,sz,.11,.12,sd);
  const sang=Math.atan(space.shed.slope),slen=space.shed.roofLen,roofX=space.shed.roofCenter,roofY=space.shed.roofY;
  box('shed',0x8a6540,roofX,roofY,sz,slen,.06,sd+.34,0,0,sang);
  for(let j=0;j<6;j++)for(let i=0;i<9;i++){
    const t=(j+.5)*slen/6-slen/2,cw=(sd+.34)/9;
    box('shed',rand()<.12?C.moss:pick(C.slate),roofX+t*Math.cos(sang)-.02,roofY+.055+t*Math.sin(sang),shed.z0-.17+(i+.5)*cw,slen/6+.03,.03,cw-.012,0,0,sang+.05);
  }
  for(let i=0;i<12;i++)block('shed',i%2?0xa67c4e:0xb0875a,sx+.06+i*.149,-.05,shed.z0,.144,2.14+i*.043,.045); // bakre plankvägg
  // Hyvelbänk
  box('shed',C.pine,-.46,.86,1.10,.62,.08,1.45);for(const x of [-.70,-.24])for(const z of [.50,1.70])box('shed',C.oak,x,.41,z,.08,.84,.08);
  box('shed',C.oak,-.46,.25,1.10,.52,.04,1.30);
  box('shed',C.dark,-.72,.95,1.70,.14,.12,.24); // skruvstäd
  for(let i=0;i<4;i++)box('shed',C.pine,-.44,.30+i*.045,1.05,.32-.02*i,.04,1.1);
  // Verktygstavla på timmerväggen
  box('shed',C.dark,-.17,1.48,1.10,.03,.62,1.35);
  box('shed',C.steel,-.195,1.50,.62,.015,.13,.42);box('shed',C.oak,-.20,1.50,.87,.03,.14,.11); // handsåg
  for(const [z,c] of [[1.12,C.iron],[1.38,C.rust],[1.60,C.steel]]){box('shed',C.pine,-.20,1.42,z,.03,.34,.035);box('shed',c,-.20,1.60,z,.05,.07,.14);}
  // Motorsågen: egen grupp så att den senare kan bli en upptäckt.
  const sc='chainsaw';
  box(sc,0xd9652b,-.48,1.01,.82,.20,.18,.30);box(sc,0xe7ddc8,-.48,1.11,.80,.16,.04,.20);
  box(sc,C.iron,-.48,.96,.63,.13,.05,.14);box(sc,C.iron,-.48,1.10,.60,.05,.05,.16);box(sc,C.iron,-.48,1.03,.53,.05,.17,.04);
  box(sc,C.iron,-.48,1.18,.93,.24,.03,.03);for(const x of [-.59,-.37])box(sc,C.iron,x,1.10,.93,.03,.17,.03);
  box(sc,C.steel,-.42,.99,1.19,.016,.085,.46);box(sc,C.iron,-.42,1.037,1.19,.024,.016,.46);box(sc,C.iron,-.42,.943,1.19,.024,.016,.46);box(sc,C.iron,-.42,.99,1.42,.024,.09,.018);
  for(let i=0;i<8;i++)box(sc,C.steel,-.42,1.050,1.0+i*.055,.03,.014,.018);
  // Ved i skjulet, huggkubbe med yxa
  for(let j=0;j<8;j++)for(let i=0;i<8;i++){const r=.066,z=2.08+(j%2)*.07+i*.145;if(z>3.22)continue;cylX('shed',pick(C.logs),-.42,.08+j*.127,z,r,.42);cylX('shed',C.end,-.42,.08+j*.127,z,r*.85,.432);}
  cylY('shed',C.logs[3],-1.75,.17,3.75,.23,.46);cylY('shed',C.end,-1.75,.404,3.75,.215,.012);
  box('shed',C.pine,-1.75,.66,3.86,.035,.56,.04,.45);box('shed',C.steel,-1.75,.46,3.72,.03,.10,.18,.45);
  for(let i=0;i<4;i++)cylX('shed',pick(C.logs),-1.45+.1*(i%2),.04,4.15+i*.17,.065,.40);

  if(finish){
    // Smidda beslag på skjulets verktygsbänk och organiserad snickarverkstad.
    for(const z of [.48,1.69])box('shed',C.iron,-.72,.47,z,.12,.065,.09);
    cylZ('shed',C.iron,-.72,.96,1.73,.030,.304);
    cylX('shed',C.steel,-.81,.96,1.85,.019,.24);
    cylY('shed',C.brass,-.88,.96,1.85,.030,.05);
    for(let i=0;i<5;i++){
      const z=.54+i*.21;
      box('shed',C.iron,-.23,1.61,z,.04,.20,.027);
      box('shed',i%2?C.oak:C.rust,-.26,1.43,z,.075,.15,.044);
    }
    box('shed',C.oak,-.38,1.87,1.14,.36,.065,1.37);
    for(let i=0;i<5;i++)cylY('shed',i%2?C.iron:C.steel,-.41,1.94,.64+i*.23,.057,.12);
    for(let z=.44;z<3.25;z+=.55)box('shed',C.oak,roofX,roofY-.090,z,slen-.095,.085,.075,0,0,sang);
    // Bräder och beslag stannar innanför det befintliga skjulområdet.
    for(let i=0;i<4;i++)box('shed',C.pine,-.21,.23+.06*i,2.66,.25,.045,.88);
  }

  // ---- Interiör: stort rum, sovrum, badrum och loft ----
  function inner(axis,fixed,a,b,y1,doors=[],c=C.plaster){
    const put=(u,y,W,H,D,col)=>axis==='x'?box('interior',col,u,y,fixed,W,H,D):box('interior',col,fixed,y,u,D,H,W);
    for(const [p,q] of spans(a,b,doors))put((p+q)/2,(ground+y1)/2,q-p,y1-ground,.12,c);
    for(const o of doors){
      put((o.start+o.end)/2,(ground+2.03+y1)/2,o.end-o.start,y1-ground-2.03,.12,c);
      for(const u of [o.start,o.end])put(u,ground+1.02,.07,2.04,.17,C.pine);
      put((o.start+o.end)/2,ground+2.05,o.end-o.start+.14,.08,.17,C.pine);
    }
  }
  inner('x',backWall,T,w-T,ceiling,[{start:space.doors.bed[0],end:space.doors.bed[1]},{start:space.doors.bath[0],end:space.doors.bath[1]}]);
  inner('z',3.90,T,backWall-.06,ceiling);
  const F='furniture';
  function part(key,asset,x,z,scale,turn=0,tint=null){if(!finish)return F;assetParts.push({key,asset,x,z,scale,turn,tint});return key;}
  function table(x,z,W,D,h=.74,c=C.pine){
    const g=part('table-'+x+'-'+z,'Table',x,z,[W/1.30,h/.74,D/.72]);
    box(g,c,x,ground+h,z,W,.06,D);for(const i of [-1,1])for(const j of [-1,1])box(g,C.oak,x+i*(W/2-.07),ground+h/2,z+j*(D/2-.07),.07,h,.07);
  }
  function chair(x,z,turn,c=C.frame){
    const g=part('chair-'+x+'-'+z,'Chair',x,z,[.86,.94,.86],turn,C.frame);
    const p=(X,Z)=>[x+X*Math.cos(turn)+Z*Math.sin(turn),z-X*Math.sin(turn)+Z*Math.cos(turn)];
    const b=(X,y,Z,W,H,D)=>{const [a,e]=p(X,Z);box(g,c,a,ground+y,e,W,H,D,0,turn);};
    b(0,.44,0,.40,.05,.40);for(const X of [-.16,.16])for(const Z of [-.16,.16])b(X,.21,Z,.045,.42,.045);
    for(const X of [-.17,0,.17])b(X,.70,-.18,.05,.48,.035);b(0,.93,-.18,.42,.08,.045);
  }
  // Kök längs vänster vägg, vedspis i hörnet och diskho under fönstret.
  const k0=2.86;
  if(!finish)block(F,C.sage,T,ground,k0+.92,.56,.84,2.10);else block(F,C.dark,T,ground,k0+.92,.56,.10,2.10);
  if(!finish)block(F,C.oak,T,ground+.84,k0+.90,.61,.06,2.14);
  else{
    // Urfräst bänkskiva, den nedsänkta diskhon får en riktig öppning.
    block(F,C.oak,T,ground+.84,k0+.90,.61,.06,4.245-(k0+.90));
    block(F,C.oak,T,ground+.84,4.795,.61,.06,k0+3.04-4.795);
    block(F,C.oak,T,ground+.84,4.245,.10,.06,.55);
    block(F,C.oak,.72,ground+.84,4.245,.11,.06,.55);
  }
  if(finish){block(F,C.oak,T,ground+.78,k0+.92,.56,.06,4.245-(k0+.92));block(F,C.oak,T,ground+.78,4.795,.56,.06,k0+3.02-4.795);}
  if(!finish)for(let i=0;i<4;i++){box(F,0xa1b395,T+.57,ground+.45,k0+1.18+i*.525,.025,.66,.47);cylX(F,C.brass,T+.595,ground+.68,k0+1.33+i*.525,.02,.03);}
  if(!finish){box(F,0xe9e6dc,T+.30,ground+.90,4.52,.42,.03,.60);box(F,0xb9c2bf,T+.30,ground+.916,4.52,.32,.012,.48);
  cylY(F,C.brass,T+.08,ground+1.03,4.52,.018,.26);cylX(F,C.brass,T+.17,ground+1.15,4.52,.016,.18);}
  block(F,C.iron,T,ground,k0+.04,.62,.86,.84);block(F,0x4a5052,T-.01,ground+.86,k0+.02,.66,.04,.88);
  for(const z of [3.10,3.52])cylY(F,0x202426,T+.32,ground+.905,z,.13,.015);
  box(F,0x54595a,T+.63,ground+.52,3.32,.02,.34,.50);box(F,C.brass,T+.66,ground+.66,3.32,.025,.03,.36);
  box(F,0xff9a3c,T+.63,ground+.20,3.32,.02,.12,.34,0,0,0,{glow:.7});
  cylY(F,C.iron,T+.14,1.98,3.32,.075,1.95);
  cylY(F,C.iron,T+.32,ground+.935,3.52,.15,.05);for(let i=0;i<5;i++)box(F,0xdcb35c,T+.32+Math.sin(i*2.5)*.07,ground+.97,3.52+Math.cos(i*2.5)*.07,.07,.05,.06,0,i,0); // stekt potatis
  cylY(F,C.rust,T+.32,ground+.98,3.10,.10,.15);cylY(F,C.rust,T+.32,ground+1.07,3.10,.025,.04);
  block(F,C.oak,T,1.98,5.25,.24,.04,.72);for(let i=0;i<5;i++)cylY(F,[C.cream,C.mustard,C.rust,C.sage][i%4],T+.12,2.08,5.33+i*.14,.05,.16);
  if(finish){
    // Emaljerad diskho, köksredskap och kakelrader.
    for(let i=0;i<10;i++)for(let j=0;j<3;j++){
      const Z=4.0+i*.20,Y=1.105+j*.18,H=j===0?.085:.175;
      if(Z>3.80&&Z<5.25&&Y+H/2>1.15)continue;
      box(F,(i+j)%3===0?0x9fb3aa:0xdcd9c8,T+.012,Y,Z,.025,H,.195);
    }
    box(F,0x9a6f45,.51,ground+.96,5.51,.27,.022,.34,0,.05);
    for(let i=0;i<3;i++){cylY(F,C.cream,.45+i*.07,ground+1.02,5.66,.035,.10);box(F,C.dark,.43+i*.08,ground+1.01,5.53,.036,.13,.03);}
    for(const z of [3.1,3.54])cylY(F,C.iron,.79,ground+.77,z,.042,.041);
    for(const z of [3.30,3.52])box(F,C.iron,.81,ground+.46,z,.035,.045,.13);
  }
  // Låda med potatis vid köket
  block(F,C.pine,.92,ground,5.52,.52,.04,.40);
  for(const z of [5.52,5.895])block(F,C.pine,.92,ground,z,.52,.27,.025);for(const x of [.92,1.415])block(F,C.pine,x,ground,5.52,.025,.27,.40);
  for(let i=0;i<20;i++)box(F,pick([0xb98b52,0xc79a5d,0xa97c46]),1.00+(i%5)*.085,ground+.23+(i%3)*.03,5.59+Math.floor(i/5)*.085,.10,.08,.08,i,i*.7,0);
  // Matbord
  const dining=space.dining;
  box(F,C.rust,dining.x,ground+.008,dining.z,1.70,.014,1.62);box(F,C.cream,dining.x,ground+.017,dining.z,1.46,.006,1.38);box(F,0x9db09a,dining.x,ground+.022,dining.z,1.20,.006,1.12);
  table(dining.x,dining.z,dining.w,dining.d);for(const c of dining.chairs)chair(c.x,c.z,c.turn);
  cylY(F,C.cream,dining.x,ground+.81,dining.z,.15,.07);for(let i=0;i<4;i++)box(F,i%2?C.rust:0x91a350,dining.x+Math.sin(i*1.57)*.07,ground+.86,dining.z+Math.cos(i*1.57)*.07,.09,.09,.09,0,i,0);
  // Öppen spis i natursten
  const hx=w-T;
  const hearth=(z,Z,y,Y,D)=>{block(F,C.mortar,hx-D,y,z,D,Y-y,Z-z);stones(F,'z',hx-D,z,Z,y,Y,.05);};
  block(F,0x8a867b,hx-.92,ground,3.55,.92,.07,1.70);
  hearth(3.70,4.02,ground,1.40,.46);hearth(4.78,5.10,ground,1.40,.46);hearth(3.70,5.10,1.05,1.40,.46);
  block(F,0x2d2826,hx-.06,ground,4.02,.06,.95,.76);
  block(F,C.oak,hx-.58,1.40,3.58,.58,.10,1.64);
  block(F,C.mortar,hx-.32,1.5,3.95,.32,1.62,.90);stones(F,'z',hx-.32,3.95,4.85,1.5,3.10,.05);for(const z of [3.95,4.85])stones(F,'x',z,hx-.32,hx,1.5,3.10,.05);
  for(const [z,r] of [[4.25,.2],[4.40,-.25],[4.55,.1]])cylZ(F,C.dark,hx-.24,ground+.13+Math.abs(r)*.2,z,.05,.44);
  const flame=new THREE.Group();group(F).add(flame);
  const flames=[[0xff7a26,.13,.32],[0xffa83a,.10,.25],[0xffdf7e,.06,.17]].map(([c,r,h],i)=>{
    const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,7),new THREE.MeshBasicMaterial({color:paint(c)}));m.position.set(hx-.24-i*.03,ground+.20+h/2,4.40+(i-1)*.07);flame.add(m);return m;});
  for(let i=0;i<3;i++)cylY(F,C.cream,hx-.30,1.57+.02*i,3.72+i*.11,.03,.13+.04*i);
  box(F,C.dark,hx-.30,1.64,4.95,.10,.26,.20);box(F,C.cream,hx-.355,1.65,4.95,.01,.17,.14); // klocka
  // Fåtölj, gungstol och fårskinnsmatta vid elden
  box(F,0xc9bda3,4.86,ground+.012,4.40,1.15,.022,1.45);box(F,0xb35f42,4.86,ground+.026,4.40,.95,.008,1.22);
  const A=part('armchair','Sofa',4.84,5.58,[.57,1.04,1.02],Math.PI,0x5c7a70);
  block(A,0x5c7a70,4.42,ground+.10,5.20,.86,.32,.74);block(A,0x54716a,4.42,ground+.10,5.76,.86,.80,.20);
  for(const x of [4.34,5.18])block(A,0x54716a,x,ground+.10,5.18,.16,.52,.72);box(A,C.mustard,4.84,ground+.56,5.66,.40,.34,.13,.2);
  table(5.72,5.62,.42,.42,.50);cylY(F,C.brass,5.72,ground+.62,5.62,.05,.20);cylY(F,0xffe2a6,5.72,ground+.80,5.62,.13,.20,{glow:.55});
  block(F,C.oak,5.36,ground,2.83,.88,1.55,.26); // bokhylla mot badrumsväggen
  for(let j=0;j<4;j++){block(F,C.dark,5.40,ground+.08+j*.37,2.90,.80,.32,.20);for(let i=0;i<8;i++)block(F,pick([C.rust,C.mustard,C.frame,0x6b7f92,C.cream]),5.43+i*.092,ground+.08+j*.37,2.97,.072,.20+rand()*.09,.15);}
  // Sovrum
  const bed=space.bed,B=part('bed','BedDouble',bed.x,bed.z,[bed.w/1.63,.94,bed.d/2.07],bed.turn,C.rust);
  // Sängen vrids ett kvarts varv: hela fotänden är fri och ena långsidan
  // får nära 90 cm gångyta. Samma omvandling för reservmodellen.
  const bx=(c,x,y,z,W,H,D)=>box(B,c,bed.x+(z-1.26)*bed.d/2.07,y,bed.z-(x-1.10)*bed.w/1.64,W*bed.w/1.64,H,D*bed.d/2.07,0,bed.turn);
  const bb=(c,x,y,z,W,H,D)=>bx(c,x+W/2,y+H/2,z+D/2,W,H,D);
  bb(C.oak,.32,ground,.30,1.56,.34,2.0);bb(C.linen,.35,ground+.34,.33,1.50,.18,1.94);bb(C.oak,.28,ground,.24,1.64,1.05,.08);
  const quilt=[C.rust,C.mustard,C.sage,C.cream,0x6b7f92];for(let i=0;i<5;i++)for(let j=0;j<4;j++)bb(quilt[(i*2+j)%5],.33+i*.31,ground+.52,.94+j*.34,.306,.05,.335);
  for(const x of [.73,1.47])bx(0xf6efe0,x,ground+.58,.60,.60,.13,.38);
  const ns=space.nightstand;
  if(!finish)box(F,C.pine,ns.x,ground+.25,ns.z,ns.w,.50,ns.d,0,ns.turn);
  cylY(F,C.brass,ns.x,ground+(finish?.70:.58),ns.z,.04,.16);cylY(F,0xffe2a6,ns.x,ground+(finish?.86:.74),ns.z,.11,.17,{glow:.5});
  if(!finish){const wd=space.wardrobe;box(F,C.frame,wd.x,ground+.93,wd.z,wd.w,1.86,wd.d);for(let i=0;i<2;i++){box(F,0x4b7064,wd.x+(i-.5)*wd.w/2,ground+.93,wd.z+wd.d/2,wd.w/2-.025,1.70,.03);cylZ(F,C.brass,wd.x+(i-.5)*.10,ground+.95,wd.z+wd.d/2+.03,.02,.03);}}
  box(F,C.mustard,3.02,ground+.010,1.65,1.15,.018,.95);box(F,C.cream,3.02,ground+.020,1.65,.95,.006,.75);
  // Badrum med trätunna till badkar
  for(let x=4.0;x<6.2;x+=.32)for(let z=T;z<2.65;z+=.32)block(F,(Math.round(x/.32)+Math.round(z/.32))%2?0x9fb3aa:0xdcd9c8,x,ground+.001,z,Math.min(.31,w-T-x),.014,Math.min(.31,2.69-z));
  if(!finish){cylY(F,C.oak,5.62,ground+.34,.84,.56,.66);for(const y of [.14,.54])cylY(F,C.brass,5.62,ground+y,.84,.57,.04);cylY(F,0x8fb6bb,5.62,ground+.675,.84,.51,.01);
  block(F,C.cream,4.10,ground,.26,.42,.80,.20);box(F,C.cream,4.31,ground+.36,.70,.38,.12,.50);box(F,C.cream,4.31,ground+.16,.66,.24,.30,.34);box(F,C.oak,4.31,ground+.435,.70,.39,.03,.50);
  block(F,C.pine,5.76,ground,1.90,.52,.76,.62);cylY(F,C.cream,6.02,ground+.81,2.21,.19,.10);box(F,0x9fc0c0,w-T-.03,ground+1.40,2.21,.03,.60,.46);}
  // Loftet är synligt men stegen är uppdragen: plats för en framtida hemlighet.
  block('loft',C.pine,T,loft-.12,T,w-2*T,.12,backWall+.08-T);
  for(let x=.7;x<w-.4;x+=.85)box('loft',C.oak,x,loft-.17,backWall/2+.2,.10,.10,backWall-.25);
  for(let x=1.0;x<5.7;x+=.30)cylY('loft',C.pine,x,loft+.33,backWall+.02,.022,.62);
  cylX('loft',C.oak,w/2,loft+.65,backWall+.02,.04,4.9);
  for(const x of [2.75,3.13])cylX('loft',C.oak,3.3,loft+.05,x===2.75?2.25:2.55,.03,2.3);
  for(let i=0;i<7;i++)cylZ('loft',C.pine,2.35+i*.31,loft+.05,2.40,.02,.30);
  block('loft',0x6a4a35,2.75,loft,.85,.98,.46,.56);cylX('loft',0x7a573f,3.24,loft+.46,1.13,.27,.98);
  for(const x of [2.92,3.56])block('loft',C.brass,x-.025,loft,.843,.05,.46,.58);box('loft',C.brass,3.24,loft+.42,1.43,.13,.16,.03);
  for(const [x,z,s] of [[1.75,1.2,.44],[1.82,1.72,.34],[4.45,1.1,.50],[4.90,1.75,.36]]){block('loft',0xb48a57,x-s/2,loft,z-s/2,s,s*.8,s);for(const q of [.1,.65])block('loft',C.oak,x-s/2-.01,loft+s*q,z-s/2-.01,s+.02,.05,s+.02);}
  // Taklampa: vagnshjul över bordet
  cylY('beams',C.iron,2.35,2.45,4.15,.012,.65);
  for(let i=0;i<10;i++){const a=i*Math.PI/5;box('beams',C.oak,2.35+Math.cos(a)*.36,2.13,4.15+Math.sin(a)*.36,.06,.06,.24,0,-a,0);if(i%2===0)cylY('beams',0xffe2a6,2.35+Math.cos(a)*.36,2.22,4.15+Math.sin(a)*.36,.035,.11,{glow:.8});}
  for(const r of [0,Math.PI/2])box('beams',C.oak,2.35,2.13,4.15,.70,.045,.05,0,r,0);
  // Tavla ovanför bokhyllan, krokar med rock vid dörren
  box(F,C.oak,5.78,1.98,2.84,.62,.46,.04);box(F,0xaec4c4,5.78,1.98,2.865,.52,.36,.01);box(F,0x7d9155,5.78,1.88,2.873,.52,.15,.01);box(F,C.rust,5.70,1.98,2.88,.13,.10,.01);
  box(F,C.oak,4.05,1.83,d-T-.02,.46,.08,.04);box(F,C.mustard,3.94,1.47,d-T-.08,.20,.66,.12);

  if(finish){
    // Handvävd gardin, golvlist och smal bröstpanel. Inga nya golvblockerare.
    for(const [u,z,W] of [[1.75,.245,1.2],[5.275,.245,.65]]){
      box('interior',C.dark,u,2.20,z,W+.34,.045,.06);
      for(const ss of [-1,1])for(let i=0;i<5;i++){
        const X=u+ss*(W/2-.06+i*.052);
        box('interior',0xe6dcc6,X,1.60,z+.055+(i%2)*.027,.058,1.13,.052);
      }
    }
    for(const [[a,c],z] of [[ [T,space.doors.bed[0]],backWall+.067],[[space.doors.bed[1],space.doors.bath[0]],backWall+.067],[[space.doors.bath[1],w-T],backWall+.067]]){
      box('interior',C.pine,(a+c)/2,ground+.07,z,c-a,.13,.035);
      box('interior',C.pine,(a+c)/2,ground+.85,z,c-a,.053,.047);
      for(let x=a+.06;x<c-.02;x+=.13)box('interior',0xd1b38c,x,ground+.44,z,.122,.75,.029);
    }
    // Eldstadens vedkorg, bok på sidobordet och rundat kuddepiping.
    for(let i=0;i<8;i++)box(F,0x9a6f45,5.81,ground+.11+i*.022,3.70,.22,.022,.19,0,i*.11);
    for(let i=0;i<2;i++)box(F,i?0x6b7f92:C.rust,5.72,ground+.54+i*.031,5.70,.15,.027,.20,0,.15);
    // Extra veck på lappverket, synliga men kvar i sängens footprint.
    for(let i=0;i<6;i++)bx(0xd5c8ae,.35+i*.305,ground+.576,1.63,.012,.014,1.30);
  }

  for(const {shape,g,color,alpha,glow,m} of batches.values()){
    const clear=alpha<1,mat=finish?cottageMaterial(g,color,alpha,glow):new THREE.MeshStandardMaterial({color:paint(color),roughness:clear?.25:.9,transparent:clear,opacity:alpha,depthWrite:!clear});
    if(glow){mat.emissive.copy(paint(color));mat.emissiveIntensity=glow;}
    const mesh=new THREE.InstancedMesh(geo[shape],mat,m.length);
    m.forEach((v,i)=>mesh.setMatrixAt(i,v));mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=!clear&&!glow;mesh.receiveShadow=true;group(g).add(mesh);
  }
  const hinge=new THREE.Group();hinge.position.set(dx0,0,d-.065);root.add(hinge);
  hinge.add(groups.door);groups.door.position.set(-dx0,0,-d+.065);
  const lamp=new THREE.PointLight(0xffdfae,2.6,6.5,1.7);lamp.position.set(2.9,2.25,4.1);
  const fire=new THREE.PointLight(0xff8a3c,1.8,3.6,1.8);fire.position.set(hx-.75,ground+.55,4.40);root.add(lamp,fire);
  let clock=0;
  const model={root,groups,doorOpen:false,
    updateDoor(dt){
      hinge.rotation.y+=((model.doorOpen?-Math.PI*.55:0)-hinge.rotation.y)*Math.min(1,dt*9);
      model.furniture?.update(dt);clock+=dt;flames.forEach((m,i)=>{m.scale.y=1+.16*Math.sin(clock*(9+i*2.3)+i);});fire.intensity=1.8+.22*Math.sin(clock*11)*Math.sin(clock*4.7);
    },
    // Skärningsvyer för förhandsvisningen.
    setView(view='exterior'){
      const hide=view==='plan'?['roof','beams','loft','wall-front','wall-right','porch','door','chimney']:view==='loft'?['roof','wall-front','wall-right','porch','door','chimney']:[];
      for(const [n,g] of Object.entries(groups))g.visible=!hide.includes(n);
    }};
  if(finish){
    model.furniture=cottageFurniture(model,group(F),ground);
    for(const a of assetParts)model.furniture.staticPart(group(a.key),a.asset,a.x,ground,a.z,a.scale,a.turn,a.tint);
    model.furnitureLoad=model.furniture.load();
  }
  return model;
}
