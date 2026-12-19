from playwright.sync_api import sync_playwright
import math, os, time

# Kör mot en separat lokal devserver; testar bara nya webbläsarprofiler.
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'])
    host=browser.new_context(viewport={"width":340,"height":240}).new_page()
    guest=browser.new_context(viewport={"width":340,"height":240}).new_page()
    failures=[]
    for page,name in [(host,'host'),(guest,'guest')]:
        page.on('pageerror',lambda e,name=name: (failures.append((name,str(e))),print('ERROR',name,str(e),flush=True)))
        page.on('console',lambda msg,name=name: (failures.append((name,msg.text)),print('CONSOLE',name,msg.text,flush=True)) if msg.type=='error' else None)
        page.route('https://fonts.googleapis.com/**',lambda route: route.fulfill(status=200,content_type='text/css',body=''))
        page.on('response', lambda resp,name=name: print('NET',name,resp.request.method,resp.status,resp.url.split('/')[-1][:6],flush=True) if '__potato_coop' in resp.url and resp.request.method=='GET' else None)
        page.on('requestfailed',lambda req,name=name: print('REQUEST',name,req.url,req.failure,flush=True))
        page.route('**/src/engine.js', lambda route: route.fulfill(status=200,content_type='application/javascript',body=route.fetch().text()+"\nrenderer.render = () => {};"))
        page.add_init_script('''if (!localStorage.getItem('potatogame-v4')) localStorage.setItem('potatogame-v4',JSON.stringify({throwawayTestSentinel:true}))''')
    base=os.environ.get('COOP_QA_URL','http://127.0.0.1:5187/')
    host.goto(base,wait_until="domcontentloaded")
    host.get_by_role('button',name='Host Co-op Preview').click()
    host.wait_for_function("window.__game?.session.started")
    invite=host.get_by_role('textbox',name='Co-op invite link').input_value()
    guest.goto(invite,wait_until="domcontentloaded")
    try: guest.wait_for_function("window.__game?.session.started",timeout=30000)
    except Exception:
        for page in [host,guest]: print('DIAG',page.url,page.evaluate("()=>[document.querySelector('#coopLobby')?.innerText,window.__game?.session.started,window.__game?.session.coopRole,window.__coopTest?.peer,document.visibilityState]"),flush=True)
        raise
    host.wait_for_function("window.__coopTest?.ghostVisible")
    guest.wait_for_function("window.__coopTest?.ghostVisible")
    print("Both independent browser contexts joined and show each other.",flush=True)
    state="""() => {const g=window.__game, h=window.__coopTest;return {p:g.P,stock:g.G.stock.potatoes,carry:g.session.carry.map(i=>i.stage),hostGuest:h.guestCarry.map(i=>i.stage),t:g.session.target?.id||g.session.target?.k,part:g.session.sliceAim, st:g.lines[0].st.map(s=>({ready:s.ready?.stage,frying:s.frying,t:s.t,prog:s.prog,cur:s.cur?.stage,busy:s.busy?.stage,insp:s.insp.length})), toast:document.querySelector('#toast').textContent}}"""
    def show(page):
        return page.evaluate(state)
    def plus(page, cond, timeout=16000):
        try: page.wait_for_function(cond,timeout=timeout)
        except Exception as e: print('HOST',show(host),'GUEST',show(guest),flush=True); raise
    aim="""async ({k,part,d})=>{const g=window.__game, logic=await import('/src/logic.js'); const s=g.lines[0].st[k]; const a=logic.benchAimAreas(s).find(x=>x.part===part); if(!a)throw Error('missing target '+part); const [x,y,z]=a.xyz; const [dx,dz]=d; Object.assign(g.P,{x:x+dx,z:z+dz,yaw:Math.atan2(dx,dz),pitch:Math.atan2(y-1.68,Math.hypot(dx,dz))});}"""
    def station(page,k,part='work',d=(0,1.25)):
        page.evaluate(aim,dict(k=k,part=part,d=d))
        plus(page,f"window.__game.session.target?.k === {k} && window.__game.session.sliceAim === '{part}'",5000)
    def look(page,x,y,z,dx,dz):
        page.evaluate("""([x,y,z,dx,dz])=>Object.assign(window.__game.P,{x:x+dx,z:z+dz,yaw:Math.atan2(dx,dz),pitch:Math.atan2(y-1.68,Math.hypot(dx,dz))})""",[x,y,z,dx,dz])
    def press(page,key):
        page.keyboard.press(key)
    def hold(page,key,cond):
        page.keyboard.down(key)
        try: plus(page,cond,25000)
        finally: page.keyboard.up(key)
    audit="""async ({id,owner,stage,checked,hostSide})=>{
      const g=window.__game, test=window.__coopTest;
      const {loose,coopItemId}=await import('/src/logic.js');
      const visible=o=>!!o && o.visible && (!!o.parent && (o.parent.type==='Scene'||visible(o.parent)));
      const all=[];
      const put=(owner,it,hidden=false)=>{if(it)all.push({owner,it,hidden});};
      for(const it of loose)put('floor',it);
      for(const it of g.session.carry)put(hostSide?'p1':'p2',it);
      if(hostSide) for(const it of test.guestCarry)put('p2',it,true);
      if(test.ghostItem) put(hostSide?'p2-visual':'p1',test.ghostItem);
      for(const [k,s] of g.lines[0].st.entries()){
        for(const lane of ['busy','ready','cur','back','insp','pin','inQ','out','more','rdy']){
          const list=Array.isArray(s[lane])?s[lane]:[s[lane]];
          for(const it of list)put(k+':'+lane,it);
        }
      }
      const found=all.filter(a=>coopItemId(a.it)===id), logical=found.filter(a=>a.owner!=='p2-visual'), onscreen=found.filter(a=>visible(a.it.g));
      // Tidigare kända meshgrupper för samma vara får inte flyta kvar i scenen.
      window.__seenItems??=new Set();
      for(const a of found)window.__seenItems.add(a.it.g);
      const old=[...window.__seenItems].filter(o=>visible(o)&&!found.some(a=>a.it.g===o));
      const vis=onscreen[0]?.it;
      return {owners:logical.map(a=>[a.owner,a.it.stage,!!a.it.ok]), onscreen:onscreen.length, old:old.length,
        position:vis?.g.position.toArray(), shape:vis?.shape, rgb:vis?.mat?.color.toArray(), texture:!!vis?.mat?.map,
        children:vis?.g.children.map(m=>[m.geometry?.uuid&&m.geometry.type,m.position.toArray(),m.rotation.toArray().slice(0,3)])};
    }"""
    carry_id="async()=>{const {coopItemId}=await import('/src/logic.js');return coopItemId(window.__game.session.carry[0]);}"
    item_id=None
    def check(label,owner,stage,checked=False,visible=True,exact=True):
        cutoff=time.time()+9
        while True:
            states=[page.evaluate(audit,dict(id=item_id,owner=owner,stage=stage,checked=checked,hostSide=(page==host))) for page in [host,guest]]
            ready=all(x["owners"]==[[owner,stage,checked]] and x["onscreen"]==int(visible) and not x["old"] for x in states)
            positions_agree=(not visible or owner in ('p1','p2') or (ready and math.dist(states[0]['position'],states[1]['position']) < .12))
            if ready and positions_agree and (not exact or not visible or states[0].get('children')==states[1].get('children')):break
            if time.time()>cutoff: raise AssertionError((label,states))
            time.sleep(.10)
        print(f"MATRIX {label}: id={item_id}, {owner}, stage={stage}, visible={visible}; one location per view, no old mesh",flush=True)
    def work(page,k,cond,label,owner,stage,is_checked):
        page.keyboard.down('e')
        try:
            plus(host,f"window.__game.lines[0].st[{k}].prog>0.04")
            plus(guest,f"window.__game.lines[0].st[{k}].prog>0.04")
            check(label,owner,stage,is_checked)
            plus(page,cond,25000)
        finally: page.keyboard.up('e')
    storage=host.evaluate("()=>{const s=window.__game.storeTargets()[0]; return [s.x, .52, s.z]}")
    look(host,*storage,0,-1.05); plus(host,"window.__game.session.target?.store")
    press(host,'q'); plus(host,"window.__game.session.carry.length===1")
    plus(guest,"window.__game.G.stock.potatoes===19")
    item_id=host.evaluate(carry_id); assert item_id
    check("raw sack → host hand","p1",0)
    # Lägg samma potatis framför båda. Bevara gästens siktpunkt när värden hinner ta föremålet först.
    look(host,0,0.12,0,0,0.9); plus(host,"!window.__game.session.target")
    press(host,'q'); plus(host,"window.__game.session.carry.length===0")
    floor=host.evaluate("async()=>{const {loose}=await import('/src/logic.js');return [loose[0].g.position.x, .2, loose[0].g.position.z]}")
    look(host,*floor,0,1.2); look(guest,*floor,.45,1.2)
    plus(host,"window.__game.session.look?.stage===0")
    plus(guest,"window.__game.session.look?.stage===0")
    check("host hand → floor","floor",0)
    guest.evaluate("window.firstFloorNode=window.__game.session.look.g")
    press(host,'q'); press(guest,'q')
    plus(host,"window.__game.session.carry.length===1")
    time.sleep(.6)
    assert show(guest)['carry']==[] and show(host)['hostGuest']==[],(show(host),show(guest))
    assert guest.evaluate("window.firstFloorNode.parent===null")
    plus(guest,"window.__coopTest.ghostItem?.stage===0 && window.__coopTest.ghostItem.g.parent?.visible")
    check("simultaneous pickup; host owns","p1",0)
    print("Host takes a potato: guest floor mesh detached, actual remote potato in hand.",flush=True)
    # Gästens Q över ett föremål på marken måste ta bort samma scenobjekt även hos värden.
    look(host,0,0.12,0,0,0.9); plus(host,"!window.__game.session.target")
    press(host,'q'); plus(host,"window.__game.session.carry.length===0")
    floor=host.evaluate("async()=>{const {loose}=await import('/src/logic.js');window.pickTest=loose[0].g;return [loose[0].g.position.x, .2, loose[0].g.position.z]}")
    look(guest,*floor,.45,1.2); plus(guest,"window.__game.session.look?.stage===0")
    press(guest,'q'); plus(guest,"window.__game.session.carry.length===1")
    floor_check=host.evaluate("()=>[window.pickTest.visible,window.pickTest.parent?.type]")
    plus(host,"window.__coopTest.ghostItem?.stage===0 && window.__coopTest.ghostItem.g.parent?.visible")
    check("guest takes floor potato","p2",0)
    print('Guest takes a potato: host old floor mesh hidden; actual remote potato in hand.',floor_check,flush=True)
    look(guest,0,0.12,0,0,0.9); plus(guest,"!window.__game.session.target")
    press(guest,'q'); plus(guest,"window.__game.session.carry.length===0")
    floor=host.evaluate("async()=>{const {loose}=await import('/src/logic.js');return [loose[0].g.position.x, .2, loose[0].g.position.z]}")
    look(host,*floor,0,1.2); plus(host,"window.__game.session.look?.stage===0")
    relay='**/__potato_coop/**'
    def drop_guest_frames(route):
        if route.request.method=='POST': return route.fulfill(status=204)
        return route.continue_()
    check("guest hand → floor","floor",0)
    guest.route(relay,drop_guest_frames)
    host.get_by_text('Co-op · waiting for your guest to reconnect',exact=True).wait_for(timeout=17000)
    press(host,'q'); plus(host,"window.__game.session.carry.length===1")
    station(host,0); press(host,'q'); plus(host,"window.__game.lines[0].st[0].cur")
    guest.get_by_text('Waiting for the host to reconnect. Factory paused.',exact=True).wait_for(timeout=17000)
    # Låt den pausade gästen försöka ta det gamla golvföremålet; kommandot får inte spelas upp.
    press(guest,'q')
    guest.unroute(relay,drop_guest_frames)
    guest.get_by_text('Co-op · connected to host',exact=True).wait_for(timeout=10000)
    check("reconnection floor → scale, no replay","0:cur",0)
    check("raw potato loaded on scale","0:cur",0)
    work(host,0,"window.__game.lines[0].st[0].insp.length===1","actively weighing","0:cur",0,False)
    check("weighed output","0:insp",0,True)
    station(guest,0,'out'); press(guest,'q'); plus(guest,"window.__game.session.carry[0]?.ok")
    check("weighed potato handed to guest","p2",0,True)
    station(guest,1); press(guest,'q'); plus(host,"window.__game.lines[0].st[1].busy?.stage===0")
    check("weighed potato loaded on peeler","1:busy",0,True)
    work(guest,1,"window.__game.lines[0].st[1].ready?.stage===1","actively peeling","1:busy",0,True)
    plus(host,"!window.__game.lines[0].st[1].ready?.peelRoll")
    check("peeled output","1:ready",1,True)
    station(host,1,'out'); time.sleep(.4); press(host,'q'); plus(host,"window.__game.session.carry[0]?.stage===1")
    check("peeled handoff to host","p1",1,True)
    station(host,2,'cutter'); press(host,'q'); plus(host,"window.__game.lines[0].st[2].busy?.stage===1")
    check("peeled potato loaded on slicer","2:busy",1,True)
    work(host,2,"window.__game.lines[0].st[2].ready?.stage===2","actively slicing","2:busy",1,True)
    check("sliced output","2:ready",2,True)
    station(guest,2,'out'); press(guest,'q'); plus(guest,"window.__game.session.carry[0]?.stage===2")
    check("sliced handoff to guest","p2",2,True)
    station(guest,3); press(guest,'q'); plus(host,"window.__game.lines[0].st[3].busy?.stage===2")
    check("raw slices loaded in fryer","3:busy",2,True)
    guest.keyboard.down('e')
    try:
        plus(host,"window.__game.lines[0].st[3].frying && window.__game.lines[0].st[3].t>0.2")
        plus(guest,"window.__game.lines[0].st[3].frying && window.__game.lines[0].st[3].t>0.2")
        check("actively frying in oil","3:busy",2,True,exact=False)
        plus(host,"window.__game.lines[0].st[3].t>2")
    finally: guest.keyboard.up('e')
    plus(host,"window.__game.lines[0].st[3].ready?.stage===3")
    plus(guest,"window.__game.lines[0].st[3].ready?.stage===3")
    meshcolor="()=>{const it=window.__game.lines[0].st[3].ready;return [it.mat.color.toArray(),it.g.children.length,it.mat.map===null]}"
    assert host.evaluate(meshcolor)==guest.evaluate(meshcolor),(host.evaluate(meshcolor),guest.evaluate(meshcolor))
    check("fried output","3:ready",3,True,exact=False)
    print("Both see the identical cooked color, curved chip-stack mesh count and unseasoned map.",flush=True)
    station(host,3,'out'); time.sleep(.45); press(host,'q'); plus(host,"window.__game.session.carry[0]?.stage===3")
    check("fried handoff to host","p1",3,True)
    station(host,4); press(host,'q'); plus(host,"window.__game.lines[0].st[4].busy?.stage===3")
    check("fried chips loaded at seasoning","4:busy",3,True)
    work(host,4,"window.__game.lines[0].st[4].ready?.stage===4","actively seasoning","4:busy",3,True)
    check("seasoned output","4:ready",4,True)
    plus(guest,"window.__game.lines[0].st[4].ready?.stage===4")
    mapcolor="()=>[...window.__game.lines[0].st[4].ready.mat.map.image.getContext('2d').getImageData(0,0,64,64).data]"
    host_tex=host.evaluate(mapcolor); guest_tex=guest.evaluate(mapcolor)
    print("SEASONING TEXTURE MATCH",host_tex==guest_tex,host_tex[:4],guest_tex[:4],flush=True)
    station(guest,4,'out'); plus(host,"!window.__game.lines[0].st[4].ready?.seasonSlide"); press(guest,'q'); plus(guest,"window.__game.session.carry[0]?.stage===4")
    plus(host,"window.__coopTest.ghostItem?.stage===4 && !!window.__coopTest.ghostItem?.mat?.map")
    assert host.evaluate("()=>[...window.__coopTest.ghostItem.mat.map.image.getContext('2d').getImageData(0,0,64,64).data]")==host_tex
    check("seasoned handoff to guest","p2",4,True)
    station(guest,5); press(guest,'q'); plus(host,"window.__game.lines[0].st[5].busy?.stage===4")
    check("seasoned chips loaded at bagger","5:busy",4,True)
    work(guest,5,"window.__game.lines[0].st[5].ready?.stage===5","actively sealing","5:busy",4,True)
    check("sealed output","5:ready",5,True)
    station(host,5,'out'); press(host,'q'); plus(host,"window.__game.session.carry[0]?.stage===5")
    check("sealed bag handoff to host","p1",5,True)
    print("Complete shared bag produced with two keyboard-controlled browser sessions.",flush=True)
    for page in [host,guest]:
        assert page.evaluate("localStorage.getItem('potatogame-v4')")=='{"throwawayTestSentinel":true}'
    print("Singleplayer save slots unchanged.",flush=True)
    assert floor_check[0] is False or floor_check[1] is None,floor_check
    assert host_tex==guest_tex
    # Modelltest för andra smaker utan att ändra butikens upplåsningar i previewn.
    flavors="""async()=>{const {itemFrom,clearCoopItem}=await import('/src/logic.js');const out=[];
      for(const fl of [0,1,8]){const it=itemFrom({id:9900+fl,seed:1254,st:4,q:1,fl,rid:'classic',rgb:[0.6,0.3,0.1],c:0xabcdef});
        out.push({fl,map:it.mat.map?[...it.mat.map.image.getContext('2d').getImageData(0,0,64,64).data]:null});
        clearCoopItem(it);}return out;}"""
    flavors_h=host.evaluate(flavors); flavors_g=guest.evaluate(flavors)
    assert flavors_h==flavors_g and flavors_h[0]['map']!=flavors_h[1]['map'] and flavors_h[2]['map'] is None
    print("Appearance fixture: salt, herb and unsalted textures round-trip consistently.",flush=True)
    assert not failures,failures
