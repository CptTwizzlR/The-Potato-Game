import * as THREE from 'three';
import {buildHome1} from '../src/neighborhood-home1.js';
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0xbfd2d0);
scene.add(new THREE.HemisphereLight(0xfff2d9,0x82968a,.85));
const light=new THREE.DirectionalLight(0xffe6c6,1.55);light.position.set(-7,13,12);light.target.position.set(3.75,0,3.10);light.castShadow=true;light.shadow.mapSize.set(2048,2048);Object.assign(light.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.1,far:35});light.shadow.normalBias=.018;light.shadow.bias=-.0002;scene.add(light,light.target);
const fill=new THREE.DirectionalLight(0xd0e7f2,.32);fill.position.set(10,8,-9);scene.add(fill);
const home=buildHome1(scene),camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.05,110);
const ground=new THREE.Mesh(new THREE.CylinderGeometry(9,9,.2,64),new THREE.MeshStandardMaterial({color:new THREE.Color(0x8aa468).convertSRGBToLinear(),roughness:1}));ground.position.set(3.2,-.11,3.5);ground.receiveShadow=true;scene.add(ground);
const path=new THREE.Mesh(new THREE.BoxGeometry(1.3,.03,3.2),new THREE.MeshStandardMaterial({color:new THREE.Color(0xc2b39a).convertSRGBToLinear(),roughness:1}));path.position.set(3.25,.0,9.2);path.receiveShadow=true;scene.add(path);
const cams={exterior:{p:[-4.6,4.6,16.2],t:[3.1,2.2,3.6],fov:40},rear:{p:[13,6.2,-7.5],t:[3.4,2.1,3.1],fov:42},shed:{p:[-5.2,2.3,4.6],t:[-.3,1.15,1.9],fov:46},plan:{p:[9.6,12.6,13.2],t:[3.1,.6,3.1],fov:37,v:'plan'},loft:{p:[9.0,8.6,13.6],t:[3.2,2.0,2.6],fov:38,v:'loft'},inside:{p:[1.15,2.0,5.75],t:[5.0,1.45,3.5],fov:78},kitchen:{p:[4.1,1.9,5.7],t:[.6,1.25,3.6],fov:74}};
let current='exterior';
function draw(mode=current){current=mode;const c=cams[mode],indoors=mode==='inside'||mode==='kitchen';home.setView(c.v);camera.position.set(...c.p);camera.fov=c.fov;camera.updateProjectionMatrix();camera.lookAt(...c.t);light.intensity=indoors?.7:1.55;renderer.render(scene,camera);document.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.camera===mode))}
document.querySelectorAll('button').forEach(b=>b.onclick=()=>draw(b.dataset.camera));window.addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;draw()});window.homeDraw=draw;draw();
