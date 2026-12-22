// Samma synliga golvrutnät för stationer, band och robotarmar.
import * as THREE from 'three';
import { scene } from './engine.js';
import { roomBounds } from './station-layout.js';
import { FACTORY_GRID } from './config.js';
const cell = FACTORY_GRID.cell; // samma världsrutnät som placeringssnäppet, även efter vridning
const [left,right,back,front]=roomBounds;
const cursor = new THREE.Vector2();
const gridMat = new THREE.ShaderMaterial({
  transparent:true, depthWrite:false, extensions:{derivatives:true},
  uniforms:{ cursor:{value:cursor}, cell:{value:cell}, conveyor:{value:0} },
  vertexShader:`
    varying vec2 floorXZ;
    void main(){
      vec4 world=modelMatrix*vec4(position,1.0); floorXZ=world.xz;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
  fragmentShader:`
    varying vec2 floorXZ;
    uniform vec2 cursor;
    uniform float cell;
    uniform float conveyor;
    float lines(vec2 p,float width){
      vec2 edge=abs(fract(p+0.5)-0.5)/max(fwidth(p),vec2(.0001));
      return 1.0-smoothstep(0.0,width,min(edge.x,edge.y));
    }
    void main(){
      float major=lines(floorXZ/mix(1.0,cell*3.0,conveyor),1.15);
      float minor=lines(floorXZ/cell,.84);
      float fade=1.0-smoothstep(2.6,4.0,length(floorXZ-cursor));
      gl_FragColor=vec4(.91,.97,.86,fade*max(major*.62,minor*mix(.32,.095,conveyor)));
    }`,
});
const grid = new THREE.Mesh(new THREE.PlaneGeometry(right-left,front-back),gridMat);
grid.rotation.x=-Math.PI/2;
grid.position.set((left+right)/2,.022,(back+front)/2);
grid.visible=false; grid.raycast=()=>{};
export function showFloorGrid(x,z,conveyor=false){if(!grid.parent)scene.add(grid);grid.visible=true;cursor.set(x,z);gridMat.uniforms.conveyor.value=conveyor?1:0;}
export function hideFloorGrid(){grid.visible=false;}
