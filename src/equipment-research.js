const tools={
  in:['washing_tub','rinse_trough'],
  skal:['crank_peeler','big_crank_peeler'],
  skiv:['lever_slicer','multi_blade_slicer'],
  fry:['double_fry_basket','triple_fry_basket'],
  krydd:['batch_shaker','carousel_shaker'],
  pase:['heat_sealer','double_heat_sealer'],
};
const generalMachines={2:'modern_machine_tools',3:'industrial_line_design',4:'robotic_handling'};
const slicer={2:'batch_hopper',3:'twin_cutters'};
export const equipmentToolProject=(station,lv)=>Object.hasOwn(tools,station)?tools[station][lv]??null:null;
export const equipmentMachineProject=(station,tier)=>Number.isInteger(station)&&station>=0&&station<=6
  ? (station===2?slicer[tier]:null)??generalMachines[tier]??null:null;
export const equipmentToolStation=id=>Object.keys(tools).indexOf(id);
