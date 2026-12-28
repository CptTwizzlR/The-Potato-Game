// Exklusivt för den separata förhandsvisningen. Skapar ett nytt, namngivet test-save.
// Befintliga fabriker eller deras data ändras aldrig.
import {MACHINES,STOCK} from './bulk-production.js';
import {BULK_STOCK,BULK_RESEARCH} from './bulk-factory-rules.js';
import {fresh} from './state.js';
import {createSaveFactory} from './save-store.js';
export function bulkPlaytestWorld(){
  const s=fresh();
  s.premises='hall';s.money=30000;s.players.p1.cls='worker';
  s.intro={firstPotatoTaken:true,firstBagMade:true,russetOrdered:true,basketOrdered:true};
  s.sold=50;s.shopBagsSold=50;s.stock.potatoes=240;s.storage=['shelf','shelf'];delete s.potatoBins;
  s.equip.carry=1;s.inventor={bulkBlueprint:true};s.research.done=['modern_machine_tools','industrial_line_design','wholesaleorders',BULK_RESEARCH];
  s.orders=[
    ...Object.keys(MACHINES).map(module=>({kind:'bulkModule',module,eta:0,arrived:true})),
    ...Array.from({length:5},()=>({kind:'bulkBeltPack',eta:0,arrived:true})),
    ...BULK_STOCK.map(item=>({kind:'bulkSupply',item,eta:0,arrived:true}))
  ];
  return s;
}
export async function launchBulkBuildPreview(){
  if(!import.meta.env.DEV&&import.meta.env.VITE_BULK_BUILD_PREVIEW!=='1')throw Error('This playtest is only available in the preview deployment.');
  const entry=createSaveFactory('Bulk Line Playtest');
  if(!entry)throw Error('Could not create a new test factory.');
  const key='potato-factory-world-v1:'+entry.id.slice(5);
  await navigator.locks.request('potato-factory-writer-v1:'+entry.id,lock=>{
    if(!lock||localStorage.getItem(key)!==null)throw Error('Test save already exists.');
    localStorage.setItem(key,JSON.stringify({version:1,at:Date.now(),mode:'solo',owner:null,guest:null,seats:{},world:bulkPlaytestWorld()}));
  });
  const url=new URL('../',location.href);url.searchParams.set('save',entry.id);location.href=url.href;
}
