"""RC30: actual Phaser runtime, class F dispatch, HUD and no ring."""
from build_path import build_path
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys
ROOT=Path(__file__).resolve().parents[1]
rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile in ['balanced','horde','tactical']:
  row={'profile':profile,'pass':False,'errors':[]};rows.append(row);page=b.new_page(viewport={'width':1280,'height':720});page.on('pageerror',lambda e:row['errors'].append(str(e)))
  try:
   page.set_content((build_path(profile)).read_text(),wait_until='domcontentloaded',timeout=25000)
   page.wait_for_function('window.__game?.scene.isActive("MainMenu")',timeout=15000)
   page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless")}')
   page.wait_for_function('window.__game.scene.getScene("Endless").sim?.squad?.chain?.length>1',timeout=15000)
   row['casts']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader,w=s.warrior;sc.scene.pause();s.autoSpawn=false;q.world.solids=[];q.godMode=false;const results=[];
     for(const cls of ['knight','warrior','swordsman','rogue','archer','mage','priest','gunner','bard']){
      w.clearEffects();w.abilityCooldownLeft=0;w.abilityHeld=false;s.enemies.clear();s.combat.skills.clear();h.classId=cls;h.id='leader';h.hp=100;if(cls==='priest'){if(q.chain.length<2)q.addUnit('mage');q.splitAt(1);}const u=q.chain[0];u.hp=u.maxHp/2;u.skillCd=5;
      const m=s.enemies.spawn('wolf',h.x+25,h.y);m.hp=200;m.maxHp=500;s.enemies.rebuildGrid();w.update(1/120,{ability:true});sc.drawHud();sc.view.draw();sc.combatView.draw();
      results.push({cls,path:!!w.pathArt,command:!!w.commandArt,cd:w.abilityCooldownLeft,guard:q.frontGuardHalfArc,speed:q.abilitySpeed,hp:h.hp,enemy:m.hp,rally:u.skillRally??0,slow:m.slowTime,groups:q.groups.length,hud:sc.hud.textContent.includes('F · ')});
     }return results;}''')
   assert all(c['cd']>0 and c['hud'] and (c['groups']==0 or c['cls'] in ['priest','gunner','bard']) for c in row['casts']),row
   for c in row['casts']:
    if c['cls']=='knight':assert c['speed']==100 and c['guard']>0 and c['slow']>0,c
    else:
     assert c['speed']==0 and c['guard']==0,c
     if c['cls'] in ['priest','bard','rogue','gunner']:assert c['command'],c
     elif c['cls'] in ['warrior','swordsman','archer','mage']:assert c['path'],c
     else:assert c['enemy']<200,c
   assert not row['errors'],row;row['pass']=True
   if profile=='balanced':page.screenshot(path=str(ROOT/'verification/rc30-preview.png'),timeout=8000)
  except Exception as e:row['error']=repr(e)
  finally:page.close()
  print(json.dumps(row,ensure_ascii=False),flush=True)
 b.close()
(ROOT/'verification/rc30-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
