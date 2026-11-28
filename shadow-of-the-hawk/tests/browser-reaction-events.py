"""Exercise the new reaction adapter in an actual scene; synthetic boss/loot events are labelled."""
from build_path import build_path
from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
rows=[];errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1280,'height':720});page.on('pageerror',lambda e:errors.append(str(e)))
    html=(build_path()).read_text()
    page.set_content(html,wait_until='domcontentloaded',timeout=30000)
    page.wait_for_function('window.__game?.scene.isActive("MainMenu")',timeout=20000)
    page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless")}')
    page.wait_for_function('window.__game.scene.getScene("Endless").reactions?.bar.cells.size>1',timeout=20000)
    result=page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless'),r=s.reactions,q=s.sim.squad,sim=s.sim;
        s.scene.pause();sim.autoSpawn=false;sim.enemies.clear();q.godMode=false;
        const first=r.active?.text;const calls=[];const original=r.rx.trigger.bind(r.rx);r.rx.trigger=(event,cat,...args)=>{calls.push({event,id:cat?.id,rank:r.rx.trance});const old=Math.random;Math.random=()=>0;try{return original(event,cat,...args)}finally{Math.random=old}};
        const reset=()=>{r.rx.current=null;r.rx.pending=null;r.rx.lastGlobal=-999;r.rx.lastByCat={};r.hide();};
        q.world.solids=[];try{
            const cat=q.chain[0];const levels=[];
            for(const value of [63,80,94]){reset();sim.trance.value=value;r.trigger('ability',q.leader);r.update(.2);levels.push({trance:r.active.trance,text:r.active.text,emotion:r.active.emotion,portrait:r.panel.querySelector('img').src.startsWith('data:image/png')});}
            reset();sim.trance.value=0;cat.hp=cat.maxHp*.2;q.healUnit(cat,cat.maxHp*.5);const healed=r.active?.cat.id===cat.id;
            reset();cat.hurtGrace=0;cat.shield=0;q.damageUnit(cat,cat.hp-cat.maxHp*.2);const low=r.active?.cat.id===cat.id;
            reset();cat.hurtGrace=0;cat.shield=0;q.damageUnit(cat,cat.hp+1);s.chainBar.update();const down=q.fallen.find(u=>u.id===cat.id);q.leader.x=down.x;q.leader.y=down.y;q.updateFallen(.01);s.chainBar.update();
            reset();sim.warrior.abilityCooldownLeft=0;sim.warrior.abilityTimeLeft=0;sim.warrior.setEnabled(true);sim.warrior.updateAbility(.01,{ability:true});
            reset();sim.enemies.clear();for(let i=0;i<40;i++)sim.enemies.spawn('rat',q.leader.x+50+i,q.leader.y);r.nextCrowdCheck=0;r.nextOverwhelmed=0;r.update(.3);const crowd=calls.filter(x=>x.event==='overwhelmed').length;r.update(1);const crowdCooldown=calls.filter(x=>x.event==='overwhelmed').length===crowd;
            for(let i=0;i<15;i++)sim.enemies.hurt(sim.enemies.list[i],999,q.leader.x,q.leader.y,0);
            reset();sim.bus.emit('enemySpawned',{defId:'boss_test'});sim.bus.emit('enemySpawned',{defId:'elite_test'});sim.bus.emit('enemyDied',{defId:'boss_test'});sim.bus.emit('loot',{});sim.bus.emit('buff',{});sim.bus.emit('exitFound',{});
            reset();let oldCount=q.chain.length;while(q.chain.length>1)q.removeLastUnit();r.update(.3);const lastStand=calls.some(x=>x.event==='lastStand');r.update(.3);
            return {first,levels,healed,low,crowdCooldown,lastStand,calls,oldCount};
        }finally{r.rx.trigger=original;}}''')
    print(json.dumps(result,ensure_ascii=False),flush=True)
    assert result['first'],result
    assert [x['trance'] for x in result['levels']]==['low','mid','high'],result
    assert len({x['text'] for x in result['levels']})==3 and all(x['portrait'] for x in result['levels']),result
    assert result['healed'] and result['low'] and result['crowdCooldown'] and result['lastStand'],result
    events={x['event'] for x in result['calls']}
    assert {'ability','healed','lowHp','downed','allyDown','revived','allyRevived','overwhelmed','streak','bossAppear','eliteAppear','bossKilled','loot','buff','victory','lastStand'}<=events,events
    assert not errors,errors
    rows.append(result)
    b.close()
(ROOT/'verification/reaction-events-browser.json').write_text(json.dumps({'pass':True,'results':rows,'pageErrors':errors,'synthetic':['boss/elite notifications','loot/buff/exit notification','lastStand debug removal']},ensure_ascii=False,indent=2)+'\n')
