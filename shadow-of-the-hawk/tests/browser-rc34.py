from build_path import build_path
from pathlib import Path
import json,os,sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile in ['balanced','horde','tactical']:
  r={'profile':profile,'pass':False,'errors':[]};rows.append(r);page=b.new_page(viewport={'width':1280,'height':800});page.on('pageerror',lambda e:r['errors'].append(str(e)))
  try:
   page.set_content((build_path(profile)).read_text(),wait_until='domcontentloaded',timeout=25000)
   page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=15000)
   page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless")}')
   page.wait_for_function('window.__game.scene.getScene("Endless").sim?.squad?.chain?.length>1',timeout=15000)
   r['forms']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,k=s.combat.skills;s.autoSpawn=false;q.godMode=true;q.world.solids=[];const out=[];for(const id of ['knight','warrior','swordsman','rogue','archer','mage','priest','gunner','bard']){s.combat.clear();s.enemies.clear();q.chain=[];q.groups=[];q.fallen=[];const guard=q.addUnit('knight'),u=q.addUnit(id);if(!q.splitAt(1))throw Error('split failed '+id);const hx=q.leader.x,hy=q.leader.y;Object.assign(u,{x:hx+40,y:hy,skillCd:0,skillProbe:0,hp:u.maxHp*.6});Object.assign(guard,{x:hx+12,y:hy,skillCd:10});const e=s.enemies.spawn('wolf',u.x+15,u.y);e.hp=e.maxHp=1000;s.enemies.rebuildGrid();const cast=k.cast(u);k.update(.11,q.aliveUnits());sc.view.draw();sc.combatView.draw();out.push({id,cast,fields:k.fields.map(f=>f.kind),effects:k.effects.map(f=>f.kind)});}return out;}''')
   assert all(x['cast'] and x['effects'] for x in r['forms']),r['forms'];assert not r['errors'],r['errors'];r['pass']=True
  except Exception as e:r['error']=repr(e)
  finally:page.close()
  print(r,flush=True)
 b.close()
(root/'verification/rc34-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
