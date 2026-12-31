import {bulkWorldUpdate} from './bulk-factory-world.js';
import {updateCellarPickupWorld} from './cellar-pickup-world.js';
import { updateBunker } from './bunker-world.js';
import { bunkerContains } from './rumour-rules.js';
import { animateFryDrain, preciseFryer } from './fryerfx.js';
import { lineRecipe, potStock } from './recipes.js';
import { TRAY_CAP } from './config.js';
import { updateFactoryEditor } from './factory-grid-editor.js';
import { updateStationCarry } from './station-move-view.js';
import { stationPoint } from './station-space.js';
// Startpunkt: bygger världen, kopplar in input och kör spelloopen.
import './style.css';
import './office.css';
import { renderer, scene, cam, resize, rnd, lights } from './engine.js';
import { G, save, session } from './state.js';
import { BELT_SPEED, PLACE, DAY_LENGTH, CLASSES } from './config.js';
import { buildPremises, buildLine, lines, showCartons, showParcels } from './world.js';
import { updateLine, ptime, works, isAuto, machineOutCount, act, updateClock, breakPart, growth, jarOf, pourTub, restoreWorld, tickFreeFactory } from './logic.js';
import { FIELD, buildFarm, updateFarmVisuals } from './farm.js';
import { buildYard, YARD, NEIGHBORHOOD } from './yard.js';
import { mailboxTarget, showMailboxParcels } from './mailbox-world.js';
import { updateTrash } from './trash-world.js';
import { worstTrash } from './trash-rules.js';
import { outdoorsAt } from './yard-layout.js';
import { buildStorage, updateStorage, storeTargets } from './storage.js';
import { buildSpiceRacks, updateSpiceRacks, initAnnexLight, rackTargets, inAnnex } from './storeroom.js';
import { setStage } from './items.js';
import { emit, updateParticles, pm } from './particles.js';
import { animateHatch, animatePotato, syncChipDispatch } from './machines.js';
import { animateTools, animatePack } from './benchfx.js';
import { updateCustomers } from './customers.js';
import { aimedSeasoning } from './seasonfx.js';
import { createLampBudget } from './lamp-budget.js';
import { updateSpiceDisplay } from './spicedisplay.js';
import { updateCutBoard } from './cutboard.js';
import { updateFryBoard } from './fryboard.js';
import { productOf } from './products.js';
import { renderView, updatePlayer, updateCamera, P } from './player.js';
import { initInput, lockPointer, setMode, updateBuildHold } from './input.js';
import { pollGamepad } from './gamepad.js';
import { updateWeather } from './weather.js';
import * as THREE from 'three';
import { updateOilDisplay } from './oildisplay.js';
const OIL_DARK = new THREE.Color(0x2a1606);
import './start.css';
import { startFarmMenu, stopFarmMenu } from './menufarm.js';
import { openPanel, initUI, updateHUD, toast, renderClassPicker, pendingClass } from './ui.js';
import { myClass, applyCoopStationVisuals, animateCoopMachinery } from './logic.js';
import { coopRole } from './coop-config.js';
import { initCoop, tickCoop, coopCanSimulate } from './coop.js';

import { mountSaveMenu, linkToSaveList } from './save-menu.js';
import { activeSaveFactory, acquireSoloFactory } from './save-store.js';
import { renderShopCustomerReplicas } from './customers.js';
import { initGameAudio, updateGameAudio } from './game-audio.js';
import { weatherOf } from './season.js';
import { byBelt, meter } from './grid-belts.js';

const $ = (id) => document.getElementById(id);
document.getElementById('c').appendChild(renderer.domElement);
addEventListener('resize', resize);
resize();
const lampBudget = createLampBudget(scene); // bara de närmaste lamporna lyser

let last = performance.now(), flash = 0, emitT = 0, saveT = 0;

