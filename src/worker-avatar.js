// Konceptprototyp: rundad, uttrycksfull arbetare i blå hängselbyxor.
// Gemensam modell för lokal Worker och dennes co-op-repliker. Varje instans äger sin geometri.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export function makeWorkerAvatar({ denim = 0x36435c } = {}) {
  const root = new THREE.Group();
  root.name = 'Worker';
  root.userData.class = 'worker';
  const mat = (color, roughness = .86, metalness = 0) => new THREE.MeshStandardMaterial({ color: new THREE.Color(color).convertSRGBToLinear().lerp(new THREE.Color(color),.14), roughness, metalness });
  const skin = mat(0xe4ae79,.7), cheeks = mat(0xc98962,.78), hair = mat(0x56301c),
    hairLight = mat(0x65402a), eye = mat(0x302721,.44), glint = mat(0xffe6c6,.4),
    shirt = mat(0xdac29a), cuff = mat(0xd3b587), blue = mat(denim), seam = mat(0x647088),
    deep = mat(0x29354a), leather = mat(0x8c512e), boot = mat(0x75452d),
    sole = mat(0x362b24), brass = mat(0xb68b41,.49,.28);
  const ball = new THREE.SphereGeometry(1,24,16);
  const add = (g, geom, material, x,y,z) => {
    const m = new THREE.Mesh(geom,material); m.position.set(x,y,z);
    m.castShadow=true; m.receiveShadow=true; g.add(m); return m;
  };
  const oval = (g, m, x,y,z, a,b,c,rot=0) => {
    const o=add(g,ball,m,x,y,z); o.scale.set(a,b,c);o.rotation.z=rot;return o;
  };
  function rounded(g,m,x,y,z,w,h,d,r) {
    return add(g,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z);
  }
  function lathe(g,m,x,y,z,profile,depth=1) {
    const o=add(g,new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),24),m,x,y,z);
    o.scale.z=depth;return o;
  }
  function tube(g,m,points,r=.01) {
    const p=new THREE.CatmullRomCurve3(points.map(x=>new THREE.Vector3(...x)));
    return add(g,new THREE.TubeGeometry(p,16,r,6,false),m,0,0,0);
  }
  function pin(name,x,y,z=0) {
    const g=new THREE.Group();g.name=name;g.userData.joint=name;g.position.set(x,y,z);root.add(g);return g;
  }
  const HIP=.74, SHOULDER=1.30;
  // Ben och boots roterar runt höften, precis som den gamla modellen.
  for (const [side,x] of [['L',-.137],['R',.137]]) {
    const leg=pin('Leg'+side,x,HIP);
    lathe(leg,blue,0,0,.008,[[0,-.55],[.093,-.545],[.118,-.52],[.119,-.42],[.124,-.32],[.138,-.19],[.138,-.07],[.102,.017],[0,.028]],1.07);
    tube(leg,deep,[[x<0?-.11:.11,-.15,-.065],[x<0?-.108:.108,-.32,-.06],[x<0?-.103:.103,-.48,-.06]],.004);
    lathe(leg,seam,0,-.515,.008,[[0,-.034],[.122,-.034],[.13,-.023],[.13,.027],[.12,.038],[0,.038]],1.04);
    rounded(leg,boot,0,-.607,-.008,.24,.139,.249,.043);
    oval(leg,boot,0,-.655,-.072,.128,.081,.19);
    rounded(leg,sole,0,-.715,-.061,.252,.049,.345,.024);
    rounded(leg,leather,0,-.578,-.126,.15,.025,.025,.007);
    for(let i=0;i<2;i++) tube(leg,deep,[[-.055,-.59-i*.025,-.142],[0,-.587-i*.025,-.15],[.055,-.59-i*.025,-.142]],.006);
  }
  // Tröja, mjuk bål, hängselbyxor med bröstficka och remmar.
  rounded(root,blue,0,.827,0,.509,.235,.351,.104);
  rounded(root,shirt,0,1.116,.005,.506,.46,.327,.134);
  rounded(root,blue,0,.955,-.006,.47,.30,.34,.105);
  rounded(root,blue,0,1.082,-.152,.345,.32,.083,.038);
  rounded(root,deep,0,1.046,-.194,.186,.126,.023,.011);
  tube(root,seam,[[-.08,1.095,-.222],[-.08,.998,-.222],[.08,.998,-.222],[.08,1.095,-.222]],.005);
  for (const x of [-.145,.145]) {
    const strap=rounded(root,blue,x,1.255,-.137,.085,.234,.058,.02);
    strap.rotation.z=x*.30;
    rounded(root,blue,x,1.373,.002,.088,.048,.29,.018);
    rounded(root,blue,x,1.218,.142,.086,.30,.046,.017);
    oval(root,brass,x,1.219,-.179,.028,.028,.013);
    tube(root,seam,[[x-.026,1.34,-.165],[x-.025,1.26,-.175],[x-.024,1.22,-.183]],.004);
  }
  rounded(root,leather,0,.864,-.168,.465,.06,.043,.014);
  rounded(root,brass,0,.865,-.198,.064,.052,.025,.008);
  rounded(root,leather,-.197,.908,-.197,.107,.145,.081,.02);
  rounded(root,boot,-.197,.949,-.244,.105,.054,.019,.008);
  oval(root,brass,-.197,.929,-.257,.013,.013,.006);
  // Axelpunkter behåller handinteraktionens räckvidd. Ärmen och synlig underarm är separata.
  for (const [side,x] of [['L',-.302],['R',.302]]) {
    const arm=pin('Arm'+side,x,SHOULDER);
    lathe(arm,shirt,0,0,0,[[0,-.253],[.094,-.25],[.102,-.207],[.108,-.12],[.107,-.048],[.079,.02],[0,.047]],1.03);
    lathe(arm,cuff,0,-.218,-.002,[[0,-.029],[.098,-.029],[.111,-.02],[.111,.023],[.102,.033],[0,.033]],1.03);
    oval(arm,skin,0,-.315,0,.078,.137,.079);
    rounded(arm,leather,0,-.405,0,.163,.077,.166,.024);
    oval(arm,boot,0,-.497,-.01,.087,.107,.092);
    oval(arm,leather,side==='L'?.053:-.053,-.477,-.063,.038,.057,.044);
  }
  oval(root,skin,0,1.385,0,.092,.105,.095);
  const head=pin('Head',0,1.608,-.005);
  // Större huvud, rund haka, ögon och skulpterad sidbena.
  oval(head,skin,0,-.002,0,.254,.258,.222);
  // En mjuk sammanhängande ansiktsform; ingen separat klump för hakan.
  for(const x of [-.237,.237]){
    oval(head,skin,x,-.036,0,.058,.082,.043);
    oval(head,cheeks,x*1.065,-.032,-.023,.024,.043,.015);
  }
  oval(head,skin,0,-.047,-.222,.052,.049,.044);
  for(const x of [-.094,.094]){
    oval(head,eye,x,.004,-.206,.024,.036,.012);
    oval(head,glint,x-.005,.018,-.217,.006,.008,.004);
    tube(head,hair,[[x-.038,.071,-.194],[x-.011,.084,-.206],[x+.026,.077,-.199]],.012);
  }
  tube(head,cheeks,[[-.047,-.113,-.203],[0,-.126,-.22],[.049,-.113,-.203]],.008);
  oval(head,hair,0,.105,.047,.269,.213,.233);
  // Hårlockar med överlappande, avlånga former. Pannan och ögonen förblir fria.
  oval(head,hairLight,-.079,.174,-.094,.181,.076,.152,.30);
  oval(head,hair, .064,.205,-.077,.164,.083,.147,-.28);
  oval(head,hair,.147,.158,-.058,.113,.083,.151,-.58);
  oval(head,hair,-.181,.097,-.04,.093,.125,.158,.22);
  oval(head,hair,.192,.088,-.017,.087,.122,.153,-.20);
  oval(head,hair,-.033,.225,.038,.16,.095,.16,.22);
  tube(head,hairLight,[[-.181,.206,-.138],[-.107,.249,-.15],[-.015,.247,-.162],[.075,.192,-.203]],.012);
  tube(head,hairLight,[[.061,.264,-.06],[.135,.221,-.14],[.189,.150,-.17]],.011);
  return root;
}

export function destroyWorkerAvatar(root) {
  const geo=new Set(),mats=new Set();
  root.traverse(o=>{if(o.isMesh){geo.add(o.geometry);mats.add(o.material);}});
  geo.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
}
