// Startkortets två spellägen. Den här modulen läser aldrig spelets sparplatser.
import { isGameplayRoom, normalizeRoomCode } from './coop-config.js';
import { requestRoomCode } from './coop-discovery.js';
const byId = (id) => document.getElementById(id);
const textFactory = value => typeof value==='string' && value.trim() ? value.trim().slice(0,40) : '';
const fingerprintPattern = /^[a-f0-9]{64}$/;

// Ta bara emot anslutningsdata. En inklistrad webbadress används aldrig som navigeringsmål.
export function parseCoopInvitation(raw) {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value || value.length > 2000) return null;
  let hash;
  try {
    if (value.startsWith('#')) hash = value.slice(1);
    else {
      const url = new URL(value);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
      hash = url.hash.slice(1);
    }
  } catch { return null; }
  const params = new URLSearchParams(hash);
  if ([...params.keys()].length !== 2 || params.getAll('join').length !== 1 || params.getAll('host').length !== 1) return null;
  const room = params.get('join'), host = params.get('host');
  return isGameplayRoom(room) && fingerprintPattern.test(host) ? { room, host } : null;
}

export function initCoopMenu({
  role = null, available = true, savedFactory = false, initialMode = 'singleplayer', saveLibrary = false,
  onCreate, onContinue, onJoin, onSolo,
} = {}) {
  const picker = byId('gameModePicker'), single = byId('modeSingleplayer'), multi = byId('modeMultiplayer');
  const solo = byId('singleplayerMenu'), coop = byId('multiplayerMenu'), options = byId('coopChoices');
  const lobby = byId('coopMenuLobby'), title = byId('coopLobbyTitle'), notice = byId('coopMenuNotice');
  const create = byId('coopCreate'), resume = byId('coopContinue'), input = byId('coopInviteInput'), join = byId('coopJoin');
  const form = byId('coopJoinForm'), share = byId('coopInviteShare'), output = byId('coopInviteOutput');
  const copy = byId('coopCopyInvite'), enter = byId('coopEnter');
  const hostShare = document.createElement('section'); hostShare.id='coopRoomCodeShare'; hostShare.hidden=true;
  hostShare.innerHTML='<button type="button" class="on" id="coopOpenCode">Retry room code</button>'
    +'<div id="coopDisplayCode" hidden><span>Factory join code</span> <strong id="coopRoomCode" aria-label="Room code"></strong> <button type="button" id="coopCopyRoomCode">Copy code</button></div>'
    +'<div id="coopRoomCodeStatus" role="status"></div>';
  lobby.insertBefore(hostShare,enter);
  const label = form.querySelector('label');
  label.textContent='Join with a room code'; input.placeholder='6-character code'; input.autocapitalize='characters';
  const fallbackText = document.createElement('small'); fallbackText.className='dim coopLinkHint';
  fallbackText.textContent='You can still paste an invite link here.';
  form.append(fallbackText);
  const legacyShare=document.createElement('details');legacyShare.id='coopLegacyShare';legacyShare.hidden=true;
  const legacySummary=document.createElement('summary');legacySummary.textContent='Use an invite link instead';
  share.before(legacyShare);legacyShare.append(legacySummary,share);
  const cancelCode=document.createElement('button');cancelCode.type='button';cancelCode.id='coopCancelCode';
  cancelCode.textContent='Cancel';cancelCode.hidden=true;form.after(cancelCode);
  const hostCodeData={code:null,onOpen:null,status:'',expiresAt:0};
  // The host panel moves from the lobby into the pause menu and may be
  // detached while a lease renews. Keep its controls by reference.
  const openCode=hostShare.querySelector('#coopOpenCode');
  const codeValue=hostShare.querySelector('#coopRoomCode');
  const codeDisplay=hostShare.querySelector('#coopDisplayCode');
  const codeStatus=hostShare.querySelector('#coopRoomCodeStatus');
  const copyRoomCode=hostShare.querySelector('#coopCopyRoomCode');
  let activeSearch=null, openingCode=false;
  function resetSearch(){
    activeSearch?.abort(); activeSearch=null;cancelCode.hidden=true;
  }
  function renderHostCode(){
    const x=hostCodeData;
    hostShare.hidden=!x.onOpen&&!x.code;
    codeValue.textContent=x.code||'';codeDisplay.hidden=!x.code;
    openCode.hidden=!!x.code; openCode.disabled=openingCode||!x.onOpen;
    codeStatus.textContent=x.status||'';
  }
  openCode.onclick=async()=>{
    if(openingCode||!hostCodeData.onOpen)return;
    openingCode=true;renderHostCode();
    try{await hostCodeData.onOpen();}catch{hostCodeData.status='Could not create a room code. Try again.';}
    finally{openingCode=false;renderHostCode();}
  };
  copyRoomCode.onclick=async()=>{
    if(!hostCodeData.code)return;
    const b=copyRoomCode;
    try{await navigator.clipboard.writeText(hostCodeData.code);b.textContent='Copied';}
    catch {
      const area=document.createRange();area.selectNodeContents(codeValue);
      const selection=getSelection();selection.removeAllRanges();selection.addRange(area);
    }
  };
  cancelCode.onclick=()=>{resetSearch();say('Canceled.');enabled();input.focus();};
  async function search(code){
    resetSearch(); const mission=new AbortController();activeSearch=mission;cancelCode.hidden=false;
    say('Joining the factory…');enabled();
    try{
      const data=await requestRoomCode(code,{signal:mission.signal,onStatus:text=>{if(activeSearch===mission)say(text);}});
      if(activeSearch===mission){resetSearch();run(onJoin,data);}
    }catch(error){
      if(activeSearch!==mission)return;
      resetSearch();
      if(error.kind==='offline'){
        say('That factory is offline. Use the same code when its host starts Multiplayer.',true);
      }else if(error.kind==='not-found'){
        input.setAttribute('aria-invalid','true');
        say('That code was not found. Check it with the host.',true);
      }else if(error.kind==='rate')say('Too many tries. Wait a minute before trying again.',true);
      else say('Could not reach that room. Try again, or use an invite link.',true);
      enabled();input.focus();
    }finally{enabled();}
  }
  let activeOperation = false, lobbyAction = null, lobbyBusy = false;
  const say = (text = '', error = false) => {
    notice.textContent = text; notice.dataset.error = error ? 'true' : 'false';
  };
  const enabled = () => {
    create.disabled = !available || !onCreate || activeOperation;
    resume.disabled = !available || !onContinue || activeOperation;
    input.disabled = !available || !onJoin || activeOperation || !!activeSearch;
    join.disabled = input.disabled;
    enter.disabled = lobbyBusy || activeOperation || !lobbyAction;
  };
  function setMode(mode) {
    const isMulti = mode === 'multiplayer';
    if(!isMulti) resetSearch();
    solo.hidden = isMulti; coop.hidden = saveLibrary ? false : !isMulti; enabled();
    single.classList.toggle('on', !isMulti); multi.classList.toggle('on', isMulti);
    single.setAttribute('aria-pressed', String(!isMulti)); multi.setAttribute('aria-pressed', String(isMulti));
    if (isMulti && !role && !activeSearch) say(available ? '' : 'Multiplayer is unavailable in this build.');
    input.removeAttribute('aria-invalid');
  }
  async function run(action, arg) {
    if (!action || activeOperation) return;
    activeOperation = true; enabled();
    try { await action(arg); }
    catch {
      say('Could not open the multiplayer factory. Try again.', true);
    } finally { activeOperation = false; enabled(); }
  }
  const showSaved = (saved) => {
    resume.hidden = !saved;
    create.classList.toggle('main', !saved && available && !!onCreate);
  };
  single.onclick = () => role ? run(onSolo) : setMode('singleplayer');
  multi.onclick = () => setMode('multiplayer');
  create.onclick = () => run(onCreate);
  resume.onclick = () => run(onContinue);
  enter.onclick = () => run(lobbyAction);
  form.onsubmit = (e) => {
    e.preventDefault();
    if (join.disabled) return;
    const code=normalizeRoomCode(input.value);
    if(code){search(code);return;}
    const invitation = parseCoopInvitation(input.value);
    if (!invitation) {
      input.setAttribute('aria-invalid', 'true');
      say('Enter the 6-character room code or paste the complete invite link.', true);
      input.focus(); return;
    }
    input.removeAttribute('aria-invalid');
    say('Opening the invitation…');
    run(onJoin, invitation);
  };
  input.oninput = () => { input.removeAttribute('aria-invalid'); if (notice.dataset.error === 'true') say(); };
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(output.value);
      copy.textContent = 'Copied';
    } catch {
      output.focus(); output.select();
      copy.textContent = 'Copy selected link';
    }
  };
  picker.hidden = saveLibrary;
  showSaved(savedFactory);
  if(saveLibrary){
    create.parentElement.hidden=true;
    byId('coopSaveHint').hidden=true;
    byId('start').dataset.saveLibrary='';
    if(!role)label.textContent='Join a friend’s factory';
  } else if(role) {
    single.textContent='Back to factories';
    multi.hidden=true;
  }
  if (role) {
    options.hidden = true; lobby.hidden = false;
    title.textContent = role === 'guest' ? 'Join a multiplayer factory' : 'Your multiplayer factory';
    say(available ? 'Connecting to the factory…' : 'Multiplayer is unavailable in this build.');
  }
  setMode(role ? 'multiplayer' : saveLibrary?'singleplayer':initialMode);
  enabled();

  return {
    setMode,
    roomCodeElement:hostShare,
    setRoomCode(update={}){
      if(Object.hasOwn(update,'code') && update.code!==hostCodeData.code) copyRoomCode.textContent='Copy code';
      Object.assign(hostCodeData,update);renderHostCode();
    },
    setSavedFactory: showSaved,
    setLobby({ status, error = false, inviteLink, busy, onEnter, enterLabel, factoryName } = {}) {
      setMode('multiplayer'); options.hidden = true; lobby.hidden = false;
      if (typeof status === 'string') say(status, error);
      if(textFactory(factoryName)){title.textContent=textFactory(factoryName);title.classList.add('save-active-title');}
      if (typeof busy === 'boolean') lobbyBusy = busy;
      if (inviteLink !== undefined) {
        const accepted = parseCoopInvitation(inviteLink);
        const link = accepted ? String(inviteLink).trim() : '';
        if (link !== output.value) copy.textContent = 'Copy link';
        output.value = link; share.hidden = !link; legacyShare.hidden = !link;
      }
      if (onEnter !== undefined) lobbyAction = onEnter;
      if (typeof enterLabel === 'string') enter.textContent = enterLabel;
      enter.hidden = !lobbyAction;
      enabled();
    },
  };
}
