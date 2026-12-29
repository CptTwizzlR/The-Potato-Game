import {bulkUnlocked} from './bulk-factory-rules.js';
// Provisoriska steg i befintliga researchträd, inte ersättare för Inventor-upptäckten.
export const INDUSTRIAL_BULK_RESEARCH='industrial_bulk_design';
export const ROBOTIC_BULK_RESEARCH='robotic_bulk_handling';
export function bulkTierResearchReady(G,tier){
  if(!bulkUnlocked(G))return false;
  const done=G.research?.done||[];
  if(tier===3)return true;
  if(tier===4)return done.includes(INDUSTRIAL_BULK_RESEARCH)&&done.includes('robotic_handling')&&done.includes('prototype_bench');
  return false;
}
export function bulkTierRequirement(G,tier){
  if(!Number.isInteger(tier)||tier<1||tier>4)return 'Unknown equipment.';
  if(!bulkUnlocked(G))return 'Bulk Production Lines required';
  const done=G.research?.done||[];
  if(tier>=3&&!done.includes(INDUSTRIAL_BULK_RESEARCH))return 'Industrial Bulk Design required';
  if(tier===4&&(!done.includes('robotic_handling')||!done.includes(ROBOTIC_BULK_RESEARCH)||!done.includes('prototype_bench')))return 'Robotic Bulk Handling required';
  return null;
}
