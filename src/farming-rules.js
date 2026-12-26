// Abstract farming game rules; numbers are provisional playtest values.
export const FARM_SKILLS=[
 ['farm_seed_placement','Seed Placement','A broader planting timing window.',0,2,1],
 ['farm_row_rhythm','Row Rhythm','A good setting prepares the next plot in the row.',0,4,1],
 ['farm_seed_selection','Seed Selection','Cycle the seed variety at the plot and select healthy seed stock.',0,7,1],
 ['farm_twin_planting','Twin Planting','Prepare and plant two adjacent plots with one well-timed action; uses two seeds.',0,10,2],
 ['farm_soil_read','Soil Read','See exact soil moisture and plant stress.',1,2,1],
 ['farm_weather_sense','Weather Sense','See the next three days of weather.',1,4,1],
 ['farm_water_control','Water Control','A wider watering timing window.',1,7,1],
 ['farm_crop_rescue','Crop Rescue','A well-timed watering restores a stressed plant.',1,10,2],
 ['farm_gentle_lift','Gentle Lift','A broader harvest timing window.',2,2,1],
 ['farm_second_pass','Second Pass','Recover potatoes missed when lifting a crop.',2,4,1],
 ['farm_seed_keeper','Seed Keeper','Choose one good harvested potato as a seed for the next crop.',2,7,1],
 ['farm_clean_harvest','Clean Harvest','Sort damaged potatoes out of the harvested batch before putting it into storage.',2,10,2],
].map(([id,n,d,br,lvl,pts],i,all)=>({id,n,d,br,lvl,pts,v:1,skill:'farm',row:i%4,...(i%4?{par:all[i-1][0]}:{})}));
export const FARM_GEAR={
 plantTool:{n:'Planting fork',d:'Makes the hand planting timing window wider.',price:65,research:'farm_planting_tools'},
 waterTool:{n:'Watering can',d:'Makes it easier to reach the right moisture.',price:55,research:'farm_watering_tools'},
 harvestTool:{n:'Harvest fork',d:'A wider timing window when lifting potatoes.',price:85,research:'farm_harvest_tools'},
 irrigation:{n:'Irrigation',d:'Keeps planted rows watered automatically.',price:450,research:'farm_irrigation'},
 planter:{n:'Automatic planter',d:'Plants empty rows with purchased seeds.',price:850,research:'farm_planter'},
 harvester:{n:'Harvest Drone HD-01',d:'Flies to ripe plots, lifts potatoes with its gripper and delivers the harvest to storage.',price:1250,research:'farm_harvester'},
};
export const FARM_RESEARCH=[
 {id:'farm_planting_tools',lvl:2,price:40,seconds:15,n:'Planting Tools',d:'Unlock a hand planting fork under Ordering → Farm.'},
 {id:'farm_planter',lvl:7,price:220,seconds:25,parent:'farm_planting_tools',n:'Automatic Planting',d:'Unlock a powered automatic planter.'},
 {id:'farm_watering_tools',lvl:2,price:35,seconds:15,n:'Watering Tools',d:'Unlock a watering can with finer flow control.'},
 {id:'farm_irrigation',lvl:6,price:150,seconds:20,parent:'farm_watering_tools',n:'Irrigation Systems',d:'Unlock automatic irrigation for the whole field.'},
 {id:'farm_harvest_tools',lvl:2,price:55,seconds:15,n:'Harvest Tools',d:'Unlock a hand harvest fork.'},
 {id:'farm_harvester',lvl:8,price:300,seconds:25,parent:'farm_harvest_tools',n:'Harvest Robotics',d:'Unlock the HD-01 automated harvest drone.'},
].map(r=>({...r,skill:'farm'}));
export const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
export const moisture=d=>Number.isFinite(d.moisture)?clamp(d.moisture):.65;
export const stress=d=>Number.isFinite(d.stress)?clamp(d.stress):0;
export const soilLabel=d=>moisture(d)<.25?'Dry':moisture(d)>.85?'Saturated':'Healthy';
export const farmKind=(d,g,has)=>!d.v?(d.leftovers?.n>0&&has('farm_second_pass')?'recover':'plant'):g>=1?'harvest':'water';
export function farmTiming(kind,field,has,prepared=false){
 const base={plant:4.2,water:3.4,harvest:6.0,recover:3.5}[kind];
 const bonus=kind==='plant'?(has('farm_seed_placement')?.09:0)+(field.plantTool?.06:0):
 kind==='water'?(has('farm_water_control')?.09:0)+(field.waterTool?.06:0):
 (has('farm_gentle_lift')?.09:0)+(field.harvestTool?.06:0);
 return {duration:base*(prepared?.72:1),target:.82,width:.12+bonus};
}
export function farmAccuracy(p,target,width){
 if(p<.34)return null;
 return clamp(1-Math.max(0,Math.abs(p-target)-width)/.48);
}
// Samma vattenmängd som tidigare; returen markerar en faktisk automatisk påfyllning.
export const IRRIGATION_VISUAL_SECONDS=4;
export const irrigationAge=(d,time)=>{
 const age=time-d?.irrigatedAt;
 return d?.v&&(d.g??0)<1&&Number.isFinite(d.irrigatedAt)&&age>=0&&age<IRRIGATION_VISUAL_SECONDS?age:null;
};
export function cropTick(d,dt,weather,grow,irrigated){
 const change=weather==='rain'?(moisture(d)<.86?.003:0):weather==='heat'?-0.0032:weather==='snow'||weather==='frost'?-0.0004:-0.0016;
 d.moisture=clamp(moisture(d)+change*dt);
 const refilled=!!irrigated&&d.moisture<.48;
 if(refilled)d.moisture=.72;
 const dry=d.moisture<.24, wet=d.moisture>.91;
 d.stress=clamp(stress(d)+(dry||wet?.0022:0)*dt);
 d.g=clamp((d.g||0)+grow*dt*(dry||wet?.58:1));
 return refilled;
}
export function harvestResult(base,d,accuracy,clean=false,saveSeed=false){
 const planting=Number.isFinite(d.plantQuality)?d.plantQuality:1;
 const missed=Math.min(base-1,Math.floor((1-accuracy)*base*.40));
 const damage=Math.min(base-missed-1,Math.floor(((1-accuracy)*.32+stress(d)*.24)*base));
 const seed=saveSeed&&accuracy>=.6&&base-missed-damage>1?1:0;
 const kept=Math.max(0,base-missed-(clean?damage:0)-seed);
 const q=clamp(1.05*(.78+.22*planting)*(1-.18*stress(d))*(1-(clean?0:damage/base)*.42),.55,1.08);
 return {kept,missed,damage,seed,q};
}

