import {HOME_OVEN,ovenProgress} from './home-oven-rules.js';
import * as THREE from 'three';
import {home2Material,createHome2Furniture} from './neighborhood-home2-finish.js';
import {hotelContactMaterial} from './neighborhood-hotel-finish.js';

// Referenshus Home 2: 7,5 × 6,2 m, två våningar, utan spelmekanik.
// Lokalt z=6,2 är entrésidan. Alla öppningar följer planritningen.
export const HOME2={w:7.5,d:6.2,h:5.75,wall:.20,ground:.16,upper:2.55,eaves:4.69,doorX:5.4};
export const HOME2_OPENINGS=[
  {floor:0,side:'front',start:1.62,end:3.15,bottom:.91,top:2.06,kind:'window'},
  {floor:0,side:'front',start:4.94,end:5.86,bottom:.16,top:2.24,kind:'door'},
  {floor:0,side:'back',start:1.20,end:2.65,bottom:1.12,top:2.10,kind:'window'},
  {floor:0,side:'back',start:6.45,end:7.03,bottom:1.35,top:2.10,kind:'window'},
  {floor:0,side:'left',start:3.85,end:5.2,bottom:.91,top:2.06,kind:'window'},
  {floor:1,side:'front',start:.90,end:2.45,bottom:3.19,top:4.30,kind:'window'},
  {floor:1,side:'back',start:1.0,end:2.6,bottom:3.19,top:4.30,kind:'window'},
  {floor:1,side:'back',start:5.40,end:6.50,bottom:3.37,top:4.30,kind:'window'},
  {floor:1,side:'left',start:.93,end:2.10,bottom:3.19,top:4.30,kind:'window'}
];
const paint=hex=>new THREE.Color(hex).convertSRGBToLinear();
const C={red:0x9e4c3a,cream:0xe9d9b8,frame:0xe5d9bb,brick:0x867c6b,roof:0x5d5552,wood:0xb18458,oak:0xa87c50,dark:0x415b59,
  plaster:0xece1c9,trim:0xc9b58e,glass:0x8eabb0,white:0xf0e9d8,linen:0xdeceb1,green:0x7d9273,blue:0x6f8796,metal:0x626e6b};
