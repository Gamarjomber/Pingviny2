"""RC31 browser integration: actual standalone Phaser game, controlled combat scenario."""
from build_path import build_path
from pathlib import Path
import json,sys
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile in ['balanced','horde','tactical']:
  r={'profile':profile,'pass':False,'errors':[]};rows.append(r);page=b.new_page(viewport={'width':1280,'height':720});page.on('pageerror',lambda e:r['errors'].append(str(e)))
  try:
   page.set_content((build_path(profile)).read_text(),wait_until='domcontentloaded',timeout=25000)
   page.wait_for_function('window.__game?.scene.isActive("MainMenu")',timeout=15000)
   page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless")}')
   page.wait_for_function('window.__game.scene.getScene("Endless").sim?.squad?.chain?.length>1',timeout=15000)
   r['scenario']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,c=s.combat,k=c.skills;sc.scene.pause();s.autoSpawn=false;q.world.solids=[];q.godMode=false;q.chain=[];q.groups=[];q.fallen=[];q.leader.x=450;q.leader.y=500;s.enemies.clear();c.clear();
   const a=q.addUnit('archer'),g=q.addUnit('gunner'),m=q.addUnit('mage');q.splitAt(2);Object.assign(a,{x:500,y:500,atkCd:0,skillCd:0,unsettled:false});Object.assign(g,{x:500,y:500,atkCd:0,unsettled:false});Object.assign(m,{x:550,y:500});k.field(m,'fire',18,5);
   const near=s.enemies.spawn('rat',535,535),far=s.enemies.spawn('wolf',600,500),other=s.enemies.spawn('rat',600,515);for(const e of [near,far,other])e.hp=e.maxHp=500;far.state='windup';s.enemies.rebuildGrid();k.cast(a);const target=c.selectTargets(g,175,1)[0];
   c.updateUnit(a,0);c.updateUnit(g,0);c.updateProjectiles(.5);const style=s.trance;style.value=94;s.bus.emit('damage',{kind:'unit',unitId:m.id,amount:10});s.bus.emit('damage',{kind:'unit',unitId:a.id,amount:10});sc.view.draw();sc.enemyView.draw();sc.combatView.draw();sc.drawHud();return {marked:far.markUntil>s.enemies.clock,target:target.id,expected:far.id,burn:far.burnUntil>s.enemies.clock,secondary:other.hp,style:style.value,version:window.__alphaVersion};}''')
   d=r['scenario'];assert d['marked'] and d['target']==d['expected'] and d['burn'] and d['secondary']<488 and d['style']==94 and d['version']=='0.01-rc35-roles',d
   assert not r['errors'],r;r['pass']=True
  except Exception as e:r['error']=repr(e)
  finally:page.close()
  print(json.dumps(r),flush=True)
 b.close()
(ROOT/'verification/rc31-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
