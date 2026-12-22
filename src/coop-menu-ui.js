// Startkortets två spellägen. Den här modulen läser aldrig spelets sparplatser.
import { isGameplayRoom, normalizeRoomCode } from './coop-config.js';
import { requestRoomCode } from './coop-discovery.js';
const byId = (id) => document.getElementById(id);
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
  role = null, available = true, savedFactory = false, initialMode = 'singleplayer',
  onCreate, onContinue, onJoin, onSolo,
} = {}) {
  const picker = byId('gameModePicker'), single = byId('modeSingleplayer'), multi = byId('modeMultiplayer');
  const solo = byId('singleplayerMenu'), coop = byId('multiplayerMenu'), options = byId('coopChoices');
  const lobby = byId('coopMenuLobby'), title = byId('coopLobbyTitle'), notice = byId('coopMenuNotice');
  const create = byId('coopCreate'), resume = byId('coopContinue'), input = byId('coopInviteInput'), join = byId('coopJoin');
  const form = byId('coopJoinForm'), share = byId('coopInviteShare'), output = byId('coopInviteOutput');
  const copy = byId('coopCopyInvite'), enter = byId('coopEnter');
  const hostShare = document.createElement('section'); hostShare.id='coopRoomCodeShare'; hostShare.hidden=true;
  hostShare.innerHTML='<button type="button" class="on" id="coopOpenCode">Create room code</button><div id="coopDisplayCode" hidden><span>Room code</span> <strong id="coopRoomCode" aria-label="Room code"></strong> <button type="button" id="coopCopyRoomCode">Copy code</button></div>'
    +'<div id="coopRoomCodeStatus" role="status"></div><div id="coopRoomCodeRequest" hidden><span>Verify this request with your guest: <strong id="coopGuestRequestTag"></strong></span>'
    +' <button type="button" id="coopApproveRequest">Approve</button> <button type="button" id="coopRejectRequest">Decline</button></div>'
    +'<div id="coopHostApproval" hidden>Give your guest this verification code privately: <strong id="coopApprovalTag"></strong></div>';
  lobby.insertBefore(hostShare,enter);
  const label = form.querySelector('label');
  label.textContent='Join with a room code'; input.placeholder='Room code';
  const fallbackText = document.createElement('small'); fallbackText.className='dim coopLinkHint';
  fallbackText.textContent='You can still paste an invite link here.';
  form.append(fallbackText);
  const legacyShare=document.createElement('details');legacyShare.id='coopLegacyShare';legacyShare.hidden=true;
  const legacySummary=document.createElement('summary');legacySummary.textContent='Use an invite link instead';
  share.before(legacyShare);legacyShare.append(legacySummary,share);
  const actions=document.createElement('div');
  actions.innerHTML='<p id="coopRequestVerification" hidden>Tell your host this request code privately: <strong id="coopRequestTag"></strong></p>'
    +'<section id="coopVerifyPane" hidden><p>Select the verification code your host told you privately.</p><div id="coopApprovalChoices"></div>'
    +'<details id="coopApprovalFallback"><summary>Type the host verification code instead</summary>'
    +'<label for="coopApprovalInput" class="coopVisuallyHidden">Host verification code</label>'
    +'<div><input type="text" id="coopApprovalInput" autocomplete="off" autocapitalize="characters" maxlength="6" spellcheck="false" placeholder="6 characters">'
    +' <button type="button" id="coopVerifyApproval">Verify &amp; join</button></div></details></section>'
    +'<button type="button" id="coopCancelCode" hidden>Cancel request</button>';
  form.after(actions);
  const verification=byId('coopRequestVerification'), codeField=byId('coopApprovalInput'), verifyPane=byId('coopVerifyPane'), cancelCode=byId('coopCancelCode');
  const hostCodeData={code:null,request:null,onOpen:null,status:'',approvalTag:null,expiresAt:0};
  const openCode=byId('coopOpenCode'), approveRequest=byId('coopApproveRequest');
  let activeSearch=null, verifyApproval=null, openingCode=false, approving=false;
  const showApprovalField=(show)=>{
    verifyPane.hidden=!show;
  };
  function resetSearch(){
    activeSearch?.abort(); activeSearch=null; verifyApproval=null;
    verification.hidden=true;showApprovalField(false);cancelCode.hidden=true;codeField.value='';
    byId('coopApprovalChoices').replaceChildren();byId('coopApprovalFallback').open=false;
  }
  function renderHostCode(){
    const x=hostCodeData;
    hostShare.hidden=!x.onOpen&&!x.code;
    byId('coopRoomCode').textContent=x.code||'';byId('coopDisplayCode').hidden=!x.code;
    openCode.hidden=!!x.code; openCode.disabled=openingCode||!x.onOpen;
    byId('coopRoomCodeStatus').textContent=x.status||'';
    byId('coopRoomCodeRequest').hidden=!x.request;
    byId('coopGuestRequestTag').textContent=x.request?.tag||'';
    approveRequest.disabled=approving;byId('coopRejectRequest').disabled=approving;
    byId('coopHostApproval').hidden=!x.approvalTag;
    byId('coopApprovalTag').textContent=x.approvalTag||'';
  }
  openCode.onclick=async()=>{
    if(openingCode||!hostCodeData.onOpen)return;
    openingCode=true;renderHostCode();
    try{await hostCodeData.onOpen();}catch{hostCodeData.status='Could not create a room code. Try again.';}
    finally{openingCode=false;renderHostCode();}
  };
  byId('coopCopyRoomCode').onclick=async()=>{
    if(!hostCodeData.code)return;
    const b=byId('coopCopyRoomCode');
    try{await navigator.clipboard.writeText(hostCodeData.code);b.textContent='Copied';}
    catch {
      const area=document.createRange();area.selectNodeContents(byId('coopRoomCode'));
      const selection=getSelection();selection.removeAllRanges();selection.addRange(area);
    }
  };
  approveRequest.onclick=async()=>{
    if(!hostCodeData.request||approving)return;
    approving=true;renderHostCode();
    try{hostCodeData.approvalTag=(await hostCodeData.request.approve())||null;}
    catch{hostCodeData.status='Could not approve this request. Ask your guest to try again.';}
    finally{approving=false;renderHostCode();}
  };
  byId('coopRejectRequest').onclick=()=>hostCodeData.request?.reject();
  function verify(){
    if(!verifyApproval)return;
    if(!verifyApproval(codeField.value))say('That verification code does not match. Ask the host for their approval code.',true);
  }
  byId('coopVerifyApproval').onclick=verify;
  codeField.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();verify();}};
  cancelCode.onclick=()=>{resetSearch();say('Room-code request canceled.');enabled();};
  async function search(code){
    resetSearch(); const mission=new AbortController();activeSearch=mission;cancelCode.hidden=false;
    say('Searching for the room…');enabled();
    try{
      const data=await requestRoomCode(code,{signal:mission.signal,
        onStatus:text=>{if(activeSearch===mission)say(text);},
        onRequestTag:tag=>{if(activeSearch===mission){byId('coopRequestTag').textContent=tag;verification.hidden=false;}},
        onApproval:(accept,tags)=>{
          if(activeSearch!==mission)return;
          verifyApproval=accept;showApprovalField(true);
          const list=byId('coopApprovalChoices');
          for(const tag of tags){
            if([...list.children].some(b=>b.dataset.approvalTag===tag))continue;
            const button=document.createElement('button');button.type='button';button.textContent=tag;
            button.dataset.approvalTag=tag;button.setAttribute('aria-label','Use matching host code '+tag);
            button.onclick=()=>{if(!accept(tag))say('This approval is no longer available.',true);};
            list.append(button);
          }
        },
      });
      if(activeSearch===mission){resetSearch();say('Opening the invitation…');run(onJoin,data);}
    }catch(error){
      if(activeSearch!==mission)return;
      resetSearch();
      say(error.message==='No matching approval. Check the room code and try again.' ? error.message : 'Could not reach that room. Try again.',true);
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
    solo.hidden = isMulti; coop.hidden = !isMulti; enabled();
    single.classList.toggle('on', !isMulti); multi.classList.toggle('on', isMulti);
    single.setAttribute('aria-pressed', String(!isMulti)); multi.setAttribute('aria-pressed', String(isMulti));
    if (isMulti && !role) say(available ? '' : 'Multiplayer is unavailable in this build.');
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
  picker.hidden = false;
  showSaved(savedFactory);
  if (role) {
    options.hidden = true; lobby.hidden = false;
    title.textContent = role === 'guest' ? 'Join a multiplayer factory' : 'Your multiplayer factory';
    say(available ? 'Connecting to the factory…' : 'Multiplayer is unavailable in this build.');
  }
  setMode(role ? 'multiplayer' : initialMode);
  enabled();

  return {
    setMode,
    roomCodeElement:hostShare,
    setRoomCode(update={}){
      if(Object.hasOwn(update,'code') && update.code!==hostCodeData.code) byId('coopCopyRoomCode').textContent='Copy code';
      Object.assign(hostCodeData,update);renderHostCode();
    },
    setSavedFactory: showSaved,
    setLobby({ status, error = false, inviteLink, busy, onEnter, enterLabel } = {}) {
      setMode('multiplayer'); options.hidden = true; lobby.hidden = false;
      if (typeof status === 'string') say(status, error);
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
