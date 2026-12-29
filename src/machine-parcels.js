// Visuell layout för stora maskinkollin på befintlig paketpall.
// Påsar och små kartonger behåller sin tidigare skala. Begränsat antal
// synliga paket är bara en illustration; orderlistan är alltid auktoritativ.
export const largeMachineParcel=o=>['machine','bulkModule'].includes(o?.kind);
export function mailboxParcelLayout(orders){
  const arrived=orders.filter(o=>o.arrived);
  const large=arrived.filter(largeMachineParcel).slice(0,2);
  const regular=arrived.filter(o=>!largeMachineParcel(o));
  const result=[];
  // Pallens bredd 1,62 m; en stor maskinlåda använder halva pallen.
  const sides=[-.40,.40];
  for(let i=0;i<large.length;i++)result.push({order:large[i],x:sides[i],z:0,y:.19,w:.74,h:.72,d:.9,large:true});
  if(!large.length){
    for(let i=0;i<Math.min(regular.length,8);i++){
      const layer=Math.floor(i/6);
      result.push({order:regular[i],x:((i%3)-1)*.52,z:(Math.floor(i/3)%2)*.48-.24,y:.2+layer*.35,w:.47,h:.26,d:.43});
    }
    return result;
  }
  // Små kollin på ledig halvpall först och sedan ovanpå lådorna.
  const cells=[];
  for(let i=large.length;i<2;i++)for(const z of [-.24,.24])cells.push({x:sides[i],z,y:.19});
  for(let i=0;i<large.length;i++)for(const z of [-.24,.24])cells.push({x:sides[i],z,y:.92});
  for(let i=0;i<Math.min(cells.length,regular.length);i++)result.push({order:regular[i],...cells[i],w:.47,h:.26,d:.43});
  return result;
}
