// Skillkartans geometri är stabil oavsett progression. Bara synliga noder ritas.
export const GRAPH = { w: 720, h: 438, root: { x: 360, y: 380 } };
export const BRANCHES = {
  wash:['Brush Technique','Rinse Technique','Inspection'],
  peel:['Grip','Precision','Hand Tools'],
  slice:['Knife Technique','Precision','Hand Tools'],
  fry:['Basket Technique','Timing','Oil Care'],
  season:['Rescue the Batch','Tool Technique','Blend Flavours'],
  bag:['Filling','Sealing','Cartons'],
  sell:['Shop','Wholesale'],
  repair:['Diagnostics','Repair Technique','Maintenance'],
  farm:['Planting','Crop Care','Harvest'],
};
export function constellationLayout(nodes, skill) {
  const count=BRANCHES[skill].length, result=new Map();
  const active=nodes.filter(n=>!n.legacy&&n.skill===skill);
  for(const n of active) {
    const row=n.row??(n.par?1:0), sign=count===2?(n.br===0?-1:1):n.br-1;
    const siblings=active.filter(other=>other.par&&other.par===n.par&&other.br===n.br);
    // Separera syskon när ett träd förgrenar sig; lägg längsta spåret längre ut.
    const off=siblings.length>1 ? (siblings.indexOf(n)===0?-1:1)*27 : 0;
    const reach=115+row*36;
    const x=GRAPH.root.x+sign*reach+off+(sign===0&&siblings.length<2?(row%2?-13:13):0);
    const y=295-row*72;
    result.set(n.id,{x,y});
  }
  return result;
}
const glyphs={
  knife:'<path d="M4 20 17 7l4-3c1 6-1 10-6 13l-2-2-7 7z"/><path d="m9 15 3 3"/>',
  grip:'<path d="M7 12V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v6a6 6 0 0 1-6 6h-1c-4 0-5-2-7-5l-2-3c0-2 2-3 4-1z"/>',
  target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  lever:'<path d="M4 20h16M8 20v-6h8v6M12 14V8l7-5"/><circle cx="20" cy="3" r="2"/>',
  water:'<path d="M12 3C10 7 6 11 6 15a6 6 0 0 0 12 0c0-4-4-8-6-12Z"/><path d="M9 15c0 2 1 3 3 3"/>',
  brush:'<path d="M4 19h11l1-5H5zM10 14 17 3l3 2-6 9M6 19v3m4-3v3m4-3v3"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  basket:'<path d="m3 9 2 11h14l2-11H3Zm4 0 3-6m7 6-3-6M8 13v4m4-4v4m4-4v4"/>',
  time:'<circle cx="12" cy="13" r="8"/><path d="M12 8v5l3 2M9 2h6"/>',
  oil:'<path d="M8 3h8v4l3 4v10H5V11l3-4zM8 7h8M8 14h8m-8 3h5"/>',
  spice:'<path d="M7 8h10l2 13H5L7 8zm0 0V3h10v5M9 5h.01M12 5h.01M15 5h.01"/>',
  dial:'<circle cx="12" cy="12" r="9"/><path d="M12 12 17 7M12 3v2M3 12h2m14 0h2M12 19v2"/>',
  blend:'<path d="M4 5h6v5L4 20h16l-6-10V5h6M7 15h10m-7-10h4"/>',
  bag:'<path d="M7 3h10l-1 5 3 13H5L8 8zM8 8h8M8 17h8"/>',
  seal:'<path d="M4 8h16v5H4zM6 13v8h12v-8M8 3v5m8-5v5M9 17h6"/>',
  carton:'<path d="m3 7 9-4 9 4v12l-9 3-9-3zM3 7l9 4 9-4M12 11v11M8 5l9 4"/>',
  shop:'<path d="M4 8V5h16v3l2 5H2zm1 5v8h14v-8M9 21v-6h6v6"/>',
  list:'<path d="M6 4h12v17H6zM9 9h6m-6 4h6m-6 4h4"/>',
  wrench:'<path d="M15 4a5 5 0 0 0-7 6l-5 8 3 3 8-7a5 5 0 0 0 6-7l-4 4-3-3z"/>',
  bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',
  plant:'<path d="M12 21V10m0 3c-7 0-9-5-9-9 5 0 9 2 9 9Zm0 3c0-6 3-9 9-9 0 6-4 9-9 9zM5 21h14"/>',
  harvest:'<path d="M9 3v7m3-7v7m3-7v7M6 4v5c0 5 12 5 12 0V4M12 13v8"/>',
  reset:'<path d="M5 10a8 8 0 1 1 2 8M5 4v6h6"/>',
  layers:'<path d="m3 8 9-5 9 5-9 5zm0 5 9 5 9-5M3 17l9 5 9-5"/>',
  rhythm:'<path d="M2 12h5l2-7 4 14 2-7h7"/>',
  shield:'<path d="M12 2 21 6v6c0 5-5 8-9 10-4-2-9-5-9-10V6zM8 12l3 3 5-6"/>',
  sweep:'<path d="m4 17 10-7 4 4-10 7zM14 10l5-7 2 2-5 7M3 8h5M2 12h4"/>',
  unknown:' <path d="M9 8a3.5 3.5 0 1 1 5 3c-2 1-2 2-2 3m0 4h.01"/>',
};
const branchIcons={wash:['brush','water','eye'],peel:['grip','target','lever'],slice:['knife','target','lever'],fry:['basket','time','oil'],season:['spice','dial','blend'],bag:['bag','seal','carton'],sell:['shop','list'],repair:['eye','wrench','bolt'],farm:['plant','water','harvest']};
const rootIcons={wash:'water',peel:'grip',slice:'knife',fry:'basket',season:'spice',bag:'bag',sell:'shop',repair:'wrench',farm:'plant'};
const skillIcons={
  quickknife:'knife',steadystart:'grip',knifecare:'wrench',boardsweep:'sweep',
  evenslices:'layers',secondpass:'reset',thincutgrip:'knife',cleanbatch:'brush',
  steadypull:'lever',quickreset:'reset',recoverypull:'shield',batchrhythm:'rhythm',
  peelquickturn:'reset',peelregrip:'grip',peelspiral:'rhythm',peelreverse:'reset',peeltip:'target',peelspot:'knife',peeleyes:'eye',peelbruise:'shield',
  peelsteadycrank:'lever',peelqueue:'basket',peelshortcycle:'time',peelrescue:'shield',
  wash_turn:'reset',wash_spot:'brush',wash_angle:'water',wash_batch:'basket',wash_tell:'eye',wash_recheck:'target',
  fry_basket_shake:'basket',fry_tilt_drain:'oil',fry_split_load:'layers',fry_basket_swap:'reset',fry_bubbles:'eye',fry_check_chip:'target',fry_second_dip:'reset',fry_pull_rest:'time',
  fry_oil_check:'oil',fry_quick_skim:'sweep',fry_filter_control:'target',fry_full_flush:'water',
  taste_test:'eye',pinch_finish:'spice',blend_back:'reset',even_sweep:'sweep',feel_the_dial:'dial',two_pass_sweep:'layers',double_season:'blend',separate_doses:'target',balance_check:'eye',
  steady_pour:'bag',tray_recovery:'sweep',next_bag:'reset',flat_fold:'seal',seal_check:'eye',reseal:'shield',grade_check:'target',bag_swap:'reset',order_match:'list',
  targeted_restock:'shop',reserve_stock:'carton',order_check:'list',counteroffer:'reset'
};
export function constellationIcon(skill,n,known=true){
  const k=!known?'unknown':n ? (skillIcons[n.id]||branchIcons[skill]?.[n.br]) : rootIcons[skill];
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[k]||glyphs.unknown}</svg>`;
}

// Samma symbolbibliotek, men research betecknar fabrikens teknik och produkter.
export function researchConstellationIcon(group,project=null,known=true){
  if(!known)return constellationIcon('slice',null,false);
  const specific={conveyor_belts:'layers',prototype_bench:'wrench',robotic_handling:'lever',extended_arm_reach:'target',variety_sorting:'layers',thin:'knife',crinkle:'layers',fries:'basket',maxi:'bag',wholesaleorders:'carton',exportcontacts:'shop',ownparts:'wrench',seasoning_lab:'blend',seasoning_ingredients:'spice',grassland:'plant',fieldshelter:'shop',watercycle:'water',compost:'plant',kettle:'oil',shedextension:'shop',modern_machine_tools:'wrench',industrial_line_design:'carton'};
  const r=project, part=r?.part?.[0], k=specific[r?.id]||(part==='flavor'?'spice':part==='cut'?'knife':part==='bag'?'bag':part==='fry'?'basket':r?.equipment?'lever':group==='premises'?'shop':group==='experimental'?'wrench':rootIcons[group]||'list');
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[k]||glyphs.unknown}</svg>`;
}
