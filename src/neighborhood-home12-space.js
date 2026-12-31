// Planmått i lokala meter. Modeller och navigering läser samma mått så att
// möblernas synliga fotavtryck, sittplatser och kollisionsytor inte glider isär.
export const home1Space={
  dining:{x:2.30,z:4.44,w:.82,d:.60,chairs:[{x:2.30,z:3.85,turn:0},{x:2.30,z:5.03,turn:Math.PI}],chairW:.46,chairD:.44},
  bed:{x:1.31,z:1.79,w:1.38,d:2.03,turn:Math.PI/2},
  nightstand:{x:.53,z:.64,w:.45,d:.44,turn:Math.PI/2},
  wardrobe:{x:3.47,z:.49,w:.66,d:.50},
  doors:{bed:[2.68,3.63],bath:[4.16,5.10]},
  shed:{x0:-1.85,post:.08,roofCenter:-.94,roofY:2.36,roofLen:2.20,slope:.29}
};
export const home2Space={
  dining:{x:2.35,z:2.65,w:1.12,d:.72,chairs:[{x:1.38,z:2.65,turn:-Math.PI/2},{x:3.32,z:2.65,turn:Math.PI/2},{x:1.98,z:3.28,turn:0},{x:2.72,z:3.28,turn:0}],chairW:.48,chairD:.48},
  coffee:{x:2.37,z:4.67,w:.60,d:.58},
  beds:[{x:.44,z:.25,w:1.60,d:1.90},{x:.46,z:3.24,w:1.35,d:1.90}],
  desk:{x:5.44,z:.58,w:1.40,d:.48,chairX:5.19,chairZ:1.07},
  bathWall:2.08,bathEnd:2.02,bathDoor:[5.05,6.00],
  bedroomDoors:[[2.04,2.99],[3.57,4.52]]
};
export function centeredBox(x,z,w,d){return {x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2};}
export function turnedBox(x,z,w,d,turn=0){
  const c=Math.abs(Math.cos(turn)),s=Math.abs(Math.sin(turn));
  return centeredBox(x,z,c*w+s*d,c*d+s*w);
}
export function diningBoxes(s){return [centeredBox(s.x,s.z,s.w,s.d),...s.chairs.map(c=>turnedBox(c.x,c.z,s.chairW,s.chairD,c.turn))];}