let frameN = 0, perfT = 0, perfN = 0; // prestanda
function advanceFactory(dt) {
  updateClock(dt); tickFreeFactory(dt);
  for (const l of lines) if(l) updateLine(l,dt);
  if(G.field) act('farmAuto',{dt});
}
function tickBackgroundHost(dt,now) {
  if(!document.hidden || !session.started || !coopCanSimulate()) return;
  for(let elapsed=0;elapsed<dt;){
    const step=Math.min(.05,dt-elapsed);
    advanceFactory(step);
    for(const l of lines) if(l){
      // These animation timers are also used by packing/selling gameplay.
      animatePack(l,step);syncChipDispatch(l,step);updateCustomers(l,step);
      if(preciseFryer(l.st[3]))animateFryDrain(l.st[3],step);
    }
    elapsed+=step;
  }
  tickCoop(Math.min(dt,.05),now,false);
}
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); // rAF-tiden kan ligga före last
  last = now;
  if(coopRole && document.hidden)return;
  flash += dt; emitT += dt; saveT += dt;
  if (session.started && coopCanSimulate()) advanceFactory(dt);
  buildYard();
  updateBunker(FIELD.shelter,P);
  updateCellarPickupWorld();
  updateFarmVisuals(growth);
  updateWeather(dt); // Next 18
  updateStorage(); updateSpiceRacks();
  // ute på fältet tonar ljuset över till dagsljus
  if(YARD){const outside=!(P.exploring&&NEIGHBORHOOD?.inside(P))&&!bunkerContains(G,P.x,P.z)&&outdoorsAt(YARD,P.x,P.z)&&!inAnnex(P.x,P.z);lights.blend(lights.k+((outside?1:0)-lights.k)*Math.min(1,dt*4));}
  else if (G.field) lights.blend(Math.max(0, Math.min(1, (P.z - PLACE.d / 2 + 0.5) / 2.5)));

  const blink = Math.sin(flash * 10) > 0;
  if (coopRole === 'guest') for (const l of lines) if (l) animateCoopMachinery(l, now);
  for (const l of lines) if (l) { animatePack(l, dt); syncChipDispatch(l, dt); } // packbordet
  if (coopRole !== 'guest' && coopCanSimulate()) for (const l of lines) if (l) updateCustomers(l, dt); // kunder som köar vid säljbordet
  showParcels(mailboxTarget?[]:G.orders.filter(o=>o.arrived));
  updateTrash(dt, !!session.target?.trash && worstTrash(session.carry) >= 0);
  showMailboxParcels(G.orders); // samma paketbild hos värd och gäst
  for (const l of lines) if (l) for (const s of l.st) {
    if(session.heldStation===s)continue;
    const r = works(s) ? (s.busy || s.k === 0 || s.k === 6 ? 1 : 0.35) : 0;
    for (const p of s.sp) p[0].rotation[p[1]] += p[2] * r * dt;
    if (s.mixer) s.mixer.update(r * dt); // Blender-modellens Run-klipp går i maskinens takt
    s.lamp.material.color.setHex(s.broken ? (blink ? 0xff2a1a : 0x400000) : s.data.repairJob ? 0xffb33e : isAuto(s) ? (Object.values(s.data.wear||{}).some(w=>w>=.8)?0xffb33e:0x43d17a) : 0x555555);
    animateHatch(s, dt, blink);
    if (s.robotPeeler) s.robotPeeler(s.busy ? Math.min(1,s.t/ptime(s)) : 0,s.busy);
    else if (s.familyAct) {
      let work=s.busy;
      if(s.k===0&&works(s)&&machineOutCount(s)<TRAY_CAP){
        const recipe=lineRecipe(l.i);
        if(potStock(recipe.variety)>0)work={r:recipe};
      }
      if(s.k===6&&works(s)&&G.lines[l.i].crateMode==='shop'&&l.crate.length)work=l.crate[0];
      s.familyAct(work?Math.min(1,s.t/ptime(s)):0,work);
    }
    else if (s.k===1&&s.mg) animatePotato(s, s.busy ? Math.min(1,s.t/ptime(s)) : 0);
    animateTools(s, dt); // handverktygen på bänkarna
    if (s.k === 2) updateCutBoard(s, isAuto(s), now); // snittets whiteboard eller display (Otto 2026-12-15)
    if (s.k === 4) { // kryddtrummans skylt och behållare (Otto 2026-12-15)
      const hand = aimedSeasoning(s), j = jarOf();
      const pourFlavor = hand || coopRole === 'guest' ? (s.svc > 0 ? s.svcFlavor : null)
        : (j && now - (s.svcT || -1e9) < 150 ? j.f : null);
      updateSpiceDisplay(s, isAuto(s), productOf(l.i) === 'chips', pourFlavor == null ? null : s.svc || 0,
        pourFlavor ?? 0, pourFlavor == null ? 0 : (s.svcTub ?? pourTub(s, pourFlavor)), now, dt);
    }
    if (s.k === 0) showCartons(l, l.i === 0 ? Object.values(G.cartons).reduce((a, c) => a + c.n, 0) : 0);
    if (s.k === 3) updateFryBoard(s, isAuto(s), now); // friteringens whiteboard eller display (Otto 2026-12-16)
    if (s.k === 3) updateOilDisplay(s, isAuto(s), productOf(l.i) !== 'vodka', now);
    if (s.oil) { // oljan mörknar när den slits (Next 15)
      const m = s.oil.material, w = s.data.oil || 0;
      if (m.userData.c0 === undefined) m.userData.c0 = m.color.getHex();
      m.color.setHex(m.userData.c0).lerp(OIL_DARK, w * 0.85);
      m.emissiveIntensity = (0.45 + Math.sin(now * 0.004) * 0.1) * (1 - w * 0.7);
    }
  }

  applyCoopStationVisuals(dt);
  if (coopRole === 'guest') for (const l of lines) if(l) renderShopCustomerReplicas(l,dt);

  if (emitT > 0.08) {
    emitT = 0;
    for (const l of lines) {
      if (!l) continue;
      const f = l.st[3], sk = l.st[1], kr = l.st[4];
      if (works(f)) emit(f.x + rnd(-1.5, 1.5), 2, f.z + rnd(-0.8, 0.8), pm.steam, 1, { s: 0.2, v: 0.2, vy: 1.2, life: 2.2, size: 0.25, grow: 3 });
      if (f.frying) emit(...stationPoint(f,0,1.4,1.05), pm.steam, 1, { s: 0.15, v: 0.15, vy: 1, life: 1.4, size: 0.12, grow: 2 });
      if (sk.busy && works(sk)) emit(sk.x + 1.4, 2, sk.z, pm.peel, 2, { s: 0.3, v: 1.2, vy: 1.5, g: 9, life: 0.9, size: 0.07 });
      if (kr.busy && works(kr)) emit(kr.x + rnd(-1, 1), 3.6, kr.z + rnd(-0.6, 0.6), pm.dust[kr.busy.r ? kr.busy.r.flavor : 0], 2, { s: 0.4, v: 0.4, vy: -0.6, life: 1, size: 0.05 });
      for (const s of l.st) if (s.broken && Math.random() < 0.3) emit(s.x + rnd(-1, 1), 3, s.z, pm.steam, 1, { s: 0.3, v: 0.3, vy: 0.8, life: 1.5, size: 0.2, grow: 2 });
    }
  }

  bulkWorldUpdate(dt);
  updateParticles(dt);
  pollGamepad(dt); updatePlayer(dt);
  updateBuildHold(dt);
  tickCoop(dt, now);
  updateCamera(dt);
  const below=bunkerContains(G,P.x,P.z);
  const inside=below || (P.exploring&&NEIGHBORHOOD?.inside(P)) || inAnnex(P.x,P.z) || (YARD ? !outdoorsAt(YARD,P.x,P.z) : Math.abs(P.z)<=PLACE.d/2);
  updateGameAudio(dt,{player:P,started:session.started,panel:session.panel,mode:session.mode,inside,below,yard:YARD,
    floor:G.flooring,weather:weatherOf(),lines,belts:byBelt.values(),beltCell:meter(1),sold:G.shopBagsSold||0,
    parcels:G.orders.filter(o=>o.arrived).length,heldStation:session.heldStation,working:works});
  if (session.started) { updateStationCarry(); updateFactoryEditor(); updateHUD(dt); }
  if (saveT > 5) { saveT = 0; if (session.started) save(); }
  // Skuggorna ritas om varannan bildruta. Går spelet trögt sänks upplösningen automatiskt en gång.
  frameN++; if (frameN % 2 === 0) renderer.shadowMap.needsUpdate = true;
  if (session.started) lampBudget.update(dt, P.x, (P.groundY || 0) + 1.6, P.z);
  perfT += dt; perfN++;
  if (perfT > 4) { if (perfN / perfT < 40 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(1); resize(); } perfT = 0; perfN = 0; }
  if (session.started) renderView(renderer);
}

