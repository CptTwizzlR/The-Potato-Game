import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {normalizeQuantizedPosition} from './neighborhood-home3-asset.js';

// GLB innehåller endast möbler. Dörrar, rum, hiss och lådornas mekanik ägs av spelmodellen.
let loading;
export function loadHotelFurnitureScene(){
 if(!loading){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const url=window.__MODELS?.['hotel-furniture']||(import.meta.env.DEV?'/models/hotel-furniture.glb':'models/hotel-furniture.glb');
  loading=loader.loadAsync(url).catch(e=>{loading=null;throw e;});
 }
 return loading;
}
export function installHotelFurniture(model,scene){
 if(model.furnitureReady)return true;
 const templates=new Map(),tinted=new Map();
 for(const part of model.assetParts){
  if(templates.has(part.asset))continue;
  const source=scene.getObjectByName(part.asset);
  if(!source)throw Error('Missing hotel furniture: '+part.asset);
  templates.set(part.asset,source);
 }
 // Ingen reservmodell döljs förrän samtliga möbeltyper verifierats.
 const visuals=model.assetParts.map(part=>{
  const visual=templates.get(part.asset).clone(true);
  visual.name='Blender '+part.asset;
  visual.position.set(0,0,0);visual.rotation.set(0,0,0);visual.scale.set(...part.scale);
  visual.traverse(m=>{
   if(!m.isMesh)return;
   normalizeQuantizedPosition(m.geometry);
   m.castShadow=true;m.receiveShadow=true;
   const recolor=mat=>{
    if(!mat.name.startsWith('HotelTint')||!part.tint)return mat;
    const key=mat.uuid+':'+part.tint;if(!tinted.has(key)){const c=mat.clone();c.color=new THREE.Color(part.tint).convertSRGBToLinear();tinted.set(key,c);}return tinted.get(key);
   };
   m.material=Array.isArray(m.material)?m.material.map(recolor):recolor(m.material);
  });
  return {part,visual};
 });
 for(const {part,visual} of visuals){
  // Lådan har kvar sin rörliga pivot; endast dess visuella delar byts.
  for(const old of part.group.children)if(old!==part.keep)old.visible=false;
  part.group.add(visual);part.visual=visual;
 }
 // Gruppera återkommande statiska modeller per våningsplan och material. Instanserna
 // delar samma GLB-buffertar; bara lådorna behöver vara individuella rörliga objekt.
 model.root.updateMatrixWorld(true);
 const parents=new Set([...model.levels.map(l=>l.g),model.grounds]),batches=new Map();
 for(const {part,visual} of visuals){
  if(['NightDrawer','WardrobeDoor'].includes(part.asset))continue;
  let parent=part.group.parent;while(parent&&!parents.has(parent))parent=parent.parent;
  if(!parent)continue;
  const inv=parent.matrixWorld.clone().invert();
  visual.traverse(m=>{
   if(!m.isMesh||Array.isArray(m.material))return;
   const key=parent.uuid+':'+m.geometry.uuid+':'+m.material.uuid;
   if(!batches.has(key))batches.set(key,{parent,geometry:m.geometry,material:m.material,items:[]});
   batches.get(key).items.push({matrix:inv.clone().multiply(m.matrixWorld),source:m});
  });
 }
 let instances=0;
 for(const {parent,geometry,material,items} of batches.values()){
  if(items.length<2)continue;
  const mesh=new THREE.InstancedMesh(geometry,material,items.length);
  mesh.name='Hotel furniture instances';mesh.castShadow=true;mesh.receiveShadow=true;
  // r128 har inte individuella instansgränser; beräkna en gemensam sfär i golvets koordinater.
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const bounds=new THREE.Box3();
  for(let i=0;i<items.length;i++){
   mesh.setMatrixAt(i,items[i].matrix);bounds.union(geometry.boundingBox.clone().applyMatrix4(items[i].matrix));items[i].source.visible=false;
  }
  mesh.instanceMatrix.needsUpdate=true;
  // Three r128:s frustumkoll på instansmesh är inaktiverad som standard. Använd en separat geometri
  // för den gemensamma sfären så att kollision och övriga enskilda möbler inte påverkas.
  mesh.geometry=geometry.clone();mesh.geometry.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());mesh.frustumCulled=true;
  parent.add(mesh);instances+=items.length;
 }
 model.furnitureInstanced=instances;model.furnitureReady=true;return true;
}
export function attachHotelFurniture(model){
 if(typeof window==='undefined')return Promise.resolve(false);
 return loadHotelFurnitureScene().then(g=>{
  if(!model.root.parent)return false;
  return installHotelFurniture(model,g.scene);
 }).catch(e=>{console.warn('Hotel furniture failed to load; using fallback.',e);return false;});
}
