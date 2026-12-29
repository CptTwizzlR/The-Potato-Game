import test from 'node:test';
import assert from 'node:assert/strict';
import {stationAddress,resolveStationAddress,stationAddressKey,sameStationAddress,copyStationAddress} from '../src/machine-grid-address.js';
const lines=[{i:0,st:[]},{i:1,st:[]}];
for(const line of lines)line.st=Array.from({length:7},(_,k)=>({line,k,data:{tier:0}}));
const extra=(machineId,k=1,line=lines[0])=>({line,k,data:{machineId,tier:2}});
const a=extra('machine-1'),b=extra('machine-2');lines[0].st.push(a,b);
test('legacy station addresses remain unchanged; equal work types get different physical port addresses',()=>{
 const legacy=stationAddress(lines[0].st[1]),pa=stationAddress(a),pb=stationAddress(b);
 assert.deepEqual(legacy,{line:0,k:1});assert.notEqual(stationAddressKey(pa),stationAddressKey(pb));
 assert.equal(sameStationAddress(pa,pb),false);assert.equal(sameStationAddress(legacy,pa),false);
 assert.equal(resolveStationAddress(lines,legacy),lines[0].st[1]);assert.equal(resolveStationAddress(lines,pa),a);assert.equal(resolveStationAddress(lines,pb),b);
});
test('port address survives earlier machine removal and JSON transport',()=>{
 const addr=JSON.parse(JSON.stringify(stationAddress(b)));lines[0].st.splice(7,1);
 assert.equal(resolveStationAddress(lines,addr),b);assert.equal(resolveStationAddress(lines,{line:0,k:1,machineId:'machine-1'}),null);
 lines[0].st.splice(7,0,a);
});
test('malformed, wrong-line and wrong-type machine addresses never fall back to legacy stations',()=>{
 assert.equal(copyStationAddress({line:0,k:1,machineId:null}),null);
 assert.equal(resolveStationAddress(lines,{line:0,k:1,machineId:'invalid'}),null);
 assert.equal(resolveStationAddress(lines,{line:1,k:1,machineId:'machine-1'}),null);
 assert.equal(resolveStationAddress(lines,{line:0,k:2,machineId:'machine-1'}),null);
 assert.equal(resolveStationAddress(lines,{line:1,k:1}),lines[1].st[1]);
 assert.equal(resolveStationAddress(lines,{line:0,k:7}),null);
});
