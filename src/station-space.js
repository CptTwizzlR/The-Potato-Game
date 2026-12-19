// Omvandla stationens lokala mått till världen. I startskjulet vrids västbänkarna
// ett kvarts varv så att deras framsida (+z) pekar ut i mittgången.
export const stationYaw = (s) => s.turn ? Math.PI / 2 : 0;
export const stationPoint = (s, x, y, z) => s.turn
  ? [s.x + z, y, s.z - x]
  : [s.x + x, y, s.z + z];
export const stationArea = (s, part, { x, y, z, w, d }) => ({
  part, xyz: stationPoint(s, x, y, z), w: s.turn ? d : w, d: s.turn ? w : d,
});
export const stationBounds = (s, x, z, w, d) => {
  const { xyz: [wx, , wz], w: ww, d: wd } = stationArea(s, null, { x, y: 0, z, w, d });
  return [wx - ww / 2, wx + ww / 2, wz - wd / 2, wz + wd / 2];
};
