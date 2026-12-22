// Startkortets två spellägen. Den här modulen läser aldrig spelets sparplatser.
const byId = (id) => document.getElementById(id);
const roomPattern = /^[a-f0-9]{48}$/;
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
  return roomPattern.test(room) && fingerprintPattern.test(host) ? { room, host } : null;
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
  let activeOperation = false, lobbyAction = null, lobbyBusy = false;
  const say = (text = '', error = false) => {
    notice.textContent = text; notice.dataset.error = error ? 'true' : 'false';
  };
  const enabled = () => {
    create.disabled = !available || !onCreate || activeOperation;
    resume.disabled = !available || !onContinue || activeOperation;
    input.disabled = !available || !onJoin || activeOperation;
    join.disabled = input.disabled;
    enter.disabled = lobbyBusy || activeOperation || !lobbyAction;
  };
  function setMode(mode) {
    const isMulti = mode === 'multiplayer';
    solo.hidden = isMulti; coop.hidden = !isMulti;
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
    const invitation = parseCoopInvitation(input.value);
    if (!invitation) {
      input.setAttribute('aria-invalid', 'true');
      say('Paste the complete invite link shared by the host.', true);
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
    setSavedFactory: showSaved,
    setLobby({ status, error = false, inviteLink, busy, onEnter, enterLabel } = {}) {
      setMode('multiplayer'); options.hidden = true; lobby.hidden = false;
      if (typeof status === 'string') say(status, error);
      if (typeof busy === 'boolean') lobbyBusy = busy;
      if (inviteLink !== undefined) {
        const accepted = parseCoopInvitation(inviteLink);
        const link = accepted ? String(inviteLink).trim() : '';
        if (link !== output.value) copy.textContent = 'Copy link';
        output.value = link; share.hidden = !link;
      }
      if (onEnter !== undefined) lobbyAction = onEnter;
      if (typeof enterLabel === 'string') enter.textContent = enterLabel;
      enter.hidden = !lobbyAction;
      enabled();
    },
  };
}
