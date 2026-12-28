// Butikens presentation av manuell utrustning, utan att ändra inköpsreglerna.
export function stationUpgradeOffer({level,pending=false}) {
  if(level>=2)return 'owned';
  return pending?'pending':'available';
}
export function handToolOffer({level,starterPending=false,toolPending=false,next=false,researchBlocked=false}) {
  if(toolPending)return 'pending';
  if(level<2)return starterPending?'waiting-upgrade':'upgrade-required';
  if(!next)return 'owned';
  return researchBlocked?'research-required':'available';
}
export const showsEquipmentImage=state=>['owned','pending','available'].includes(state);