export function buildHome2(parent,position={x:0,y:0,z:0},rotation=0,{finish=true}={}){
  const root=new THREE.Group();root.name='Home 2 · reference house';root.position.set(position.x,position.y,position.z);root.rotation.y=rotation;parent.add(root);
  const groups={};const flowerBatches=new Map(),batches=new Map(),tmp=new THREE.Object3D(),boxGeo=new THREE.BoxGeometry(1,1,1);
  function group(name){if(!groups[name]){const g=new THREE.Group();g.name=name;const parent=name.includes('/')?group(name.split('/')[0]):root;parent.add(g);groups[name]=g;}return groups[name];}
  const model={root,groups,doorOpen:false},furniture=createHome2Furniture(model);
  const part=(name,asset,x,y,z,scale,turn,tint)=>{if(finish)furniture.staticPart(group(name),asset,x,y,z,scale,turn,tint);};
  function box(g,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,alpha=1){
    if(w<=0||h<=0||d<=0)return;
    const k=[g,color,alpha].join('|');if(!batches.has(k))batches.set(k,{g,color,alpha,m:[]});
    tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix();batches.get(k).m.push(tmp.matrix.clone());
  }
  function flower(g,c,pos,scale){const k=g+'|'+c;if(!flowerBatches.has(k))flowerBatches.set(k,{g,c,m:[]});tmp.position.set(...pos);tmp.rotation.set(0,0,0);tmp.scale.set(...scale);tmp.updateMatrix();flowerBatches.get(k).m.push(tmp.matrix.clone());}
  function block(g,c,x0,y0,z0,w,h,d){box(g,c,x0+w/2,y0+h/2,z0+d/2,w,h,d);}
  const {w,d,ground,upper,eaves,h}=HOME2;
  block('base',C.brick,0,0,0,w,.16,d);
  // Grundläggande golv: matt trä, diskreta plankskarvar och badrumsklinker.
  const floor=(g,y,x0,z0,x1,z1,c)=>{
    block(g,c,x0,y-.065,z0,x1-x0,.065,z1-z0);
    if(finish){const colors=[0xbb9564,0xc7a779,0xc4a177,0xb89668,0xbe9b70];let n=0;for(let x=x0;x<x1-.006;x+=.19,n++){const W=Math.min(.184,x1-x),split=z0+.48+(n*1.17)%(Math.max(.5,z1-z0-.65));const cuts=[z0];for(let z=split;z<z1-.13;z+=1.55)cuts.push(z);cuts.push(z1);for(let i=0;i<cuts.length-1;i++){const a=cuts[i],b=cuts[i+1];box(g,colors[(n+i*2)%colors.length],x+W/2,y+.004,(a+b)/2,W,.008,b-a-.006);}}}
    for(let x=x0+.15;x<x1-.04;x+=.19)box(g,0x92734e,x,y+.002,(z0+z1)/2,.008,.004,z1-z0);
  };
  floor('level0',ground,.2,.2,7.3,6,0xc6a273);
  floor('level1',upper,.2,.2,6.13,6,0xc6a273);
  floor('level1',upper,7.13,.2,7.3,6,0xc6a273);
  floor('level1',upper,6.13,.2,7.13,2,0xc6a273);
  floor('level1',upper,6.13,5.55,7.13,6,0xc6a273);
  // Täta bjälklaget runt trappöppningen, utan att blockera trappan.
  for(const [x,z,W,D] of [[0,0,6.13,d],[7.13,0,.37,d],[6.13,0,1,2],[6.13,5.55,1,.65]])
    block('level1',C.plaster,x,upper-.18,z,W,.115,D);

  const sideInfo={front:{len:w,axis:'x',z:d,sign:1},back:{len:w,axis:'x',z:0,sign:-1},
    left:{len:d,axis:'z',x:0,sign:-1},right:{len:d,axis:'z',x:w,sign:1}};
  const local=(side,u,y,offset=0)=>{
    const s=sideInfo[side];return s.axis==='x'?[u,y,s.z+s.sign*offset]:[s.x+s.sign*offset,y,u];
  };
  function face(g,c,side,u,y,W,H,T,offset=0,alpha=1){
    const s=sideInfo[side],p=local(side,u,y,offset);
    box(g,c,...p,s.axis==='x'?W:T,H,s.axis==='x'?T:W,0,0,0,alpha);
  }
  const spans=(start,end,holes)=>{
    const cuts=[start,end,...holes.flatMap(o=>[Math.max(start,o.start),Math.min(end,o.end)]).filter(x=>x>start&&x<end)].sort((a,b)=>a-b);
    return cuts.slice(0,-1).map((a,i)=>[a,cuts[i+1]]).filter(([a,b])=>b-a>.0001&&!holes.some(o=>(a+b)/2>o.start&&(a+b)/2<o.end));
  };
  for(let f=0;f<2;f++)for(const side of Object.keys(sideInfo)){
    const info=sideInfo[side],g='wall'+f+'-'+side,y0=f?upper:ground,y1=f?eaves:upper;
    const openings=HOME2_OPENINGS.filter(o=>o.floor===f&&o.side===side);
    const cuts=[y0,y1,...openings.flatMap(o=>[o.bottom,o.top]).filter(y=>y>y0&&y<y1)].sort((a,b)=>a-b);
    // Väggens kärna har riktiga hål, inte målade fönster på en solid kub.
    for(let i=0;i<cuts.length-1;i++){
      const a=cuts[i],b=cuts[i+1],cy=(a+b)/2;
      for(const [lo,hi] of spans(0,info.len,openings.filter(o=>cy>o.bottom&&cy<o.top))){
        face(g,C.plaster,side,(lo+hi)/2,cy,hi-lo,b-a,.20,-.10);
        face(g,C.red,side,(lo+hi)/2,cy,hi-lo,b-a,.022,.005);
      }
    }
    // Tunna liggande brädor med diskret kulörvariation.
    const reds=[0xa34d3b,0xa6523f,0x9c4636,0xa14b39,0xac5843,0x9f4b39];
    for(let j=0,y=y0;y<y1-.004;y+=.175,j++){
      const top=Math.min(y+.169,y1);if(top-y<.004)continue;
      const holes=openings.filter(o=>o.bottom<top&&o.top>y);
      for(const [a,b] of spans(.045,info.len-.045,holes))face(g,reds[(j+f*3)%reds.length],side,(a+b)/2,(y+top)/2,b-a,top-y,.035,.027);
    }
    for(const u of [.065,info.len-.065])face(g,C.cream,side,u,(y0+y1)/2,.13,y1-y0,.075,.045);
    // Målad sockellist och skugglist mellan våningarna.
    if(!f)for(const [a,b] of spans(0,info.len,openings.filter(o=>o.kind==='door')))
      face(g,0xcbbd9e,side,(a+b)/2,y0+.065,b-a,.13,.06,.04);
    else face(g,C.cream,side,info.len/2,y0+.025,info.len,.06,.055,.04);
    for(const o of openings){
      const U=(o.start+o.end)/2,Y=(o.bottom+o.top)/2,W=o.end-o.start,H=o.top-o.bottom;
      const border=o.kind==='door'?.105:.09;
      for(const x of [o.start-border/2,o.end+border/2])face(g,C.frame,side,x,Y,border,H+border*2,.09,.062);
      face(g,C.frame,side,U,o.top+border/2,W+border*2,border,.09,.062);
      if(o.kind==='window'){
        face(g,C.frame,side,U,o.bottom-border/2,W+border*2,border,.09,.062);
        face(g,0xc9bc9c,side,U,o.bottom-.07,W+.25,.055,.16,.085);
        face(g,0x73949b,side,U,Y,W-.035,H-.035,.025,-.027,finish?.32:.60);
        // Ramar och spröjs på båda sidor om glaset.
        face(g,C.frame,side,U,Y,.045,H,.045,.02);
        if(W>1)face(g,C.frame,side,U,Y+.08,W,.042,.045,.02);
        if(!f&&W>1&&side!=='back'){
          face(g,0x986c42,side,U,o.bottom-.235,W+.12,.30,.32,.20);
          for(let k=0;k<6;k++){
            const u=o.start+(k+.5)*W/6;
            if(!finish){
              face(g,[0x557c3b,0x648345][k%2],side,u,o.bottom-.045,W/5.5,.20,.25,.23);
              face(g,[0xe6be59,0xce7e78,0xf2e5b7][k%3],side,u,o.bottom+.085,.12,.10,.12,.26);
            }else{
              for(let j=0;j<3;j++){
                flower(g,[0x557c3b,0x648345,0x779755][j],local(side,u+(j-1)*.067,o.bottom-.027+j*.027,.23+(j%2)*.06),[.12,.12+j*.019,.12]);
              }
              flower(g,[0xe6be59,0xce7e78,0xf2e5b7][k%3],local(side,u,o.bottom+.11+(k%2)*.038,.26),[.067,.052,.067]);
              face(g,0xb18458,side,u,o.bottom-.235,W/6-.008,.275,.025,.365);
            }
          }
        }
      }else{
        // Dovt blågrön spegeldörr med glasfält och handtag.
        const dg='door';
        face(dg,C.dark,side,U,Y,W-.037,H-.035,.10,-.035);
        face(dg,0x738b87,side,U,o.top-.43,W-.25,.53,.025,.025,.60);
        for(const y of [o.bottom+.40,o.bottom+.90])face(dg,0x536d65,side,U,y,W-.23,.32,.022,.025);
        face(dg,0xb99b61,side,o.end-.16,o.bottom+1.02,.08,.08,.05,.035);
        if(finish){
          for(const y of [o.bottom+.40,o.bottom+.90]){
            face(dg,0x344c47,side,U,y,W-.24,.34,.026,.043);
            face(dg,0x536d65,side,U,y,W-.34,.24,.028,.058);
          }
          for(const z of [-1,1])face(dg,0x415b59,side,U+z*(W/2-.085),Y,.08,H-.08,.026,.05);
          face(dg,0xb99b61,side,o.end-.16,o.bottom+1.02,.13,.032,.072,.077);
          face(dg,0x536d65,side,U,o.top-.43,.035,.53,.04,.05);
        }
      }
    }
  }
  block('roof',0xddd3bd,.20,eaves-.075,.20,w-.40,.075,d-.40);
  // Takstolar och sadeltak med mörkbruna takpannor. Högsta nock 5,75 m.
  const ridge=h-.065,over=.28,run=d/2+over,slope=(ridge-eaves)/(d/2),angle=Math.atan(slope),roofLen=Math.hypot(run,slope*run);
  for(const x of [0,w]){
    const shape=new THREE.Shape();shape.moveTo(0,eaves);shape.lineTo(d/2,ridge);shape.lineTo(d,eaves);shape.closePath();
    const geo=new THREE.ExtrudeGeometry(shape,{depth:.20,bevelEnabled:false});
    // Shape coordinates = z/y, extrusion = x.
    geo.rotateY(-Math.PI/2);geo.translate(x===0?.20:w,0,0);
    const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:paint(C.red),roughness:.93}));m.castShadow=true;m.receiveShadow=true;group('roof').add(m);
    if(finish){for(let j=0,yy=eaves+.02;yy<ridge-.15;yy+=.175,j++){const half=(d/2)*(ridge-yy-.14)/(ridge-eaves);if(half<.04)continue;const faceX=x===0?-.024:w+.024;box('roof',[0xa34d3b,0xa6523f,0x9c4636,0xa14b39][j%4],faceX,yy+.065,d/2,.042,.14,Math.max(.02,2*half-.19));}}
  }
  const tileColors=finish?[0x4e4b46,0x56514b,0x59534e,0x4f4d4a,0x514b45,0x57534d]:[0x675651,0x705a51,0x755a50,0x635653,0x755e55,0x695a55];
  for(const sign of [-1,1]){
    const z=d/2+sign*run/2,y=ridge-slope*run/2,rx=sign*angle;
    box('roof',0x504b48,w/2,y,z,w+.56,.115,roofLen,rx);
    // Förskjutna platta pannor i överlappande rader.
    const cols=23,rows=11,L=(w+.56)/cols,T=roofLen/rows;
    for(let j=0;j<rows;j++){
      const along=(j+.5)*T,ZZ=d/2+sign*along*Math.cos(angle),YY=ridge-along*Math.sin(angle)+.065;
      const shift=j%2?L/2:0;
      for(let i=-1;i<cols;i++){
        const a=Math.max(0,i*L+shift),b=Math.min(w+.56,(i+1)*L+shift);if(b-a<.025)continue;
        box('roof',tileColors[(i+2*j+cols)%tileColors.length],-.28+(a+b)/2,YY,ZZ,b-a-.009,.045,T-.009,rx);
      }
    }
    const edgeZ=d/2+sign*run,edgeY=ridge-slope*run;
    box('roof',C.cream,w/2,edgeY-.07,edgeZ,w+.59,.15,.13);
    for(const x of [-.29,w+.29])box('roof',C.cream,x,y-.045,z,.10,.15,roofLen+.12,rx);
    box('roof',0x555e58,w/2,edgeY-.14,edgeZ+sign*.05,w+.63,.09,.11);
  }
  box('roof',0x584b45,w/2,ridge+.035,d/2,w+.60,.16,.19);
  // Mindre murad skorsten.
  block('roof',0x885d4d,5.68,4.90,1.14,.55,.91,.56);
  for(let j=0;j<5;j++)box('roof',0xb59177,5.955,5.02+j*.16,1.42,.563,.013,.573);
  box('roof',0x67605a,5.955,5.83,1.42,.70,.13,.70);
  // Entré: låg stentrappa, enkel liten träskärm och lykta.
  block('porch',0x9c9281,4.70,-.025,d,1.42,.16,.53);
  block('porch',0x8d8273,4.79,.075,d,1.24,.105,.36);
  for(const x of [4.67,6.13])box('porch',C.cream,x,2.38,d+.26,.12,.15,.62,0,0,0);
  box('porch',0x5d5148,5.4,2.46,d+.26,1.66,.08,.72,.16);
  box('porch',C.cream,5.4,2.38,d+.61,1.67,.10,.08);
  if(finish){
    for(const x of [4.67,6.13]){
      box('porch',0xe9d9b8,x,2.20,d+.18,.075,.52,.085,-.62);
      box('porch',0xb7a58a,x,2.35,d+.46,.11,.08,.34);
    }
    for(let i=0;i<8;i++)box('porch',tileColors[i%tileColors.length],4.64+i*.22,2.51,d+.28,.205,.048,.73,.16);
  }
  box('porch',0x49534b,6.08,1.94,d+.12,.16,.08,.18);
  box('porch',0xe8c98a,6.08,1.82,d+.14,.12,.21,.14);
  box('porch',0x49534b,6.08,1.68,d+.14,.16,.07,.17);
  if(finish){
    // Fogar i naturstenssockeln, hörnlist, djupa fönsterprofiler och stuprör.
    for(const side of Object.keys(sideInfo)){
      const len=sideInfo[side].len;
      for(let u=.16,j=0;u<len-.10;u+=.34,j++)face('base',[0x8e8477,0x9f9483,0x81796a][j%3],side,u,.075,.324,.13,.025,.013);
      for(const o of HOME2_OPENINGS.filter(o=>o.side===side&&o.kind==='window')){
        const g='wall'+o.floor+'-'+side,u=(o.start+o.end)/2,W=o.end-o.start,H=o.top-o.bottom;
        face(g,0xf1dfbd,side,u,o.top+.12,W+.28,.08,.14,.078);
        face(g,0x8e7c61,side,u,o.bottom-.13,W+.24,.027,.12,.08);
        for(const v of [o.start-.108,o.end+.108])face(g,0xb7a58a,side,v,(o.bottom+o.top)/2,.022,H+.10,.115,.07);
        // Fönsterglasets tunna reflektioner och en inre gardinlist, utan att försluta öppningen.
        for(const v of [o.start+.06,o.end-.06])face(g,0xe2d6bc,side,v,(o.bottom+o.top)/2,.075,H-.08,.025,-.13);
      }
    }
    for(const z of [-.30,d+.30]){
      const x=w-.17,sgn=z<0?-1:1;
      const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.038,.038,4.35,12),home2Material(0x555e58));pipe.position.set(x,2.24,z);group('porch').add(pipe);pipe.castShadow=true;
      for(let y=.4;y<4.2;y+=1.05)box('porch',0x626e6b,x,y,z,.11,.07,.095);
      box('porch',0x555e58,x,4.46,z-sgn*.10,.075,.15,.25);
    }
    // Väggpanelen är nedsatt mellan varje liten list, och garderobsljusen är varma.
    for(const f of [0,1])for(const side of Object.keys(sideInfo)){
      const info=sideInfo[side],y=f?upper:ground,holes=HOME2_OPENINGS.filter(o=>o.floor===f&&o.side===side&&o.kind==='door');
      for(const [a,b] of spans(.20,info.len-.20,holes)){
        face('wall'+f+'-'+side,0xd1bb93,side,(a+b)/2,y+.37,b-a,.58,.019,-.208);
        face('wall'+f+'-'+side,0xa78a66,side,(a+b)/2,y+.685,b-a,.055,.046,-.23);
        for(let u=a+.20;u<b-.04;u+=.39)face('wall'+f+'-'+side,0xc9b58e,side,u,y+.37,.035,.54,.028,-.224);
      }
    }
    // Skorstenskrona och verkliga murfogar på alla synliga sidor.
    for(let n=0;n<5;n++)for(let j=0;j<3;j++){
      const y=5.02+n*.16,x=5.70+j*.18+(n%2)*.06;if(x<6.20)box('roof',0x6f4a3c,x,y+.07,1.137,.009,.122,.009);
    }
    box('roof',0x383c37,5.955,5.907,1.42,.49,.018,.49);
    for(const X of [5.74,6.17])box('roof',0x6f655b,X,5.978,1.42,.065,.15,.41);
    box('roof',0x55504b,5.955,6.06,1.42,.59,.07,.52);
  }

  // Invändiga väggar med öppningar enligt planritningen.
  function wall(g,axis,fixed,a,b,y0,y1,doors=[]){
    for(const [lo,hi] of spans(a,b,doors))box(g,C.plaster,axis==='x'?(lo+hi)/2:fixed,(y0+y1)/2,axis==='z'?(lo+hi)/2:fixed,axis==='x'?hi-lo:.12,y1-y0,axis==='z'?hi-lo:.12);
    for(const o of doors){
      const above=Math.min(y1,y0+2.03);
      if(y1>above)box(g,C.plaster,axis==='x'?(o.start+o.end)/2:fixed,(above+y1)/2,axis==='z'?(o.start+o.end)/2:fixed,axis==='x'?o.end-o.start:.12,y1-above,axis==='z'?o.end-o.start:.12);
      for(const v of [o.start,o.end])box(g,C.trim,axis==='x'?v:fixed,y0+1.02,axis==='z'?v:fixed,axis==='x'?.055:.16,2.04,axis==='z'?.055:.16);
    }
  }
  wall('interior0','z',4.5,.2,6,ground,upper-.18,[{start:3.50,end:4.65}]);
  wall('interior0','x',1.91,4.56,7.3,ground,upper-.18,[{start:5.12,end:5.96}]);
  wall('interior1','x',3.10,.2,4.5,upper,eaves);
  wall('interior1','z',4.5,.2,6,upper,eaves,[{start:2.10,end:2.93},{start:3.65,end:4.48}]);
  // Trappan ligger i samma öppning på båda våningarna; stigning 2,39 m.
  for(let i=0;i<14;i++){
    const stepH=(upper-ground)*(i+1)/14,z=5.55-(i+.5)*3.55/14;
    block('stairs',C.oak,6.13,ground,z-3.55/28,1,stepH,3.55/14);
    box('stairs',0xbf9a70,6.63,ground+stepH-.025,z,1.04,.05,3.55/14+.024);
  }
  // Räcke och ledstång vid övre trappöppningen.
  for(let i=0;i<=6;i++)box('interior1',C.trim,6.08,upper+.48,2.02+i*.58,.07,.96,.07);
  box('interior1',C.oak,6.08,upper+.97,3.80,.10,.09,3.62);
  for(let i=0;i<7;i++){
    const t=i/6;box('stairs',C.trim,6.08,ground+.48+(upper-ground)*t,5.43-3.35*t,.065,.96,.065);
  }
  box('stairs',C.oak,6.08,ground+(upper-ground)/2+.97,3.76,.10,.10,Math.hypot(3.35,upper-ground),Math.atan((upper-ground)/3.35));
  // Möbler och färgskala: trä, linne, blått, varmt rött och milda gråtoner.
  function rug(g,x,z,W,D,col,y){box(g,col,x,y+.012,z,W,.022,D);}
  function table(g,x,z,W,D,y,col=C.wood){
    g=g+'/table-'+x+'-'+z;part(g,'Table',x,y,z,[W/1.30,1,D/.72],0);
    box(g,col,x,y+.77,z,W,.09,D);
    for(const X of [-1,1])for(const Z of [-1,1])box(g,C.oak,x+X*(W/2-.085),y+.38,z+Z*(D/2-.085),.085,.76,.085);
  }
  function chair(g,x,z,y,turn=0){
    g=g+'/chair-'+x+'-'+z;part(g,'Chair',x,y,z,[.9,.94,.9],turn+Math.PI,0xb99969);
    box(g,0x9b7856,x,y+.45,z,.43,.075,.43,0,turn);
    for(const dx of [-.16,.16])for(const dz of [-.16,.16])box(g,C.oak,x+dx,y+.22,z+dz,.052,.44,.052);
    box(g,C.wood,x+Math.sin(turn)*.19,y+.73,z+Math.cos(turn)*.19,.43,.50,.07,0,turn);
  }
  const f0='furniture0',f1='furniture1';
  // Kökets L-formade bänk, spishäll, diskho och skåp.
  block(f0,0x9eaa98,.36,ground,.36,2.24,.87,.56);
  block(f0,0x9eaa98,3.50,ground,.36,.69,.87,.56);
  block(f0,0x9eaa98,.36,ground,.92,.57,.87,1.25);
  block(f0,0xddd0b6,.33,ground+.87,.33,3.90,.07,.62);
  block(f0,0xddd0b6,.33,ground+.87,.95,.62,.07,1.25);
  for(let x=.67;x<4.2;x+=.62){
    if(x+.29>2.59&&x-.29<3.51)continue;
    box(f0,0xc9d1bc,x,ground+.42,.935,.58,.68,.028);
    box(f0,C.metal,x+.16,ground+.64,.962,.16,.028,.03);
  }
  box(f0,0x657879,1.37,ground+.947,.64,.65,.025,.37);
  box(f0,0xabb7b2,1.37,ground+.960,.64,.49,.018,.24);
  box(f0,C.metal,1.37,ground+1.09,.39,.055,.25,.055);
  box(f0,C.metal,1.37,ground+1.215,.48,.055,.055,.23);
  box(f0,0x303b3c,3.05,ground+.95,.64,.65,.029,.43);
  for(let i=0;i<4;i++){const m=new THREE.Mesh(new THREE.CylinderGeometry(.087,.087,.015,18),new THREE.MeshStandardMaterial({color:paint(0x626762)}));m.position.set(2.90+(i%2)*.29,ground+.972,.52+Math.floor(i/2)*.24);group(f0).add(m)}
  block(f0,0xdedacc,.48,ground,.98,.46,1.84,.76);
  box(f0,C.metal,.959,ground+1.02,1.53,.022,.38,.04);
  table(f0,2.45,2.55,1.30,.72,ground,0xb88b60);
  chair(f0,1.41,2.55,ground,-Math.PI/2);chair(f0,3.49,2.55,ground,Math.PI/2);
  for(const x of [2.04,2.86])chair(f0,x,3.15,ground,0);
  // Integrerad ugn under spishällen. E manövrerar luckan; plåten glider ut.
  const ovenGroup=group('oven'),ovenDoor=new THREE.Group(),tray=new THREE.Group();
  ovenGroup.add(ovenDoor,tray);
  const makeOvenBox=(parent,col,x,y,z,W,H,D,extra={})=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(W,H,D),new THREE.MeshStandardMaterial({color:paint(col),roughness:.72,...extra}));
    mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
  };
  const ox=HOME_OVEN.x,oz=HOME_OVEN.z,oy=ground;
  const metal=0x5e6664;
  makeOvenBox(ovenGroup,0x333b3d,ox,oy+.45,.41,.81,.82,.10);
  for(const sx of [-1,1])makeOvenBox(ovenGroup,metal,ox+sx*.405,oy+.45,.68,.08,.82,.56);
  makeOvenBox(ovenGroup,metal,ox,oy+.085,.68,.86,.12,.56);
  makeOvenBox(ovenGroup,metal,ox,oy+.805,.68,.86,.14,.56);
  const panel=makeOvenBox(ovenGroup,0x283638,ox,oy+.805,oz+.018,.80,.125,.047);
  const knobs=[-.27,.27];
  for(const x of knobs){const knob=new THREE.Mesh(new THREE.CylinderGeometry(.047,.047,.04,16),new THREE.MeshStandardMaterial({color:paint(0xb9beb5),roughness:.48}));knob.rotation.x=Math.PI/2;knob.position.set(ox+x,oy+.804,oz+.058);ovenGroup.add(knob)}
  const indicator=makeOvenBox(ovenGroup,0x4c554f,ox,oy+.802,oz+.049,.11,.047,.012,{emissive:0x000000});
  ovenDoor.position.set(ox,oy+.14,oz+.005);
  makeOvenBox(ovenDoor,0x283435,0,.285,0,.81,.57,.045);
  makeOvenBox(ovenDoor,0x657876,0,.285,.027,.63,.36,.012,{metalness:.25,roughness:.30});
  makeOvenBox(ovenDoor,0xc0c4ba,0,.516,.075,.63,.048,.075,{metalness:.55});
  tray.position.set(ox,oy+.30,.70);
  makeOvenBox(tray,0x8c9490,0,0,0,.65,.034,.45,{metalness:.48});
  for(const sx of [-1,1])makeOvenBox(tray,0x707975,sx*.32,.032,0,.035,.07,.45,{metalness:.4});
  for(const sz of [-1,1])makeOvenBox(tray,0x707975,0,.032,sz*.22,.65,.07,.035,{metalness:.4});
  const sample=new THREE.Group();tray.add(sample);
  const sampleMat=new THREE.MeshStandardMaterial({color:paint(0xf0dc98),roughness:.84});
  const raw=paint(0xf0dc98),gold=paint(0xdf9d40);
  for(let i=0;i<9;i++){
    const chip=new THREE.Mesh(new THREE.CylinderGeometry(.081,.078,.018,12),sampleMat);
    chip.position.set((i%3-1)*.19+Math.sin(i*3.1)*.016,.031,(Math.floor(i/3)-1)*.125+Math.cos(i*2.7)*.018);
    chip.scale.z=.72+(i%3)*.10;chip.rotation.y=i*.86;chip.rotation.z=(i%2?.13:-.09);chip.castShadow=true;sample.add(chip);
  }
  sample.visible=false;
  const glow=new THREE.PointLight(0xff9a47,0,.95,2);glow.position.set(ox,oy+.50,.66);ovenGroup.add(glow);
  function updateOven(state,dt,time){
    if(!state)return;
    const target=state.open?Math.PI*.48:0;
    ovenDoor.rotation.x+=(target-ovenDoor.rotation.x)*Math.min(1,dt*8);
    const trayZ=state.open?1.08:.70;tray.position.z+=(trayZ-tray.position.z)*Math.min(1,dt*8);
    sample.visible=!!state.portion;sampleMat.color.copy(raw).lerp(gold,ovenProgress(state,time));
    const hot=state.phase==='baking',ready=state.phase==='ready';
    indicator.material.color.setHex(hot?0xd75525:ready?0x59be71:0x4c554f);
    indicator.material.emissive.setHex(hot?0xa73b0d:ready?0x278c45:0);
    glow.intensity=hot?1.4:0;
  }
  // Vardagsrum, soffa, soffbord, TV och vävd matta.
  rug(f0,1.88,4.62,2.72,2.36,0xb49b77,ground);
  const sofaG=f0+'/sofa';part(sofaG,'Sofa',.785,ground,4.71,[1.92/1.7,1,.85/.72],Math.PI/2,0x6e8795);
  block(sofaG,C.blue,.36,ground,3.75,.85,.39,1.92);
  block(sofaG,0x667f8b,.36,ground+.38,3.75,.21,.72,1.92);
  for(const z of [3.83,5.45])block(sofaG,0x788e98,.36,ground+.40,z,.85,.35,.20);
  for(const z of [4.18,4.75,5.22])box(sofaG,0x94a9ae,.82,ground+.43,z,.57,.13,.50);
  box(sofaG,0xd3c0a3,.60,ground+.82,4.08,.23,.27,.25,0,0,.15);
  box(sofaG,0x9f6549,.61,ground+.82,5.36,.23,.27,.25,0,0,-.17);
  box(f0,C.wood,2.08,ground+.40,4.49,1.04,.08,.67);
  for(const x of [1.65,2.51])for(const z of [4.24,4.74])box(f0,C.oak,x,ground+.20,z,.07,.4,.07);
  block(f0,0x8d6c4a,3.74,ground,4.67,.42,.52,1.08);
  box(f0,0x2d3536,3.89,ground+.88,5.21,.055,.60,1.0);
  box(f0,0x709299,3.85,ground+.89,5.21,.009,.50,.88);
  // Badrum: klinker, dusch, handfat, toalett.
  for(let x=4.57;x<7.28;x+=.34)for(let z=.21;z<1.84;z+=.34)box(f0,((Math.round(x/.34)+Math.round(z/.34))%2)?0xb2c5bd:0xc3d3cc,x+.16,ground+.012,z+.16,Math.min(.33,7.3-x),.022,Math.min(.33,1.85-z));
  block(f0,C.white,6.32,ground,.30,.83,.11,.88);
  box(f0,0xabc4c3,6.32,ground+.98,.74,.035,1.80,.88,0,0,0,.28);
  box(f0,0xabc4c3,6.74,ground+.98,1.18,.83,1.80,.035,0,0,0,.28);
  block(f0,0xe5ded0,4.75,ground,.35,.55,.78,.42);
  box(f0,C.white,5.025,ground+.81,.56,.58,.09,.47);
  box(f0,0x92b0b0,5.025,ground+1.36,.23,.53,.55,.035);
  if(!finish){
    block(f0,C.white,5.56,ground,.35,.38,.76,.22);
    box(f0,C.white,5.75,ground+.41,.77,.43,.14,.53);
  }else{
    // Badrummets porslin: faktisk oval sits, cisterntopp och mjuk fot.
    const porcelain=new THREE.MeshStandardMaterial({color:paint(0xf0e9d8),roughness:.27});
    const ell=(x,y,z,sx,sy,sz,mat=porcelain)=>{const a=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),mat);a.position.set(x,y,z);a.scale.set(sx,sy,sz);a.castShadow=a.receiveShadow=true;group(f0).add(a);};
    box(f0,C.white,5.75,ground+.45,.46,.38,.68,.22);
    box(f0,0xe5ded0,5.75,ground+.80,.46,.40,.05,.23);
    ell(5.75,ground+.16,.77,.14,.18,.18);ell(5.75,ground+.355,.78,.218,.153,.254);
    const seat=new THREE.Mesh(new THREE.TorusGeometry(.164,.029,12,32),porcelain);seat.rotation.x=-Math.PI/2;seat.scale.set(1,1.30,1);seat.position.set(5.75,ground+.484,.79);group(f0).add(seat);
    ell(5.75,ground+.450,.79,.135,.022,.171,new THREE.MeshStandardMaterial({color:paint(0x92b0b0),roughness:.30}));
    box(f0,0x626e6b,5.75,ground+.835,.46,.09,.013,.046);
    // Handfat med upphöjd oval skål, blandare och inramad spegel.
    ell(5.025,ground+.885,.56,.248,.082,.182);
    ell(5.025,ground+.947,.56,.185,.021,.124,new THREE.MeshStandardMaterial({color:paint(0xc3d3cc),roughness:.28}));
    box(f0,C.metal,5.025,ground+1.04,.39,.042,.15,.042);
    box(f0,C.metal,5.025,ground+1.11,.45,.042,.042,.14);
    for(const x of [4.75,5.30])box(f0,0xb18458,x,ground+1.36,.253,.036,.59,.041);
    for(const y of [ground+1.07,ground+1.65])box(f0,0xb18458,5.025,y,.253,.59,.036,.041);
    // Duschens metallprofiler och duschhuvud uppåt, i den befintliga duschvolymen.
    for(const z of [.32,1.17])box(f0,C.metal,6.32,ground+.985,z,.035,1.80,.038);
    for(const x of [6.32,7.15])box(f0,C.metal,x,ground+.985,1.18,.038,1.80,.035);
    box(f0,C.metal,6.73,ground+1.22,.31,.033,1.18,.033);
    box(f0,C.metal,6.73,ground+1.82,.47,.03,.035,.34);
    const head=new THREE.Mesh(new THREE.CylinderGeometry(.104,.104,.032,20),home2Material(C.metal));head.position.set(6.73,ground+1.79,.61);group(f0).add(head);
    box(f0,C.metal,6.39,ground+.98,1.18,.035,.19,.055);
    // Handduk och tvål, utan att skapa blockerande föremål.
    box(f0,0xb99b61,6.26,ground+1.24,.28,.49,.032,.06);
    box(f0,0x7894a7,6.25,ground+1.02,.315,.35,.43,.053);
    box(f0,0xece1c9,5.24,ground+.89,.40,.10,.045,.08);
  }
  // Övervåningen: sovrum med bäddade sängar, garderober och skrivbord.
  function bed(x,z,W,L,c){
    const bedG=f1+'/bed-'+z;part(bedG,'BedDouble',x+W/2,upper,z+L/2,[W/1.63,.88,L/2.07],0,c);
    for(const X of [x+.1,x+W-.1])for(const Z of [z+.12,z+L-.12])box(bedG,C.oak,X,upper+.15,Z,.11,.30,.11);
    block(bedG,C.wood,x,upper+.19,z,W,.18,L);
    block(bedG,C.linen,x+.025,upper+.37,z+.035,W-.05,.20,L-.07);
    block(bedG,C.oak,x-.02,upper+.18,z-.02,W+.04,.95,.10);
    block(bedG,c,x+.035,upper+.56,z+.64,W-.07,.09,L-.67);
    for(let p=0;p<(W>1.45?2:1);p++){const n=W>1.45?2:1;box(bedG,0xf0e8d6,x+(p+.5)*W/n,upper+.625,z+.33,W/n-.12,.13,.46);}
    box(bedG,0xd1bb93,x+W/2,upper+.665,z+L-.26,W-.06,.045,.42);
  }
  bed(.44,.45,1.60,2.05,0x80977c);bed(.46,3.43,1.35,2.06,0x7894a7);
  if(finish){
    furniture.wardrobe(group(f1),3.775,upper,.63,.85,.56);
    furniture.wardrobe(group(f1),2.89,upper,5.57,1.72,.56,Math.PI);
    furniture.nightstand(group(f1),2.375,upper,.68);
    part(f1+'/bed-lamp','Lamp',2.375,upper+.646,.68,[.72,.72,.72],0);
  }else{
    for(const [x,z,W] of [[3.35,.35,.85],[2.03,5.29,1.72]]){
      block(f1,C.wood,x,upper,z,W,1.89,.56);
      for(let j=0;j<2;j++){box(f1,0xccac81,x+(j+.5)*W/2,upper+.96,z+.58,W/2-.028,1.76,.06);box(f1,C.metal,x+(j+.5)*W/2+.12,upper+1.02,z+.63,.025,.18,.025);}
    }
    block(f1,C.wood,2.14,upper,.44,.47,.57,.48);
    box(f1,0xe6d9bb,2.375,upper+.7,.69,.27,.16,.27);
  }
  rug(f1,2.85,2.11,1.92,1.18,0xc6a27c,upper);
  rug(f1,2.88,4.36,1.84,1.20,0xb5c6bf,upper);
  table(f1,5.66,.60,1.75,.50,upper);chair(f1,5.50,1.23,upper,0);
  box(f1,0x4c5754,5.90,upper+1.04,.46,.60,.39,.055);
  box(f1,0x92a7a4,5.90,upper+1.04,.50,.54,.33,.014);
  box(f1,C.metal,5.90,upper+.84,.53,.10,.10,.12);
  for(let k=0;k<4;k++)box(f1,[0x986b54,0x6e8799,0xc3b08a][k%3],5.02+k*.09,upper+.86,.57,.07,.13,.22);
  if(finish){
    box(f1,0x4c5754,5.90,upper+.804,.66,.42,.025,.14);
    for(let i=0;i<8;i++)for(let j=0;j<3;j++)box(f1,0x626e6b,5.72+i*.045,upper+.82,.615+j*.04,.036,.010,.030);
    box(f1,0xa87c50,6.32,upper+.81,.54,.18,.055,.20);
  }

  if(finish){
    // Kakel bakom bänken, upphöjda ramfronter, mässingshandtag och vägghängd förvaring.
    for(let x=.39;x<4.18;x+=.20)for(let y=ground+.97;y<ground+1.46;y+=.16){if(x+.17>1.20&&x<2.65&&y+.07>1.12)continue;box(f0,0xe5ded0,x+.08,y,.225,.177,.14,.035);}
    for(const x of [.67,1.29,1.91,2.53,3.83]){
      if(x+.29>2.59&&x-.29<3.51)continue;
      box(f0,0x829181,x,ground+.42,.954,.49,.58,.025);
      box(f0,0xc9d1bc,x,ground+.42,.970,.40,.48,.025);
      box(f0,0xb99b61,x+.13,ground+.64,1.004,.16,.024,.046);
    }
    for(const x of [.76,1.49])furniture.cupboard(group(f0),x,ground+1.93,.36);
    for(const [x,z] of [[2.10,.66],[3.93,.64]]){
      box(f0,0xa87c50,x,ground+.977,z,.31,.025,.29);
      const mug=new THREE.Mesh(new THREE.CylinderGeometry(.07,.056,.12,18),home2Material(0xece1c9));mug.position.set(x,ground+1.04,z);group(f0).add(mug);
      const handle=new THREE.Mesh(new THREE.TorusGeometry(.045,.013,8,16),home2Material(0xece1c9));handle.position.set(x+.075,ground+1.04,z);group(f0).add(handle);
    }
    // Matta med kant, böcker på soffbord och textildetaljer på de verkliga sängarna.
    for(const z of [3.47,5.77])box(f0,0x92734e,1.88,ground+.027,z,2.70,.012,.038);
    for(const x of [.55,3.21])box(f0,0x92734e,x,ground+.027,4.62,.038,.012,2.29);
    for(let j=0;j<3;j++)box(f0,[0x986b54,0x6e8799,0xc3b08a][j],2.20,ground+.455+j*.027,4.48,.29-j*.03,.027,.19,0,j*.06);
    // Textilier och gardinstänger, avfasade profiler och rundade kabinett.
    for(const o of HOME2_OPENINGS.filter(o=>o.kind==='window')){
      if(!o.floor&&o.side==='back')continue;
      const g='wall'+o.floor+'-'+o.side,W=o.end-o.start,H=o.top-o.bottom;
      face(g,0xa87c50,o.side,(o.start+o.end)/2,o.top+.07,W+.22,.04,.055,-.30);
      for(const side of [-1,1]){
        const u=side===-1?o.start+.075:o.end-.075;
        for(let i=0;i<4;i++)face(g,i%2?0xd4c19e:0xe4d2b1,o.side,u+(i-1.5)*.045,(o.bottom+o.top)/2,.049,H+.06,.045+(i%2)*.02,-.31);
      }
    }
    const shadows=[[f0,.78,4.71,ground,1.30,2.14],[f0,2.45,2.55,ground,1.75,1.45],[f0,2.08,4.49,ground,1.4,.95],[f1,1.24,1.475,upper,1.96,2.39],[f1,1.135,4.46,upper,1.68,2.40],[f1,2.375,.68,upper,.72,.72]];
    for(const [g,x,z,y,w,d] of shadows){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),hotelContactMaterial());m.position.set(x,y+.033,z);m.rotation.x=-Math.PI/2;group(g).add(m);}
    // Rund lampkupa, keramisk fruktskål och en tavla i vardagsrummet.
    for(const [x,z] of [[2.45,2.55],[2.12,4.52]]){
      const shade=new THREE.Mesh(new THREE.CylinderGeometry(.13,.25,.24,24,1,true),new THREE.MeshStandardMaterial({color:paint(0xd3be96),roughness:.89,side:THREE.DoubleSide}));shade.position.set(x,2.075,z);group(f0).add(shade);
      const cap=new THREE.Mesh(new THREE.SphereGeometry(.10,16,8),new THREE.MeshStandardMaterial({color:paint(0xffdf9a),emissive:0xffbb67,emissiveIntensity:.3}));cap.position.set(x,1.995,z);group(f0).add(cap);
    }
    const bowl=new THREE.Mesh(new THREE.SphereGeometry(.13,24,12,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:paint(0xd1bb93),roughness:.38,side:THREE.DoubleSide}));bowl.rotation.x=Math.PI;bowl.scale.y=.4;bowl.position.set(2.45,ground+.91,2.55);group(f0).add(bowl);
    for(let i=0;i<5;i++){const fruit=new THREE.Mesh(new THREE.SphereGeometry(.041,12,8),home2Material([0xab5941,0xc9a05d,0x779755][i%3]));fruit.position.set(2.45+Math.sin(i*2.4)*.066,ground+.936,2.55+Math.cos(i*2.4)*.066);group(f0).add(fruit);}
    face('wall0-left',0x9e7954,'left',3.13,1.58,.44,.55,.032,-.226);
    face('wall0-left',0xdeceb1,'left',3.13,1.58,.37,.48,.034,-.247);
    face('wall0-left',0x879a73,'left',3.13,1.49,.31,.16,.036,-.268);
    // Dekor stannar inom befintliga möbelfotavtryck.
    for(const [x,z,y] of [[3.48,5.75,ground],[5.16,.62,upper]]){
      const name=(y===ground?f0:f1)+'/plant-'+x;part(name,'Plant',x,y,z,[.70,.85,.70],0);
    }
  }

  // Små detaljer som ger samma varma stil som verkstaden.
  for(const f of [0,1]){
    const y=f?upper:ground;
    for(const side of Object.keys(sideInfo)){
      const g='wall'+f+'-'+side,info=sideInfo[side];
      for(const [a,b] of spans(.20,info.len-.20,HOME2_OPENINGS.filter(o=>o.floor===f&&o.side===side&&o.kind==='door')))
        face(g,0xd1bb93,side,(a+b)/2,y+.065,b-a,.13,.033,-.215);
      for(const o of HOME2_OPENINGS.filter(o=>o.floor===f&&o.side===side&&o.kind==='window')){
        const u=(o.start+o.end)/2,H=o.top-o.bottom,W=o.end-o.start;
        face(g,0xe0cfaa,side,u,o.bottom-.04,W+.17,.045,.15,-.23);
        for(const v of [o.start-.032,o.end+.032])face(g,C.cream,side,v,(o.bottom+o.top)/2,.064,H+.10,.035,-.215);
        face(g,C.cream,side,u,o.top+.032,W+.13,.064,.035,-.215);
      }
    }
  }
  // Taklampor, tavlor och enkel dukning. Ljuskällor är bara geometri i spelvärlden.
  for(const [x,z] of [[2.45,2.55],[2.12,4.52]]){
    box(f0,0x89724d,x,2.24,z,.045,.30,.045);
    if(!finish){box(f0,0xa28458,x,2.06,z,.38,.16,.38);
    box(f0,0xf2dda4,x,1.985,z,.30,.025,.30);}
  }
  box(f0,0x977751,3.98,1.64,3.18,.10,.53,.80);
  box(f0,0xd4c59f,3.916,1.64,3.18,.015,.43,.70);
  box(f0,0x879a73,3.903,1.60,3.18,.015,.18,.51);
  box(f0,0xc0ad87,2.45,ground+.838,2.55,.35,.035,.23);
  if(!finish)box(f0,0x657b55,2.45,ground+.946,2.55,.14,.18,.14);
  for(const [x,z,y] of [[3.48,5.75,ground],[5.16,.62,upper]]){
    if(finish)continue;
    box(y===ground?f0:f1,0x9c5e42,x,y+.19,z,.29,.34,.29);
    for(let i=0;i<5;i++)box(y===ground?f0:f1,[0x557848,0x68844b,0x779755][i%3],x+(i-2)*.055,y+.50+(i%2)*.10,z+(i%2-.5)*.12,.12,.30,.12,0,0,(i-2)*.19);
  }
  const flowerGeo=new THREE.IcosahedronGeometry(1,1);for(const {g,c,m} of flowerBatches.values()){const mesh=new THREE.InstancedMesh(flowerGeo,home2Material(c),m.length);m.forEach((v,i)=>mesh.setMatrixAt(i,v));mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=mesh.receiveShadow=true;group(g).add(mesh);}
  for(const {g,color,alpha,m} of batches.values()){
    const mesh=new THREE.InstancedMesh(boxGeo,(finish?home2Material(color,alpha):new THREE.MeshStandardMaterial({color:paint(color),roughness:alpha<1?.28:.89,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1,side:alpha<1?THREE.DoubleSide:THREE.FrontSide})),m.length);
    m.forEach((v,i)=>mesh.setMatrixAt(i,v));mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=alpha===1;mesh.receiveShadow=true;group(g).add(mesh);
  }
  const hinge=new THREE.Group();hinge.position.set(4.94,0,d-.035);root.add(hinge);
  const leaf=groups.door;hinge.add(leaf);leaf.position.set(-4.94,0,-d+.035);
  Object.assign(model,{setView,updateOven,furniture,updateDoor(dt){const target=model.doorOpen?-Math.PI/2:0;hinge.rotation.y+=(target-hinge.rotation.y)*Math.min(1,dt*9);furniture.update(dt)}});
  if(finish)model.furnitureLoad=furniture.load();
  // En lampa per våning, lokalt i huset.
  for(const [x,y,z] of [[2.3,2.10,3.4],[5.50,2.10,4.5],[3.3,4.46,3.25]]){const l=new THREE.PointLight(0xffe6ba,finish?1.05:3.8,5.7,1.65);l.position.set(x,y,z);root.add(l);}
  function setView(view='exterior'){
    for(const g of Object.values(groups))g.visible=true;
    if(view==='ground'){
      for(const name of Object.keys(groups))if(name==='roof'||name==='level1'||name==='interior1'||name==='furniture1'||name.startsWith('wall1-')||name==='porch'||name==='wall0-front'||name==='wall0-right'||name==='door')groups[name].visible=false;
    }else if(view==='upper'){
      for(const name of Object.keys(groups))if(name==='roof'||name==='porch'||name==='wall1-front'||name==='wall1-right'||name==='furniture0'||name==='oven')groups[name].visible=false;
    }else if(view==='shell'){
      for(const name of Object.keys(groups))if(name.startsWith('furniture')||name==='oven')groups[name].visible=false;
    }
  }
  return model;
}
