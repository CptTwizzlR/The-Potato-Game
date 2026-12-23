// Tomtens koordinater beror bara på lokalen, inte på spelarens sparning.
export function yardLayout(place) {
  if (!place.shopDivider) return null;
  const left=place.x0 ?? -place.w/2, right=left+place.w, hd=place.d/2;
  const door=left+7, lane=place.salesWall.laneX ?? place.salesWall.doorX;
  const exit=place.salesWall.exitX ?? lane;
  return {
    left,right,hd,x0:left-22,x1:right+10,z0:-hd-8,z1:hd+20.5,
    pathX:(lane+exit)/2,pathWidth:Math.abs(exit-lane)+1.8,
    customerZ:hd+20.9,
    field:{x0:door-17.5,x1:door-1.5,z0:hd+3,z1:hd+18},
    work:{x:right+4.75,z:0,w:7.5,d:12},
  };
}
export function outdoorsAt(y,x,z) {
  return !!y && (x<y.left || x>y.right || Math.abs(z)>y.hd);
}
export function yardContains(y,x,z,margin=0) {
  return !!y && x>=y.x0-margin && x<=y.x1+margin && z>=y.z0-margin && z<=y.z1+margin;
}
