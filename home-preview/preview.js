import * as THREE from 'three';
import {buildHome2} from '../src/neighborhood-home2.js';
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0xbfd2d0);
scene.add(new THREE.HemisphereLight(0xfff2d9,0x82968a,.85));
const light=new THREE.DirectionalLight(0xffe6c6,1.55);light.position.set(-7,13,12);light.target.position.set(3.75,0,3.10);light.castShadow=true;light.shadow.mapSize.set(2048,2048);Object.assign(light.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.1,far:35});light.shadow.normalBias=.018;light.shadow.bias=-.0002;scene.add(light,light.target);
const fill=new THREE.DirectionalLight(0xd0e7f2,.32);fill.position.set(10,8,-9);scene.add(fill);
const home=buildHome2(scene),camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.05,110);
function box(c,x,y,z,w,h,d){
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:new THREE.Color(c).convertSRGBToLinear(),roughness:.92}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;
}
const plinth=box(0x9aaa82,3.75,-.10,3.22,10.1,.18,8.85);
const path=box(0xb2a28b,5.4,.001,7.30,1.26,.025,1.6);
for(let i=0;i<5;i++)box(0xc2b39a,5.4,.021,6.65+.30*i,1.22,.025,.27);
const insideLight=new THREE.PointLight(0xffe2b5,1.30,8,2);insideLight.position.set(2.7,2.14,3.8);scene.add(insideLight);
const cams={exterior:{p:[-5.3,8.5,14.4],t:[3.7,2.65,3.1],fov:42,v:'exterior'},rear:{p:[-7,8.5,-8.5],t:[3.75,2.8,3.1],fov:42,v:'exterior'},ground:{p:[10.7,17.2,12.6],t:[3.7,1.0,3.1],fov:41,v:'ground'},upper:{p:[10.7,19.5,12.6],t:[3.7,3.1,3.1],fov:41,v:'upper'},inside:{p:[3.9,1.75,5.75],t:[.8,1.55,1.45],fov:77,v:'exterior'}};
let current='exterior';
function draw(mode=current){current=mode;const c=cams[mode];home.setView(c.v);camera.position.set(...c.p);camera.fov=c.fov;camera.updateProjectionMatrix();camera.lookAt(...c.t);insideLight.visible=mode==='inside';light.intensity=mode==='inside'?.7:1.55;renderer.render(scene,camera);document.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.camera===mode));document.getElementById('caption').textContent=mode==='inside'?'Eye-level interior · metric proportions':'Concept model · not published'}
document.querySelectorAll('button').forEach(b=>b.onclick=()=>draw(b.dataset.camera));window.addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;draw()});window.homeDraw=draw;draw();
