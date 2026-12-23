// Spelbar gårdsplan – samma tomt för värd, gäst och Singleplayer.
import * as THREE from 'three';
import { scene, M, box, cyl, ctex } from './engine.js';
import { addCollider } from './collision.js';
import { PLACE } from './config.js';
import { yardLayout } from './yard-layout.js';
export const YARD = yardLayout(PLACE);
let built=false;
function groundMaterial(colors,tileSize,w,d) {
  let seed=1329;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const texture=ctex(256,256,(c,w,h)=>{
    c.fillStyle=colors[0];c.fillRect(0,0,w,h);
    for(let i=0;i<4800;i++){
      c.fillStyle=colors[1+Math.floor(rand()*(colors.length-1))];
      c.globalAlpha=.35+rand()*.45;
      c.beginPath();c.ellipse(rand()*w,rand()*h,1+rand()*2.5,.4+rand()*1.3,rand()*Math.PI,0,Math.PI*2);c.fill();
    }
  });
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(w/tileSize,d/tileSize);
  return M(0xffffff,{map:texture,roughness:1,metalness:0});
}
function ground(group,x0,x1,z0,z1,colors,y,name,tile=3) {
  const w=x1-x0,d=z1-z0;
  const g=new THREE.Mesh(new THREE.PlaneGeometry(w,d),groundMaterial(colors,tile,w,d));
  g.name=name;g.rotation.x=-Math.PI/2;g.position.set((x0+x1)/2,y,(z0+z1)/2);
  g.receiveShadow=true;group.add(g);return g;
}
export function buildYard() {
  if(!YARD||built)return;
  built=true;
  const y=YARD,group=new THREE.Group();group.name='Starter yard';scene.add(group);
  scene.background=new THREE.Color(0xa6c9df);scene.fog.color.set(0xa6c9df);
  const meadow=['#68864a','#819954','#56763f','#759049','#9b9e62'];
  const gravel=['#b5a080','#d0bfa1','#8f826f','#bca98b','#e2ccb0'];
  ground(group,y.x0-32,y.x1+32,y.z0-35,y.z1+28,meadow,-.09,'Rolling meadow',4);
  ground(group,y.x0,y.x1,y.z0,y.z1,meadow,-.035,'Grass yard',3);
  const a=y.pathX-y.pathWidth/2,b=y.pathX+y.pathWidth/2;
  ground(group,a,b,y.hd+1.35,y.z1+2.6,gravel,-.012,'Customer gravel path',2);
  ground(group,y.x0-13,y.x1+13,y.z1+1.2,y.z1+5.6,gravel,-.020,'Country road',4);
  const w=y.work;
  ground(group,w.x-w.w/2,w.x+w.w/2,w.z-w.d/2,w.z+w.d/2,gravel,-.012,'Work yard gravel',2);
  ground(group,b-.12,y.right+2.35,y.hd+.75,y.hd+2.35,gravel,-.010,'Service path',2);
  ground(group,y.right+.55,y.right+2.35,w.z+w.d/2-.2,y.hd+2.35,gravel,-.011,'Work yard connection',2);
  // Samma gräddvita emalj och olivgröna text som på skyltarna inne.
  const plaque=ctex(512,128,(c,w,h)=>{
    c.fillStyle='#efe4c9';c.fillRect(0,0,w,h);
    c.strokeStyle='#46533b';c.lineWidth=7;c.strokeRect(7,7,w-14,h-14);
    c.fillStyle='#46533b';c.textAlign='center';c.textBaseline='middle';c.font='700 54px "Barlow Condensed",sans-serif';
    c.fillText('WORK YARD',w/2,h/2);
  });
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.95,.49),new THREE.MeshBasicMaterial({map:plaque}));
  sign.rotation.y=Math.PI/2;sign.position.set(y.right+.32,2.1,1.3);group.add(sign);
  // En rustik tomtgräns, med öppning mot kundernas väg. Spelaren stannar på sin tomt.
  const wood=M(0x9b7850,{roughness:.96,metalness:0});
  const planks=[],posts=[];
  function fence(x0,z0,x1,z1){
    const len=Math.hypot(x1-x0,z1-z0),n=Math.ceil(len/2.5),rot=Math.atan2(-(z1-z0),x1-x0);
    for(let i=0;i<=n;i++)posts.push([x0+(x1-x0)*i/n,.54,z0+(z1-z0)*i/n,0,.14,1.08,.14]);
    for(const h of [.35,.76])planks.push([(x0+x1)/2,h,(z0+z1)/2,rot,len,.11,.08]);
  }
  fence(y.x0,y.z0,y.x1,y.z0);fence(y.x0,y.z0,y.x0,y.z1);fence(y.x1,y.z0,y.x1,y.z1);
  fence(y.x0,y.z1,a-.18,y.z1);fence(b+.18,y.z1,y.x1,y.z1);
  const instance=(shapes,mat,name)=>{
    const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat,shapes.length),o=new THREE.Object3D();
    shapes.forEach(([x,h,z,ry,sx,sy,sz],i)=>{o.position.set(x,h,z);o.rotation.set(0,ry,0);o.scale.set(sx,sy,sz);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});
    mesh.name=name;mesh.receiveShadow=mesh.castShadow=true;group.add(mesh);
  };
  instance(posts,wood,'Boundary fence posts');instance(planks,wood,'Boundary fence rails');
  for(const z of [y.z0,y.z1])addCollider(y.x0-1,y.x1+1,z-.08,z+.08,1.1);
  for(const x of [y.x0,y.x1])addCollider(x-.08,x+.08,y.z0-1,y.z1+1,1.1);
  // Låga växtlighetsgrupper utanför gränsen ger djup utan att bli hinder i gården.
  const trunk=M(0x6e5137,{roughness:1}),leaf=[M(0x506f36,{roughness:1}),M(0x76944e,{roughness:1}),M(0x90a45c,{roughness:1})];
  for(let i=0;i<14;i++){
    const side=i%3, x=side===0?y.x0-3.5-(i%2)*2:side===1?y.x1+4+(i%2)*2:y.x0+4+i*(y.x1-y.x0)/14;
    const z=side===2?y.z0-4: y.z0+3+i*(y.z1-y.z0)/14;
    const h=2.9+(i%5)*.57; const tree=new THREE.Group();tree.position.set(x+Math.sin(i*9.17)*1.3,0,z+Math.cos(i*5.7)*1.5);group.add(tree);
    cyl(.12,.22,h,trunk,0,h/2,0,tree,8);
    for(let j=0;j<3;j++){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),leaf[(i+j)%3]);m.position.set((j-1)*.52,h+.15+(j%2)*.7,(j%2)*.4);m.scale.set(1.35,1.50,1.3);m.castShadow=true;tree.add(m);}
  }
}
