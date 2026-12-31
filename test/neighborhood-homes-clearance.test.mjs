import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createHome,HOME_SPECS} from '../src/neighborhood-homes-detail.js';
import {createNavigation} from '../src/neighborhood-homes-navigation.js';

const house=(id,clearance=true)=>createHome(new THREE.Group(),HOME_SPECS.find(s=>s.id===id),{clearance});
const center=c=>[(c.x0+c.x1)/2,(c.z0+c.z1)/2];
function at(m,f,x,z){return m.colliders[f].find(c=>{const [cx,cz]=center(c);return Math.abs(cx-x)<.011&&Math.abs(cz-z)<.011&&c.tag!=='wall'});}
const overlaps=(a,b)=>a.x0<b.x1-.001&&a.x1>b.x0+.001&&a.z0<b.z1-.001&&a.z1>b.z0+.001;
function pulls(m,f,x,z,dir,amount=.65){
 const chair=at(m,f,x,z);assert.ok(chair,'chair collider '+x+' '+z);
 const area={...chair,z0:chair.z0+Math.min(0,dir*amount),z1:chair.z1+Math.max(0,dir*amount)};
 assert.ok(m.regions.some(r=>area.x0>=r.x0+.06&&area.x1<=r.x1-.06&&area.z0>=r.z0+.06&&area.z1<=r.z1-.06), 'pullout inside room');
 assert.ok(!m.colliders[f].some(c=>c!==chair&&overlaps(area,c)), 'clear chair pullout');
}
test('Home3: matstol kan dras ut, matbord lämnar minst 80 cm till garageväggen',()=>{
 const m=house(3),table=at(m,0,5.38,4.42);assert.ok(table);
 assert.ok(6.8-.065-table.x1>=.80);
 pulls(m,0,5.38,3.64,-1);
 const old=house(3,false),oldTable=at(old,0,5.55,4.42);
 assert.ok(6.8-.065-oldTable.x1<.70);
 const sofa=at(m,0,1.45,3.22),coffee=at(m,0,1.45,4.25);assert.ok(coffee.z0-sofa.z1>=.38);
 const bed=at(m,0,4.98,.71);assert.ok(2.22-.065-bed.z1>=.86);
 const n=createNavigation(m);for(const d of m.doors)m.toggleDoor(d,true);
 n.at(5.62,2.52);n.move(0,-.8);assert.ok(n.z<2.10,'actual bedroom passage');
 n.at(.93,2.36);n.move(0,-.7);assert.ok(n.z<1.98,'actual bathroom passage');
});
test('Home4: rättvända stolar i uterum och veranda har minst 65 cm fritt dragut',()=>{
 const m=house(4),tz=2.55+3.67*.50,tx=-2.56+.76;
 pulls(m,0,tx,tz-.64,-1);pulls(m,0,tx,tz+.64,1);
 pulls(m,0,10.58,4.25,-1);pulls(m,0,10.58,5.57,1);
 const old=house(4,false),oldChair=at(old,0,-2.56+.63,2.55+3.67*.68+.64);
 assert.ok(6.22-.065-oldChair.z1<.30);
 assert.ok(at(m,0,10.58,4.92).x0-(9.1+.065)>=.80);
 pulls(m,0,8.10,1.65,-1);pulls(m,1,.57,6.17,-1);
});
test('Home4 och Home5: badrum ryms i ursprunglig byggnad, större gångyta och soffborden fristående',()=>{
 for(const id of [4,5]){
  const m=house(id),old=house(id,false),s=m.s;
  assert.deepEqual(m.regions,old.regions);
  const bath=m.rooms.find(r=>r.name==='Bathroom');assert.equal(bath.floor,0);assert.ok(Math.abs(bath.z-1.80)<.001);
  const n=createNavigation(m);for(const d of m.doors)m.toggleDoor(d,true);
  n.at(.93,2.40);n.move(0,-.7);assert.ok(n.z<2.1,'actual bathroom entrance '+id);
  const cx=id===5?1.48:s.w*.23,cz=s.d*.5,
   sofa=at(m,0,cx,cz-.47+(id===5?.38:.32)),coffee=at(m,0,cx,cz+.38+(id===5?.58:.52));
  assert.ok(sofa.z0-2.165>=.80,'room behind sofa '+id);assert.ok(coffee.z0-sofa.z1>=.40);
 }
});
test('Home5: 80 cm sovrumspassage, full dörröppning och stadig plats i verkstad/skjul',()=>{
 const m=house(5),bed=at(m,1,5.48,1.10),left=at(m,1,.82,1.16);
 assert.ok(bed.x0-(m.stair.x1+.20+.065)>=.85);
 assert.ok((m.stair.x0-.20-.065)-left.x1>=1.0);
 pulls(m,1,.57,5.87,-1);
 const wardrobe=at(m,1,1.50,6.65);assert.ok(wardrobe?.tag==='wardrobe');
 const n=createNavigation(m);for(const d of m.doors)m.toggleDoor(d,true);
 n.at(3.36,.72,1);n.move(-1.48,0);assert.ok(n.x<2.1,'left bedroom door clear');
 n.at(3.36,.72,1);n.move(1.37,0);assert.ok(n.x>4.6,'right bedroom door clear');
 // In the small garden shed and workshop, clear working aisle kept between the wall and shelves.
 const shed=m.regions.find(r=>r.name==='shed'),workshop=m.regions.find(r=>r.name==='workshop');
 const sh=m.colliders[0].find(c=>c.tag==='shed'&&c.z1>5),ws=m.colliders[0].find(c=>c.tag==='workshop'&&c.z1>5);
 assert.ok(sh.x0-(shed.x0+.065)>=.90);assert.ok(ws.x0-(workshop.x0+.065)>=2.0);
});

test('Badrumsdörrarna öppnar utåt så de inte går genom duschglaset',()=>{
 for(const id of [3,4,5]){
  const m=house(id),bath=m.doors.find(d=>d.floor===0&&d.label==='Interior'&&Math.abs(d.x-.93)<.01);
  assert.ok(bath&&bath.turn===-1);m.toggleDoor(bath,true);
  m.root.updateMatrixWorld(true);
  const leaf=new THREE.Box3().setFromObject(bath.panel);assert.ok(leaf.max.z>bath.fixed+.70);
  // Sample the actual panel axis plus local thickness. The blue leaf stands diagonally
  // rather than using an over-wide axis-aligned bounding box beside the bookcase.
  const length=bath.q-bath.a,angle=bath.openAngle||Math.PI/2;
  for(let turn=0;turn<=angle+.001;turn+=angle/12)for(let t=.025;t<length-.009;t+=.025){
   const half=t>length-.25?.135:.073;
   for(const thickness of [-half,0,half]){
    const x=bath.a+Math.cos(turn)*t-Math.sin(turn)*thickness,z=bath.fixed+Math.sin(turn)*t+Math.cos(turn)*thickness;
    if(z<bath.fixed+.06)continue;
    assert.ok(!m.colliders[0].some(c=>c.tag!=='wall'&&x>c.x0+.002&&x<c.x1-.002&&z>c.z0+.002&&z<c.z1-.002),'clear swinging bath leaf '+id);
   }
  }
 }
});
