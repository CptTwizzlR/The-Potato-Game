import * as THREE from 'three';
import {BufferGeometryUtils} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {createHome,HOME_SPECS} from './neighborhood-homes-detail.js';
import {attachHome3Visual} from './neighborhood-home3-asset.js';
import {createObsidian} from './neighborhood-obsidian.js';
import {createMillhaven} from './neighborhood-millhaven.js';
import {createWarehouse,WAREHOUSES} from './neighborhood-warehouses.js';
import {createOffice,OFFICE_SPECS} from './neighborhood-offices.js';
import {FARMSTEAD_SPECS,createFarmsteadBuilding} from './neighborhood-farmstead.js';
import {createCountryPub} from './neighborhood-pub.js';
import {createHotel} from './neighborhood-hotel.js';
import {attachHotelFurniture} from './neighborhood-hotel-assets.js';
import {DETAILED_BUILDINGS,detailedOrigin} from './neighborhood-layout.js';
// Batching inom grupper behåller dörrarnas separata leder samt våningsplan.
export function batchDetailedGeometry(g){
 for(const child of [...g.children])if(!child.isMesh)batchDetailedGeometry(child);
 const by=new Map();for(const m of g.children)if(m.isMesh&&!m.userData.dynamic&&!Array.isArray(m.material)){let k=m.material.uuid;if(!by.has(k))by.set(k,[]);by.get(k).push(m);}
 for(const list of by.values())if(list.length>1){let geos=list.map(m=>{m.updateMatrix();const q=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();q.applyMatrix4(m.matrix);return q;});let geometry=BufferGeometryUtils.mergeBufferGeometries(geos);geos.forEach(q=>q.dispose());if(!geometry)continue;const mesh=new THREE.Mesh(geometry,list[0].material);for(const m of list)g.remove(m);g.add(mesh);}
}
export function buildDetailedBuilding(parent,b,terrain){
 if(!DETAILED_BUILDINGS[b.id])return null;
 const obsidian=b.id==='robotics-lab',millhaven=b.id==='factory',hotel=b.id==='hotel',pub=b.id==='country-pub',warehouse=!!WAREHOUSES[b.id],office=!!OFFICE_SPECS[b.id],farmstead=!!FARMSTEAD_SPECS[b.id],model=obsidian?createObsidian(parent):millhaven?createMillhaven(parent):hotel?createHotel(parent,{site:true}):pub?createCountryPub(parent):warehouse?createWarehouse(parent,b.id):office?createOffice(parent,b.id):farmstead?createFarmsteadBuilding(parent,b.id):createHome(parent,HOME_SPECS.find(s=>s.id===Number(b.id.split('-')[1])),{site:true});
 const origin={...detailedOrigin(b),y:terrain.padLevel[b.id]};if(!hotel){const shape=DETAILED_BUILDINGS[b.id];model.bounds={minX:shape.x0-1.6,maxX:shape.x1+1.6,minZ:shape.z0-1.6,maxZ:shape.z1+1.6};}model.root.position.set(origin.x,origin.y,origin.z);model.root.name=b.name;
 model.setView(hotel?'world':'walk');model.batchStatics?.();batchDetailedGeometry(model.root);model.root.traverse(m=>{if(m.isMesh){m.castShadow=(!obsidian&&!millhaven&&!hotel&&!pub&&!warehouse&&!office&&!farmstead&&!['cottage-4','cottage-5'].includes(b.id))||!m.material.transparent;m.receiveShadow=true;}});
 if(b.id==='cottage-3')model.blenderLoad=attachHome3Visual(model);
 if(hotel)model.furnitureLoad=attachHotelFurniture(model);
 // Ytterfasaden ska fortfarande visa taket; hotellvindsplanet visas i helhet först inne.
 return {b,origin,model,hotel,office:office||millhaven||obsidian};
}
