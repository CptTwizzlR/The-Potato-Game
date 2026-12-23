import { coopAvailable, soloLink } from './coop-config.js';
import { createSaveFactory, listSaveFactories, renameSaveFactory, deleteSaveFactory, factoryHref, saveFactoryAutosaves, restoreFactoryAutosave } from './save-store.js';
import { savedJoinCode } from './coop-discovery.js';

const make=(tag,text,klass)=>{
  const el=document.createElement(tag);
  if(text)el.textContent=text;
  if(klass)el.className=klass;
  return el;
};
const button=(text,action,klass)=>{
  const el=make('button',text,klass);el.type='button';el.onclick=action;return el;
};
const labelFor=(label,input)=>{
  const el=make('label',label);el.htmlFor=input.id;return el;
};
const cash=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const date=new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'});

// The mode changes how the selected factory is opened, not which factory gets saved.
export function mountSaveMenu(root){
  const area=make('section',null,'save-library');
  area.setAttribute('aria-labelledby','saveLibraryTitle');
  const top=make('div',null,'save-library-top');
  const title=make('h2','Your factories');title.id='saveLibraryTitle';top.append(title);
  const list=make('div',null,'save-list');
  const info=make('p','Saves are stored in this browser.','dim');
  const notice=make('p',null,'save-notice');notice.setAttribute('role','status');
  const fresh=button('New factory',()=>renderForm(),'on');
  top.append(fresh);area.append(top,list,info,notice);root.replaceChildren(area);
  let entries=[],selected=null;
  function show(msg=''){notice.textContent=msg;}
  async function navigate(entry, mode){
    try{
      const href=await factoryHref(entry,mode);
      if(!href)throw Error('Factory unavailable');
      const target=new URL(href,location.href);
      if(target.pathname===location.pathname&&target.search===location.search){
        history.replaceState(null,'',target.href);location.reload();
      }else location.assign(target.href);
    }catch{show('Could not open this factory. Check browser storage and try again.');}
  }
  async function copy(code,status){
    try{await navigator.clipboard.writeText(code);status.textContent='Copied';}
    catch {
      const field=make('input');field.value=code;field.readOnly=true;
      status.replaceChildren(field);field.focus();field.select();
    }
  }
  function render(focus=false){
    entries=listSaveFactories();
    if(!entries.some(e=>e.id===selected))selected=entries[0]?.id??null;
    list.replaceChildren();
    if(!entries.length){
      list.append(make('p','No factories yet. Start one or join a friend below.','dim'));
      return;
    }
    for(const entry of entries){
      const on=entry.id===selected, card=make('article',null,'save-card');
      card.dataset.saveId=entry.id;
      const select=button(entry.name,()=>{selected=entry.id;show();render(true);},'save-select');
      select.setAttribute('aria-expanded',String(on));
      const meta=make('small',entry.hasSave
        ? `Day ${entry.day??1} · ${Number.isFinite(entry.money)?cash.format(entry.money):'–'}${entry.mode==='multiplayer'?' · Last opened in Multiplayer':' · Last opened in Singleplayer'}`
        : 'New factory · Not started');
      select.append(meta);card.append(select);list.append(card);
      if(!on)continue;
      if(focus)select.focus();
      const actions=make('div',null,'save-actions'), problem=entry.multiplayerProblem||entry.problem||'';
      const solo=button('Singleplayer',()=>navigate(entry,'solo'),entry.mode!=='multiplayer'?'on':''),
        multi=button('Multiplayer',()=>navigate(entry,'multiplayer'),entry.mode==='multiplayer'?'on':'');
      solo.disabled=!!entry.bankrupt||!!entry.problem;
      multi.disabled=!coopAvailable||!!problem||solo.disabled;
      if(problem)multi.title=problem;
      actions.append(solo,multi);card.append(actions);
      if(problem)card.append(make('p',problem,'dim'));
      const details=make('div',null,'save-details');
      details.append(button('Rename',()=>renderForm(entry),'save-subtle'));
      details.append(button('Delete save',()=>renderDelete(entry),'save-subtle save-delete'));
      const code=entry.room?savedJoinCode(entry.room):null;
      if(code){
        const copyBtn=button('Copy code',()=>copy(code,copyState),'save-subtle');
        const ready=make('span','Join code: ','save-code'),copyState=make('span');
        copyState.setAttribute('aria-live','polite');
        ready.append(make('code',code));details.append(ready,copyBtn,copyState);
      }
      card.append(details);
      if(code)card.append(make('p','Friends can reuse this code when you host this factory.','dim'));
      const backups=saveFactoryAutosaves(entry);
      if(backups.length){
        const list=make('details',null,'save-backups');
        list.append(make('summary','Autosaves'));
        for(const {day,money} of backups){
          const restore=button(`Restore day ${day} · ${cash.format(money)}`,async()=>{
            if(restore.dataset.confirm!=='yes'){
              restore.dataset.confirm='yes';restore.textContent=`Restore day ${day} and replace current progress?`;
              return;
            }
            if(await restoreFactoryAutosave(entry,day)){render(true);show(`Restored day ${day}.`);}
            else show('Could not restore this autosave. Make sure the factory is closed in other tabs.');
          },'save-subtle');
          list.append(restore);
        }
        card.append(list);
      }
      if(entry.updatedAt) {
        const d=new Date(entry.updatedAt);
        if(Number.isFinite(d.getTime()))card.append(make('p',`Saved ${date.format(d)}`,'dim save-date'));
      }
    }
  }
  function renderDelete(entry){
    show();
    const card=make('section',null,'save-delete-confirm');
    const heading=make('h3','Delete this factory?');
    const question=make('p');
    question.append(make('strong',entry.name),document.createTextNode(' will be permanently deleted, including its autosaves and multiplayer progress. This cannot be undone.'));
    const actions=make('div',null,'save-actions');
    const cancel=button('Cancel',()=>{selected=entry.id;render(true);},'on');
    const confirm=button('Permanently delete',async()=>{
      cancel.disabled=confirm.disabled=fresh.disabled=true;
      const result=await deleteSaveFactory(entry);
      fresh.disabled=false;
      if(result==='deleted'){
        selected=null;render(true);if(!entries.length)fresh.focus();show('Factory deleted.');
      }else{
        selected=entry.id;render(true);
        show(result==='busy'?'Close this factory in all other tabs before deleting it.':
          result==='changed'?'This factory changed. Review it and confirm deletion again.':
          result==='cleanup_failed'?'The factory was removed from the list, but browser storage could not remove all its data.':
          'Could not delete this factory. Check browser storage and try again.');
      }
    },'save-danger');
    actions.append(cancel,confirm);card.append(heading,question,actions);list.replaceChildren(card);
    cancel.focus();
  }
  function renderForm(entry=null){
    show();
    const form=make('form',null,'save-form');
    const input=make('input');input.id='saveFactoryName';input.type='text';input.autocomplete='off';input.required=true;
    input.maxLength=40;input.value=entry?.name||'';input.placeholder='e.g. Bramble Chips';
    const submit=make('button',entry?'Save name':'Create factory','on');submit.type='submit';
    const cancel=button('Cancel',()=>{render(true);fresh.focus();});
    form.append(labelFor('Factory name',input),input,submit,cancel);list.replaceChildren(form);
    form.onsubmit=e=>{
      e.preventDefault();
      const name=input.value.trim();
      if(!name){input.setCustomValidity('Enter a factory name.');input.reportValidity();return;}
      try{
        const saved=entry?renameSaveFactory(entry.id,name):createSaveFactory(name);
        if(!saved)throw Error('Cannot save');
        selected=saved.id;render(true);show(entry?'Factory renamed.':'Factory created. Choose how to play.');
      }catch{show('Could not save this name. Check browser storage and try again.');}
    };
    input.oninput=()=>input.setCustomValidity('');
    input.focus();input.select();
  }
  render();
  return {render};
}

export function linkToSaveList(){
  const url=new URL(soloLink());url.searchParams.delete('save');url.searchParams.delete('multiplayer');
  return url.href;
}
