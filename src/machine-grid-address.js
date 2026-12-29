import {validMachineId,OWNABLE_MACHINE_KINDS} from './machine-ownership.js';
// Gamla primärstationer behåller {line,k}. Extra maskiner adresseras av
// sitt beständiga ID: arrayindex kan ändras när någon säljer en annan maskin.
export function copyStationAddress(address){
  if(!address||!Number.isSafeInteger(address.line)||address.line<0||!Number.isInteger(address.k)||address.k<0||address.k>=OWNABLE_MACHINE_KINDS)return null;
  const {line,k}=address;
  if(Object.hasOwn(address,'machineId'))return validMachineId(address.machineId)?{line,k,machineId:address.machineId}:null;
  return {line,k};
}
export function stationAddress(s){
  return copyStationAddress({line:s?.line?.i,k:s?.k,...(s?.data?.machineId?{machineId:s.data.machineId}:{})});
}
export function resolveStationAddress(lines,address){
  const a=copyStationAddress(address);
  if(!a)return null;
  const st=lines[a.line]?.st;
  if(!Array.isArray(st))return null;
  if(a.machineId)return st.find(s=>s?.data?.machineId===a.machineId&&s.k===a.k)||null;
  const s=st[a.k];
  return s?.k===a.k&&!s.data?.machineId?s:null;
}
export function stationAddressKey(address){
  const a=copyStationAddress(address);
  return a?(a.machineId?`id:${a.machineId}`:`legacy:${a.line}:${a.k}`):null;
}
export function sameStationAddress(a,b){
  const ka=stationAddressKey(a),kb=stationAddressKey(b);
  return ka!==null&&ka===kb;
}
