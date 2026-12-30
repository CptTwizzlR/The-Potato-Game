import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';

// Den gällande spelkollisionen och den procedurala reservmodellen är separata från GLB:s utseende.
// Vi byter bara synliga objekt när hela modellen och samtliga dörrleder verkligen har laddats.
let loading;
function loadHome3Model(){
 if(!loading){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const url=window.__MODELS?.home3||(import.meta.env.DEV?'/models/home3.glb':'models/home3.glb');
  loading=loader.loadAsync(url).catch(err=>{loading=null;throw err;});
 }
 return loading;
}
// r128:s CPU-raycast läser normaliserade heltalspositioner som råa värden.
// GPU:n visar dem i rätt skala, men culling/raycast måste se de faktiska värdena.
export function normalizeQuantizedPosition(geometry){
 const p=geometry.getAttribute('position');if(!p?.normalized)return false;
 const a=p.isInterleavedBufferAttribute?p.data.array:p.array;
 const max=a instanceof Int8Array?127:a instanceof Uint8Array?255:a instanceof Int16Array?32767:a instanceof Uint16Array?65535:a instanceof Int32Array?2147483647:a instanceof Uint32Array?4294967295:0;
 if(!max)return false;
 const out=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){out[i*3]=Math.max(-1,p.getX(i)/max);out[i*3+1]=Math.max(-1,p.getY(i)/max);out[i*3+2]=Math.max(-1,p.getZ(i)/max);}
 geometry.setAttribute('position',new THREE.BufferAttribute(out,3));geometry.computeBoundingBox();geometry.computeBoundingSphere();return true;
}
export function installHome3Visual(model,asset){
 if(model.blenderRoot)return model.blenderRoot;
 const mapped=model.doors.map((door,i)=>({door,asset:asset.getObjectByName('Door_'+i)}));
 if(mapped.length!==4||mapped.some(({door:d,asset:a})=>!a||Math.abs(a.position.x-d.a)>.012||Math.abs(a.position.y-model.ground)>.012||Math.abs(a.position.z-d.fixed)>.012))throw new Error('Home 3: dörrlederna i GLB matchar inte spelmodellen.');
 const fallback=[...model.root.children],lights=[];
 model.root.traverse(m=>{if(m.isPointLight)lights.push(m);});
 // Behåll det befintliga ljuset även när reservmodellens grupper döljs.
 for(const l of lights)model.root.attach(l);
 asset.name='Home 3 Blender visual';asset.position.set(0,0,0);
 asset.traverse(m=>{if(m.isMesh){normalizeQuantizedPosition(m.geometry);m.castShadow=!m.material.transparent;m.receiveShadow=true;}});
 model.root.add(asset);model.blenderRoot=asset;
 const sync=()=>{
  for(const {door:d,asset:a} of mapped){
   if(d.garage){a.scale.y=d.panel.scale.y;a.position.y=model.ground+d.panel.position.y;}
   else a.rotation.y=d.pivot.rotation.y;
  }
 };
 const oldToggle=model.toggleDoor.bind(model);
 model.toggleDoor=(...args)=>{const result=oldToggle(...args);sync();return result;};
 const oldView=model.setView.bind(model);
 model.setView=(mode='exterior',...args)=>{
  oldView(mode,...args);
  const show=mode==='walk'||mode==='exterior';
  asset.visible=show;
  if(show)for(const child of fallback)child.visible=false;
  for(const l of lights)l.visible=mode==='walk';
 };
 model.setView('walk');sync();
 model.root.userData.home3BlenderReady=true;
 return asset;
}
export function attachHome3Visual(model){
 if(typeof window==='undefined')return Promise.resolve(null);
 return loadHome3Model().then(g=>{
  if(!model.root.parent)return null;
  return installHome3Visual(model,g.scene.clone(true));
 }).catch(error=>{
  // Fallbacken är komplett och interaktiv även vid en saknad eller korrumperad GLB.
  console.warn('Home 3 GLB could not load; using the existing house.',error);
  return null;
 });
}