function init() {
  buildPremises();
  buildYard();
  initAnnexLight(); // Next 24: förrådsrummet (om det finns) och dess lampa
  buildStorage();
  buildSpiceRacks();
  buildFarm();
  updateBunker(FIELD.shelter,P);
  updateCellarPickupWorld();
  G.lines.forEach((_, i) => buildLine(i));
  restoreWorld(); // var spelaren stod, potatisarna på golvet och inventoryt
  initInput();
  initUI();
  initGameAudio();
  const goBtn=$('goBtn'), cam='fp';
  const fresh=!myClass()&&G.sold===0&&G.time<1;
  const launch=new URL(location.href).searchParams.has('save')&&!coopRole;
  const active=activeSaveFactory();
  let soloRelease, starting=false;
  if(!coopRole) {
    $('singleplayerMenu').querySelector(':scope > p').hidden=true;
    if(!launch) {
      goBtn.hidden=true;
      mountSaveMenu($('slotPick'));
    } else {
      const area=$('slotPick'),back=document.createElement('a'),title=document.createElement('h2'),notice=document.createElement('p');
      back.href=linkToSaveList();back.textContent='‹ Back to factories';
      title.className='save-active-title';title.textContent=active?.name||'Factory unavailable';
      notice.id='soloLaunchNotice';notice.setAttribute('role','status');
      area.append(back,title,notice);
      const ready=flag=>{
        goBtn.disabled=!flag||!active||active.bankrupt||active.problem;
        goBtn.textContent=!flag?'Choose a class to start':myClass()
          ? `Continue · day ${Math.floor(G.time/DAY_LENGTH)+1}`:`Start as ${CLASSES[pendingClass()].n}`;
      };
      if(active && !active.bankrupt && !active.problem){
        if(!myClass())renderClassPicker(ready);
        else ready(true);
      }else {
        goBtn.hidden=true;
        notice.textContent='This save could not be opened. Backups and other factories are unchanged.';
      }
    }
  }
  session.factoryName=active?.name||'';
  const go = (m) => {
    if (!myClass()) act('chooseClass', { cls: pendingClass() });
    if (!myClass()) return;
    setMode(m); session.prevMode = m;
    stopFarmMenu();
    $('start').style.display = 'none';
    session.started = true;
    last = performance.now();
    if (!coopRole) lockPointer();
    if (!G.intro && (fresh || G.sold === 0)) toast(G.lines[0].belt
      ? `You have ${G.stock.potatoes} potatoes. Start the belt at station 1 with E.`
      : `You have ${G.stock.potatoes} potatoes. Take one from storage with Q, then check it at the scale.`);
  };
  goBtn.onclick=async()=>{
    if(!launch||starting||session.started||goBtn.disabled)return;
    const notice=$('soloLaunchNotice');
    starting=true;goBtn.disabled=true;
    try{
      soloRelease=await acquireSoloFactory();
      if(!soloRelease)throw Error('This factory is already open in another tab.');
      go(cam);
      if(!session.started)throw Error('Choose a class before starting.');
    }catch(error){
      soloRelease?.();soloRelease=null;
      notice.textContent=error?.message||'Could not open this save.';
      goBtn.disabled=false;
    }finally{starting=false;}
  };
  if(launch)addEventListener('pagehide',()=>{
    if(session.started&&soloRelease)save();
    soloRelease?.();soloRelease=null;
  });
  if(launch)addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  startFarmMenu($('start'));
  document.addEventListener('visibilitychange',()=>{last=performance.now();});
  initCoop(() => go(cam), tickBackgroundHost);
  requestAnimationFrame(tick);
  if (import.meta.env.DEV) window.__game = { G, lines, session, act, P, breakPart, openPanel, storeTargets, setStage, rackTargets }; // hjälp vid felsökning
}

// Vänta på typsnitten så att skyltarna ritas med rätt font.
Promise.race([
  Promise.all([document.fonts.load('700 40px "Barlow Condensed"'), document.fonts.load('600 15px Barlow')]),
  new Promise((r) => setTimeout(r, 2000)),
]).catch(() => {}).then(init);
