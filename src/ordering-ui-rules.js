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

// Ordinarie utrustning har en egen katalog, med oförändrade huvudflikar
// för verktyg och automation. Bulkkategorin avslöjas först genom befintlig bulkregel.
export const equipmentCatalogueTabs=bulkVisible=>[
  ['upgrades','Station upgrades'],['handtools','Hand Tools'],['machines','Machines'],
  ...(bulkVisible?[['bulkMachines','Machines Tier 2']]:[]),
  ['automation','Automation'],['gear','Carrying & storage'],['site','Expansion']
];
// Skilda enheter räknas, inte stationens "senaste" nivå. Det fasta gamla
// stationsindexet beskriver arbetsmomentet för äldre sparningar.
export function machineCatalogueCounts(g,line,k,tier) {
  const match=d=>d&&d.tier===tier;
  const installed=(g.lines?.[line]?.st||[]).filter((d,slot)=>match(d)&&
    (slot<7?slot===k:d.kind===k)).length;
  const unpacked=(g.machineStock||[]).filter(d=>match(d)&&d.line===line&&d.k===k).length;
  const pending=(g.orders||[]).filter(d=>d.kind==='machine'&&match(d)&&d.line===line&&d.k===k).length;
  return {installed,unpacked,pending};
}

// Samma stationsnycklar och engelska namn i samtliga tre utrustningskataloger.
const workStationTabs=[['in','Inspection'],['skal','Peeling'],['skiv','Slicing'],['fry','Frying'],['krydd','Seasoning'],['pase','Bagging']];
export function equipmentStationTabs(catalogue,{opening=false,specialSales=false}={}){
  if(catalogue==='handtools')return workStationTabs.map(t=>[...t]);
  if(catalogue==='machines')return opening?[['skiv','Slicing']]:[...workStationTabs,...(specialSales?[['salj','Sales']]:[]),['carton','Carton Packing'],['dispatch','Dispatch']];
  if(catalogue==='bulkMachines')return [['intake','Intake'],...workStationTabs,['carton','Carton Packing'],['dispatch','Dispatch']];
  return [];
}
// Tier 2 har ett separat, verkligt intag och tvätt; Inspection är den gemensamma kategorin för tvättsteget.
export const bulkModuleForStation=station=>({intake:'intake',in:'wash',skal:'peel',skiv:'slice',fry:'fry',krydd:'season',pase:'pack',carton:'carton',dispatch:'dispatch'})[station]||null;