// En skörd per flygning. Tidslinjen används av både värd och gäst; den ger aldrig varor.
export const dronePlotBusy=(field,i)=>field?.harvester&&field.droneJob?.plot===i;
export const droneJobValid=(field,job)=>!!(field?.harvester&&job&&Number.isInteger(job.plot)&&field.plots?.[job.plot]?.v&&Number.isFinite(job.start)&&Number.isFinite(job.end)&&job.end>job.start);
export function droneFlight(job,home,plot,time){
 const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
 const idle={x:home.x,y:1.55+Math.sin(time*2.7)*.035,z:home.z,yaw:0,bank:0,open:1,reach:0,carry:false};
 if(!job||!plot)return idle;
 const t=clamp((time-job.start)/(job.end-job.start)),out=smooth(t/.25),back=smooth((t-.58)/.27),f=out*(1-back);
 const yaw=Math.atan2(plot.x-home.x,plot.z-home.z);
 const fly=2.05, low=.99,drop=1.10;
 let y=t<.25?idle.y+(fly-idle.y)*out:t<.43?fly+(low-fly)*smooth((t-.25)/.18):t<.48?low:t<.58?low+(fly-low)*smooth((t-.48)/.10):t<.85?fly:t<.94?fly+(drop-fly)*smooth((t-.85)/.09):drop+(idle.y-drop)*smooth((t-.94)/.06);
 return {x:home.x+(plot.x-home.x)*f,z:home.z+(plot.z-home.z)*f,y,yaw:yaw*smooth(t/.12)+Math.PI*smooth((t-.48)/.10)-(yaw+Math.PI)*smooth((t-.85)/.15),bank:.07*Math.sin(Math.PI*out)*(t<.25?1:0)-.07*Math.sin(Math.PI*back),open:t<.43?1:1-smooth((t-.43)/.05)+smooth((t-.93)/.07),reach:smooth((t-.25)/.18)*(1-smooth((t-.48)/.10)),carry:t>=.48&&t<.97};
}
