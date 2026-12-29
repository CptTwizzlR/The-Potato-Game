import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {M,mat,box,cyl,mesh,ctex} from './engine.js';
import {potato,flesh,cutProgress} from './potato.js';
import {trayLayout,trayCell} from './station-space.js';

// En gemensam modellfamilj med samma arbetsyta, knivslag, spakaxel och varuspår som tidigare.
const olive=M(0x687746,{metalness:.28,roughness:.62}),old=M(0x85805a,{metalness:.28,roughness:.78}),
  dark=M(0x28362a,{roughness:.67}), yellow=M(0xe4b436,{roughness:.51}),
  steel=M(0xc5cfd1,{metalness:.59,roughness:.37}),worn=M(0x909a98,{metalness:.49,roughness:.73}),
  glass=M(0xa6d3db,{transparent:true,opacity:.23,depthWrite:false,roughness:.19,metalness:.1,side:T.DoubleSide});
const wood=M(0xffffff,{roughness:.81,map:ctex(256,128,c=>{
  c.fillStyle='#bd925f';c.fillRect(0,0,256,128);
  for(let i=0;i<32;i++){c.strokeStyle=i%4?'#ad805444':'#e0b68088';c.beginPath();for(let x=0;x<=256;x+=8)c.lineTo(x,i*4+Math.sin(x*.025+i)*1.6);c.stroke();}
  for(let i=0;i<15;i++){c.strokeStyle='#694e2e33';c.beginPath();c.moveTo(32+i*13,28+(i*19)%72);c.lineTo(35+i*13,43+(i*19)%72);c.stroke();}
})});
const cache=new Map();
function round(p,m,w,h,d,x,y,z,r=.009) {
  const k=[w,h,d,r].join('/');
  if(!cache.has(k))cache.set(k,new RoundedBoxGeometry(w,h,d,2,r));
  return mesh(cache.get(k),m,x,y,z,p);
}
function bolt(p,x,y,z,r=.011) {
  return cyl(r,r,.017,steel,x,y,z,p,8).rotation.x=Math.PI/2;
}
export function buildSlicingBoard(parent){
  const board=new T.Group();board.name='Slicing board';parent.add(board);
  const oldBoard=round(board,wood,.74,.055,.48,-.12,.9475,1.05,.014);
  const pro=new T.Group();pro.name='Improved board frame';board.add(pro);
  round(pro,dark,.74,.033,.48,-.12,.939,1.05,.016);
  round(pro,wood,.61,.038,.438,-.12,.956,1.05,.010);
  for(const s of [-1,1]) {
    round(pro,olive,.065,.033,.432,-.12+s*.336,.952,1.05,.009);
    round(pro,dark,.024,.004,.09,-.12+s*.336,.970,1.05,.002);
  }
  const g=new T.Group();g.name='Basic or chef knife';parent.add(g);
  const grip=round(g,M(0x64462f),.031,.034,.13,0,.045,.13,.011);
  const betterGrip=round(g,olive,.034,.039,.153,0,.049,.142,.014);
  // Knivens egg ligger kvar vid lokalt Y=0, så det befintliga verkliga snittet träffas.
  const sh=new T.Shape();sh.moveTo(-.13,-.035);sh.lineTo(.11,-.035);sh.lineTo(.13,-.024);sh.lineTo(.10,.024);sh.lineTo(-.115,.035);sh.lineTo(-.13,.027);sh.closePath();
  const geo=new T.ExtrudeGeometry(sh,{depth:.006,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:1,steps:1});geo.rotateY(-Math.PI/2);geo.translate(.003,0,0);
  const blade=mesh(geo,steel,0,.035,-.05,g);
  const bolster=round(g,steel,.033,.04,.021,0,.049,.069,.004);
  for(let i=0;i<2;i++){
    const riv=cyl(.0055,.0055,.004,steel,.018,.048,.12+i*.045,g,8);riv.rotation.z=Math.PI/2;
  }
  round(betterGrip,yellow,.034,.036,.012,0,0,.065,.005);
  betterGrip.visible=bolster.visible=pro.visible=false;
  return {g,board,grip,blade,betterGrip,bolster,boardStyle(upgraded){oldBoard.visible=!upgraded;pro.visible=upgraded;}};
}
export function styleSlicerPress(g,arm,grid,n,{w,PRESS_Z:z,PRESS_Y:y,PAN_Y:pan,LANE_GAP:gap}){
  const large=n>2, paint=large?olive:old;g.name=large?'Manual five-lane guarded press':'Manual two-lane lever press';
  // De befintliga smala metallbenen är bultade i de bredare gjutna gavlarna.
  // Inspektionsöppningen är fri: riktiga skivor faller i den riktiga brickan.
  for(const s of [-1,1]){
    const x=s*(w/2-.037);
    round(g,paint,.105,.038,.50,x,.944,z,.008);
    round(g,paint,.087,.33,.125,x,1.115,z-.15,.012);
    round(g,paint,.09,.425,.103,x,1.27,z-.15,.014);
    round(g,paint,.08,.09,.33,x,y-.038,z,.008);
    bolt(g,x,1.40,z-.09,.019);bolt(g,x,1.03,z+.145);
    cyl(.044,.044,.03,steel,x, y+.39,z-.15,g,18).rotation.z=Math.PI/2;
    if(large){
      // Sidoskydd med fri framsida, synligt tryckgaller och arbetsvaror.
      round(g,glass,.012,.24,.31,x+s*.042,y+.12,z+.015,.004);
      round(g,dark,.025,.026,.32,x+s*.045,y+.24,z+.015,.005);
    }
  }
  // Bakre tväraxel binder gavlar och spak. Inga extra rörliga delar i spelstatus.
  cyl(.021,.021,w-.04,steel,0,y+.39,z-.15,g,18).rotation.z=Math.PI/2;
  round(grid,paint,w-.065,.048,.29,0,.065,0,.009);
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*gap;
    round(grid,steel,.145,.026,.19,x,-.037,0,.007);
    for(let k=0;k<4;k++)box(.003,.018,.012,dark,x+(k-1.5)*.032,.094,.121,grid);
  }
  // Rundat grepp sitter på samma verkliga spak, och följer dess rotation.
  round(arm,large?dark:olive,.068,.064,.175,0,0,.443,.026);
  round(arm,yellow,.068,.062,.025,0,0,.52,.009);
  // Pressens verkliga fångbricka; framkant låg så utmatningen aldrig döljs.
  round(g,steel,w-.038,.022,.032,0,pan+.012,z+.265,.008);
  for(const s of [-1,1])round(g,steel,.026,.072,.46,s*(w/2-.03),pan+.026,z+.03,.008);
  if(large)round(g,paint,w-.04,.075,.05,0,y-.045,z-.207,.009);
}
// Butikens produktbilder visar exempel i samma koordinater som de riktiga spelobjekten.
// Ingen falsk vara i världen: denna funktion körs endast för fristående katalogmodeller.
export function populateSlicingPreview(s,p,level,toolSlot){
  const item=(i,pos,cut=false)=>{
    const g=new T.Group();g.position.set(...pos);p.add(g);g.add(new T.Mesh(potato(i).whole,flesh));
    if(cut)cutProgress({g,stage:1,shape:i},1,{x:0,y:0,z:0});
  };
  for(const side of ['in','out']){
    const t=trayLayout(s,side);
    for(let i=0;i<Math.min(t.cap,3);i++)item(i,trayCell(t,i),side==='out');
  }
  if(level>=3){const n=level===3?2:5;for(let i=0;i<n;i++)item(i+3,toolSlot('skiv',i,level-3));}
  else item(4,[-.12,.975,1.05]);
}
