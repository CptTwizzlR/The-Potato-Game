// Worker v2: skulpterade, parametriska former, texturer och gemensamma animerbara leder.
// Modellen delas av lokal Worker och co-op-repliker. Varje instans äger sina resurser.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const color = c=>new THREE.Color(c).convertSRGBToLinear().lerp(new THREE.Color(c),.13);
function weave(kind) {
  // Liten sömlös väv-/läderstruktur, utan externa bilder eller nätverksberoende.
  const n=64,data=new Uint8Array(n*n*4);
  let seed=kind==='denim'?13:kind==='cloth'?81:53;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grain=(seed>>>24)/255-.5;
    const w=kind==='denim'?Math.sin((x+y)*Math.PI/2)*.028+Math.sin(y*Math.PI)*.014:
      kind==='cloth'?Math.cos(x*Math.PI)*Math.cos(y*Math.PI)*.035:0;
    const v=Math.max(0,Math.min(255,Math.floor(238+255*(w+grain*.045))));
    const i=4*(y*n+x);data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;
  }
  const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
  return t;
}

// En kontinuerlig, skulpterad elliptisk kropp. Konturer anges i snitt och interpoleras mjukt.
function loft(rings, circum=20, steps=20) {
  const shape=new THREE.CatmullRomCurve3(rings.map(([y,rx,rz])=>new THREE.Vector3(rx,y,rz)),false,'centripetal');
  const offsets=new THREE.CatmullRomCurve3(rings.map(([y,rx,rz,z=0])=>new THREE.Vector3(0,y,z)),false,'centripetal');
  const position=[],uv=[],idx=[];
  for(let i=0;i<=steps;i++){
    const t=i/steps,{x:rx,y,z:rz}=shape.getPoint(t),cz=offsets.getPoint(t).z;
    for(let j=0;j<=circum;j++){
      const a=2*Math.PI*j/circum;
      position.push(Math.max(.001,rx)*Math.cos(a),y,cz+Math.max(.001,rz)*Math.sin(a));
      uv.push(j/circum,t);
    }
  }
  for(let i=0;i<steps;i++)for(let j=0;j<circum;j++){
    const a=i*(circum+1)+j,b=a+circum+1;idx.push(a,b,a+1,b,b+1,a+1);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  // Slut ihop normalen över UV-sömmen.
  const {array:n}=g.attributes.normal;
  for(let i=0;i<=steps;i++){const a=i*(circum+1)*3,b=a+circum*3;
    const v=new THREE.Vector3(n[a]+n[b],n[a+1]+n[b+1],n[a+2]+n[b+2]).normalize();
    n.set(v.toArray(),a);n.set(v.toArray(),b);}
  return g;
}

// Ett hårlock som en asymmetrisk, avsmalnande skulpterad slinga med krökt tvärsnitt.
function hairLock(points) {
  const curve=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)),false,'centripetal');
  const widths=new THREE.CatmullRomCurve3(points.map((p,i)=>new THREE.Vector3(p[3],p[4],i)),false,'centripetal');
  const pos=[],uv=[],idx=[],colors=[],rows=20,cols=20;
  for(let i=0;i<=rows;i++){
    const t=i/rows,c=curve.getPoint(t),axis=curve.getTangent(t).normalize(),w=widths.getPoint(t);
    const outward=c.clone().sub(new THREE.Vector3(0,.045,.01)).normalize();
    const lateral=new THREE.Vector3().crossVectors(axis,outward).normalize();
    const radial=new THREE.Vector3().crossVectors(lateral,axis).normalize();
    for(let j=0;j<=cols;j++){
      const a=j/cols*2*Math.PI;
      const ridge=.0029*Math.sin(a*7+Math.sin(t*5)*.8)*Math.sin(Math.PI*t);
      const p=c.clone().addScaledVector(lateral,Math.cos(a)*Math.max(.001,w.x+ridge))
        .addScaledVector(radial,Math.sin(a)*Math.max(.001,w.y+ridge));
      const shade=.94+.055*Math.sin(a*7+Math.sin(t*5)*.8);
      colors.push(shade,shade,shade);pos.push(...p.toArray());uv.push(j/cols,t);
    }
  }
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const a=i*(cols+1)+j,b=a+cols+1;idx.push(a,b,a+1,b,b+1,a+1);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();return g;
}

