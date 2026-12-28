import * as THREE from 'three';
import { box, ctex, M } from './engine.js';

// One sign family for production stations and auxiliary fixtures.
export function stationSignTexture(title, { caption = '', number, pixelWidth = 512 } = {}) {
  const tx = ctex(pixelWidth, 160, (c,w,h) => {
    c.fillStyle='#485240'; c.fillRect(0,0,w,h);
    c.fillStyle='#f5ebce'; c.fillRect(5,5,w-10,h-10);
    for(const [inset, radius, color, stroke] of [[11,12,'#4a533d',3],[18,8,'#a08251',1.5]]) {
      c.strokeStyle=color; c.lineWidth=stroke; c.beginPath();
      c.roundRect(inset,inset,w-2*inset,h-2*inset,radius); c.stroke();
    }
    const numbered=number!=null;
    c.textAlign='center'; c.textBaseline='middle';
    if(numbered) {
      c.fillStyle='#485240'; c.beginPath(); c.arc(76,80,46,0,2*Math.PI); c.fill();
      c.strokeStyle='#d7bc82'; c.lineWidth=1.5;
      c.beginPath(); c.arc(76,80,40,0,2*Math.PI); c.stroke();
      c.fillStyle='#f5ebce'; c.font='700 58px Georgia,serif'; c.fillText(number,76,83);
      c.textAlign='left';
    }
    const x=numbered?137:w/2, max=w-(numbered?179:65);
    c.fillStyle='#374330'; c.font='700 55px Georgia,serif'; c.fillText(title,x,caption?62:82,max);
    if(caption) {
      c.fillStyle='#69543a'; c.font='700 28px Trebuchet MS,sans-serif';
      c.fillText(caption,x,113,max);
    }
  });
  tx.name='Station enamel: '+title;
  return tx;
}

const plaques=new Map();
export function mountFixturePlaque(group,title,{x=0,y,z,yaw=0,pitch=0,width=1,height=width*.305,caption='',twoSided=false}){
  const key=JSON.stringify([title,caption]);
  if(!plaques.has(key))plaques.set(key,new THREE.MeshBasicMaterial({map:stationSignTexture(title,{caption}),toneMapped:false}));
  const plaque=new THREE.Group();
  plaque.name=title+' plaque'; plaque.position.set(x,y,z); plaque.rotation.set(pitch,yaw,0);
  group.add(plaque);
  box(width+.021,height+.016,.025,M(0x485240,{roughness:.8}),0,0,0,plaque);
  for (const dir of twoSided?[-1,1]:[1]) {
    const face=new THREE.Mesh(new THREE.PlaneGeometry(width,height),plaques.get(key));
    face.position.z=dir*.013; face.rotation.y=dir<0?Math.PI:0; plaque.add(face);
  }
  return plaque;
}

// Samma namnskyltshöjd som stationerna i startskjulet, men på möbelns
// egna bakre stolpar. Tillhör möbelns grupp och följer därför även flytt/rotation.
export function mountFixtureStationSign(group,title,{baseY,z,width,material,yaw=0,caption='',twoSided=false,postOffset=width*.44}){
  const y=2.62, height=width*.305, lower=y-height/2;
  for(const x of [-postOffset,postOffset])
    box(.045,lower-baseY+.06,.045,material,x,(baseY+lower+.06)/2,z,group);
  return mountFixturePlaque(group,title,{y,z,width,height,yaw,caption,twoSided});
}
