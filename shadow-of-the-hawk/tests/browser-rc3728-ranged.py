from build_path import build_path
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys
root=Path(__file__).resolve().parents[1];rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile in ['balanced','horde','tactical']:
  row={'profile':profile,'pass':False,'errors':[]};rows.append(row);pg=b.new_page(viewport={'width':1280,'height':800});pg.on('pageerror',lambda e:row['errors'].append(str(e)))
  try:
   pg.set_content(build_path(profile).read_text(),wait_until='domcontentloaded',timeout=30000)
   pg.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=30000)
   pg.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless",{wing:["knight","warrior","mage","priest"]})}')
   pg.wait_for_function('window.__game.scene.getScene("Endless").combatView',timeout=25000)
   row['checks']=pg.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,k=s.combat.skills,w=s.warrior,h=q.leader;sc.scene.pause();s.autoSpawn=false;q.world.solids=[];q.godMode=true;const out=[];const spawn=(x,y)=>{const e=s.enemies.spawn('wolf',x,y);e.hp=e.maxHp=1000;s.enemies.rebuildGrid();return e;};for(const id of ['archer','gunner','mage','bard']){s.combat.clear();s.enemies.clear();w.clearEffects();q.chain=[];q.groups=[];q.fallen=[];const g=q.addUnit('knight'),u=q.addUnit(id);if(!q.splitAt(1))throw Error('split');Object.assign(h,{x:500,y:500,classId:'knight',hp:50});Object.assign(u,{x:550,y:500,skillCd:0,skillProbe:0,hp:30});Object.assign(g,{x:530,y:500,skillCd:999,hp:30});const e=spawn(620,500);if(!k.cast(u))throw Error('cast '+id);const f=k.fields[0];if(id==='archer'&&(!f||f.x!==620||f.traps.length!==3))throw Error('trap range');if(id==='mage'&&(!f||f.x!==620))throw Error('fire range');if(u.hp!==(id==='mage'?30:33))throw Error('heal '+id);if(id==='bard'&&g.hp!==33)throw Error('bard ally');if(id==='gunner'&&e.hp>=1000)throw Error('shot');sc.view.draw();sc.combatView.draw();out.push({id,hp:u.hp,field:f?.kind??null,fieldX:f?.x??null,enemyHp:e.hp});}for(const id of ['archer','mage']){s.combat.clear();s.enemies.clear();w.clearEffects();w.abilityHeld=false;w.abilityCooldownLeft=0;Object.assign(h,{x:500,y:500,heading:0,speed:63,classId:id,hp:50});w.update(.01,{ability:true});for(let i=0;i<3;i++){h.x+=12;w.update(.1,{ability:false});}const f=w.pathEffects[0];if(!f||Math.hypot(f.x-h.x,f.y-h.y)<32)throw Error('F range '+id);const e=spawn(f.x,f.y);w.update(.13,{ability:false});sc.combatView.draw();if(e.hp>=1000||h.hp!==(id==='archer'?53:50))throw Error('F hit '+id);out.push({id:id+' F',distance:Math.hypot(f.x-h.x,f.y-h.y),enemyHp:e.hp,hp:h.hp});}return out;}''')
   assert not row['errors'],row['errors'];row['pass']=True
  except Exception as e:row['error']=repr(e)
  finally:pg.close()
  print(json.dumps(row),flush=True)
 b.close()
(root/'verification'/'rc3728-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