export function makeWorkerAvatar({ denim = 0x36435c } = {}) {
  const root = new THREE.Group();root.name='Worker';root.userData.class='worker';
  const dt=weave('denim'),ct=weave('cloth'),lt=weave('leather');
  const mat=(c,roughness=.86,metalness=0,tex=null)=>new THREE.MeshStandardMaterial({color:color(c),roughness,metalness,
    ...(tex?{map:tex,bumpMap:tex,bumpScale:.00035}:{})});
  const skin=mat(0xe9a276,.73),ear=mat(0xca8b65,.8),lip=mat(0x9c5e40,.8),hair=mat(0x41251a,.72),
    locks=[mat(0x5b321e,.7),mat(0x634027,.7),mat(0x53301e,.72)],eye=mat(0x211c1a,.61),glint=mat(0xffeddb,.45),
    shirt=mat(0xdac29a,.91,0,ct),cuff=mat(0xcbb187,.9,0,ct),blue=mat(denim,.92,0,dt),
    seam=mat(0x777e8a,.92,0,dt),deep=mat(0x2d374a,.91,0,dt),stitch=mat(0xa58a65,.9),
    leather=mat(0x8c512e,.8,0,lt),boot=mat(0x69402b,.83,0,lt),sole=mat(0x352a25),brass=mat(0xbe924c,.48,.25);
  locks.forEach(m=>{m.vertexColors=true;});
  const ball=new THREE.SphereGeometry(1,20,14);
  const add=(g,geom,m,x=0,y=0,z=0)=>{
    const o=new THREE.Mesh(geom,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o;
  };
  const oval=(g,m,x,y,z,a,b,c,rot=0)=>{
    const o=add(g,ball,m,x,y,z);o.scale.set(a,b,c);o.rotation.z=rot;return o;
  };
  const rounded=(g,m,x,y,z,w,h,d,r)=>add(g,new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z);
  const curve=(g,m,points,r=.006)=>{
    const p=new THREE.CatmullRomCurve3(points.map(x=>new THREE.Vector3(...x)));
    return add(g,new THREE.TubeGeometry(p,14,r,6,false),m);
  };
  const form=(g,m,rings)=>add(g,loft(rings),m);
  const pin=(name,x,y,z=0)=>{const g=new THREE.Group();g.name=name;g.userData.joint=name;g.position.set(x,y,z);root.add(g);return g;};
  const HIP=.735, SHOULDER=1.30;
  // Taperade byxben med veck runt skaft och individuella boots.
  for(const [side,x] of [['L',-.136],['R',.136]]){
    const l=pin('Leg'+side,x,HIP);
    form(l,blue,[[-.56,0,0],[-.54,.12,.128],[-.50,.129,.135,.002],[-.44,.119,.13,.009],[-.32,.124,.144,.012],[-.19,.139,.147,.014],[-.05,.14,.146],[.015,.10,.10],[.035,0,0]]);
    const sx=side==='L'?-1:1;
    curve(l,deep,[[sx*.114,-.13,-.062],[sx*.116,-.27,-.052],[sx*.105,-.48,-.065]],.003);
    curve(l,seam,[[sx*.117,-.13,-.058],[sx*.119,-.27,-.049],[sx*.107,-.48,-.06]],.003);
    form(l,seam,[[-.563,0,0],[-.56,.116,.127],[-.545,.132,.14],[-.505,.132,.14],[-.493,.126,.136],[-.49,0,0]]);
    // Hela skon har en formad tå, vrist och sammanhängande läderskaft.
    form(l,boot,[[-.72,0,0,-.055],[-.70,.117,.186,-.055],[-.65,.128,.187,-.055],[-.61,.12,.151,-.025],[-.565,.105,.112,.002],[-.545,.075,.08,.008],[-.54,0,0]]);
    rounded(l,sole,0,-.714,-.055,.248,.041,.354,.020);
    curve(l,leather,[[-.096,-.68,-.10],[-.081,-.669,-.21],[0,-.672,-.238],[.079,-.669,-.21],[.096,-.68,-.1]],.006);
    rounded(l,leather,0,-.608,-.13,.137,.077,.034,.016);
    for(let i=0;i<3;i++)curve(l,deep,[[-.049,-.582-i*.023,-.141],[0,-.576-i*.023,-.15],[.049,-.582-i*.023,-.141]],.005);
  }
  // Kontinuerlig tröja och midja. Overallen följer kroppen snarare än att ligga som en låda.
  form(root,blue,[[.715,0,0],[.736,.192,.127],[.795,.256,.174],[.88,.249,.175],[.956,.22,.158],[.99,.18,.13],[1.01,0,0]]);
  form(root,shirt,[[.852,0,0],[.91,.222,.153],[1.01,.243,.171],[1.16,.252,.18],[1.275,.245,.155],[1.355,.188,.127],[1.386,.09,.09],[1.39,0,0]]);
  // Bib-panelen är en välvd form med rundade hörn, ficka och små sömmar.
  form(root,blue,[[.90,.11,.015,-.165],[.93,.178,.033,-.157],[1.055,.176,.035,-.173],[1.18,.169,.028,-.161],[1.21,.153,.019,-.153],[1.225,0,0,-.148]]);
  rounded(root,blue,0,1.055,-.205,.202,.144,.036,.034);
  curve(root,seam,[[-.086,1.115,-.224],[-.089,1.019,-.224],[-.05,.994,-.223],[.05,.994,-.223],[.089,1.019,-.224],[.086,1.115,-.224]],.0045);
  curve(root,stitch,[[-.08,1.116,-.229],[0,1.11,-.23],[.08,1.116,-.229]],.0038);
  for(const x of [-.137,.137]){
    // Remmen böjer sig över axeln så den inte ser ut som en friliggande bit.
    curve(root,blue,[[x,1.15,-.184],[x,1.245,-.169],[x,1.34,-.117],[x,1.37,0],[x,1.32,.12],[x,1.17,.155],[x,.99,.157]],.037);
    curve(root,seam,[[x-.020,1.16,-.208],[x-.020,1.25,-.196],[x-.020,1.34,-.14]],.004);
    oval(root,brass,x,1.178,-.214,.026,.026,.013);
    oval(root,deep,x,1.178,-.227,.007,.007,.003);
    rounded(root,blue,x>0?.192:-.192,.846,-.154,.128,.126,.065,.028);
    curve(root,stitch,[[x>0?.135:-.135,.895,-.183],[x>0?.19:-.19,.882,-.193],[x>0?.24:-.24,.856,-.17]],.004);
  }
  form(root,leather,[[.823,0,0],[.83,.237,.179],[.847,.25,.185],[.876,.25,.185],[.896,.237,.178],[.9,0,0]]);
  rounded(root,brass,0,.861,-.194,.065,.055,.025,.009);
  rounded(root,leather,0,.861,-.21,.038,.03,.012,.006);
  rounded(root,leather,-.189,.872,-.205,.111,.138,.074,.025);
  rounded(root,boot,-.189,.923,-.246,.112,.055,.023,.012);
  oval(root,brass,-.189,.901,-.26,.012,.012,.006);
  // Manschett och handflata med separata tumkonturer; axeln ligger nära kroppen under rörelse.
  for(const [side,x] of [['L',-.289],['R',.289]]){
    const a=pin('Arm'+side,x,SHOULDER);
    form(a,shirt,[[-.25,0,0],[-.24,.097,.101],[-.18,.108,.107],[-.095,.114,.11],[-.023,.113,.11],[.047,.082,.08],[.071,0,0]]);
    form(a,cuff,[[-.252,0,0],[-.25,.100,.105],[-.237,.113,.117],[-.195,.113,.117],[-.182,.105,.111],[-.18,0,0]]);
    form(a,skin,[[-.427,0,0],[-.411,.063,.071],[-.38,.074,.078],[-.299,.079,.081],[-.238,.08,.083],[-.22,0,0]]);
    rounded(a,leather,0,-.414,0,.163,.08,.167,.031);
    oval(a,boot,0,-.501,-.009,.088,.105,.086);
    oval(a,leather,side==='L'?.054:-.054,-.481,-.055,.037,.059,.046);
    curve(a,leather,[[-.047,-.50,-.08],[0,-.513,-.098],[.046,-.5,-.08]],.0045);
  }
  oval(root,skin,0,1.388,-.006,.095,.105,.09);
  const h=pin('Head',0,1.615,-.01);
  // Huvudet har en rund, sammanhängande kontur: haka, kinder, tinning, panna.
  const faceGeom=loft([[-.262,0,0,-.02],[-.239,.109,.106,-.025],[-.181,.175,.157,-.025],
    [-.105,.223,.201,-.009],[-.023,.251,.221],[.067,.257,.219,.006],[.15,.22,.202,.017],[.23,.155,.149,.025],[.26,0,0,.03]],36,56);
  const fp=faceGeom.attributes.position,colors=[];
  for(let i=0;i<fp.count;i++){
    const x=fp.getX(i),y=fp.getY(i),z=fp.getZ(i),front=THREE.MathUtils.smoothstep(-z,.075,.19);
    const gauss=(cx,cy,w,d)=>Math.exp(-(((x-cx)/w)**2)-(((y-cy)/d)**2));
    // Näsryggen och kinderna är formade i själva huvudytan.
    const tip=gauss(0,-.047,.048,.045),bridge=gauss(0,.01,.031,.083);
    const cheek=gauss(-.124,-.086,.072,.077)+gauss(.124,-.086,.072,.077);
    fp.setZ(i,z-front*(.061*tip+.023*bridge+.013*cheek));
    const blush=front*cheek*.13;
    colors.push(1,1-blush*.64,1-blush*.91);
  }
  faceGeom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));faceGeom.computeVertexNormals();
  const faceMat=skin.clone();faceMat.vertexColors=true;add(h,faceGeom,faceMat);
  oval(h,skin,0,-.045,-.245,.039,.037,.036);
  for(const x of [-.241,.241]){
    oval(h,skin,x,-.036,.007,.055,.076,.044);
    oval(h,ear,x*1.065,-.035,-.014,.026,.043,.017);
  }
  for(const x of [-.098,.098]){
    const e=oval(h,eye,x,.009,-.211,.026,.041,.009);
    e.rotation.y=-x*.55;
    oval(h,glint,x-.007,.022,-.221,.005,.006,.0025);
    curve(h,hair,[[x-.04,.078,-.193],[x-.014,.091,-.204],[x+.026,.080,-.197]],.011);
  }
  // Mjuk liten asymmetrisk leendeform, inte en ritad påklistrad mun.
  curve(h,lip,[[-.053,-.119,-.192],[-.025,-.139,-.201],[.018,-.14,-.205],[.056,-.118,-.195]],.006);
  // Hårbas: kontinuerlig svängd form med högre hårfäste mot pannan.
  const capPos=[],capUv=[],capIdx=[],nr=22,nc=36;
  for(let i=0;i<=nr;i++){
    const f=i/nr;
    for(let j=0;j<=nc;j++){
      const a=j/nc*2*Math.PI,front=Math.max(0,-Math.sin(a));
      const edge=1.90-.70*Math.pow(front,1.7);
      const t=.001+f*edge;
      const rx=.275+.007*Math.cos(a*3+f*2);
      capPos.push(rx*Math.sin(t)*Math.cos(a),.047+.265*Math.cos(t),.027+.244*Math.sin(t)*Math.sin(a));
      capUv.push(j/nc,f);
    }
  }
  for(let i=0;i<nr;i++)for(let j=0;j<nc;j++){const a=i*(nc+1)+j,b=a+nc+1;capIdx.push(a,a+1,b,b,a+1,b+1);}
  const cap=new THREE.BufferGeometry();cap.setAttribute('position',new THREE.Float32BufferAttribute(capPos,3));cap.setAttribute('uv',new THREE.Float32BufferAttribute(capUv,2));cap.setIndex(capIdx);cap.computeVertexNormals();
  add(h,cap,hair);
  // Lockarna löper i samma riktning från sidbenan, med avsmalnande spets och skulpterad kurvatur.
  const curls=[
    [[-.231,.051,-.068,.009,.009],[-.215,.145,-.143,.058,.043],[-.132,.229,-.174,.086,.055],[-.021,.218,-.223,.084,.056],[.088,.151,-.205,.052,.034],[.15,.133,-.165,.008,.006]],
    [[-.224,.168,.002,.01,.009],[-.171,.265,-.035,.067,.041],[-.037,.294,-.091,.083,.05],[.095,.252,-.136,.081,.049],[.176,.181,-.15,.042,.029],[.205,.151,-.112,.005,.006]],
    [[-.203,.20,.108,.012,.012],[-.129,.292,.076,.081,.047],[.018,.304,.033,.091,.051],[.16,.232,-.004,.073,.04],[.233,.128,-.021,.009,.009]],
    [[-.232,.082,-.009,.01,.014],[-.26,.139,.042,.050,.034],[-.243,.209,.101,.060,.036],[-.18,.258,.139,.055,.032],[-.091,.267,.17,.008,.009]],
    [[.143,.23,.118,.008,.009],[.219,.178,.103,.057,.032],[.258,.091,.05,.05,.03],[.249,.017,.007,.027,.023],[.236,-.039,-.012,.003,.006]],
    [[-.142,.238,.174,.008,.009],[-.054,.253,.207,.061,.038],[.066,.213,.231,.065,.035],[.158,.118,.206,.051,.028],[.192,.029,.175,.005,.006]]
  ];
  curls.forEach((p,i)=>add(h,hairLock(p),locks[i%locks.length]));
  // Mjuka polisonger och mindre parti vid sidbenan bryter den jämna hårkanten.
  for(const x of [-.236,.236]) oval(h,hair,x,.015,-.047,.031,.067,.039,x<0?-.22:.22);
  add(h,hairLock([[-.249,.063,-.018,.006,.007],[-.257,.118,-.048,.035,.023],[-.209,.181,-.083,.042,.026],[-.16,.22,-.11,.005,.005]]),locks[0]);
  // Baka ihop delarnas statiska geometri per material och rörlig led. Färre draw calls i
  // multiplayer och på sikt NPC-kön, utan att förlora de individuella animationerna.
  const sourceGeometries=new Set();
  for(const group of [root,...root.children.filter(o=>o.isGroup)]){
    const materials=new Map();
    for(const o of group.children.slice()){
      if(!o.isMesh)continue;
      o.updateMatrix();
      const geometry=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
      geometry.clearGroups();geometry.applyMatrix4(o.matrix);
      sourceGeometries.add(o.geometry);
      if(!materials.has(o.material))materials.set(o.material,[]);
      materials.get(o.material).push(geometry);group.remove(o);
    }
    for(const [m,gs] of materials){
      const combined=BufferGeometryUtils.mergeBufferGeometries(gs,false);
      if(!combined)throw Error('Worker geometry merge failed');
      add(group,combined,m);gs.forEach(g=>g.dispose());
    }
  }
  sourceGeometries.forEach(g=>g.dispose());
  return root;
}

export function destroyWorkerAvatar(root) {
  const geo=new Set(),mats=new Set(),tex=new Set();
  root.traverse(o=>{if(o.isMesh){geo.add(o.geometry);mats.add(o.material);}});
  mats.forEach(m=>{if(m.map)tex.add(m.map);if(m.bumpMap)tex.add(m.bumpMap);m.dispose();});
  geo.forEach(g=>g.dispose());tex.forEach(t=>t.dispose());
}
