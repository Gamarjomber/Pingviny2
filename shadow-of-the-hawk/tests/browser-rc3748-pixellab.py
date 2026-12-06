from pathlib import Path
from build_path import build_path
from playwright.sync_api import sync_playwright
import json, os
ROOT=Path(__file__).resolve().parents[1]
row={'profile':'balanced','pass':False,'errors':[]}
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  page=b.new_page(viewport={'width':960,'height':540});page.on('pageerror',lambda e:row['errors'].append(str(e)))
  page.set_content(build_path().read_text(),wait_until='domcontentloaded',timeout=30000)
  page.wait_for_function('window.__game?.scene.isActive("MainMenu")',timeout=25000)
  page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless",{wing:["warrior","knight","mage","priest"]})}')
  page.wait_for_function('window.__game.scene.getScene("Endless").view?.sprites.size>0',timeout=20000)
  row['cases']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader,v=sc.view;sc.scene.pause();s.autoSpawn=false;q.world.solids=[];const out=[];
  for(const cls of ['knight','warrior','swordsman','rogue','archer','gunner','mage','priest','bard']){s.combat.clear();s.enemies.clear();q.chain=[];q.groups=[];q.fallen=[];q.transferEffects=[];Object.assign(h,{x:500,y:500,hp:h.maxHp,atkCd:999,skillCd:999});const u=q.addUnit(cls);Object.assign(u,{x:520,y:500,mode:'chain',skillCd:999,atkCd:0,unsettled:false});const e=s.enemies.spawn('wolf',530,500);e.hp=e.maxHp=10000;s.enemies.rebuildGrid();function sample(){v.draw();const im=v.sprites.get(u.id);return {key:im.texture.key,scale:im.scaleX,angle:im.angle};}u.mode='travel';s.combat.updateUnit(u,0);const moving=sample();s.combat.clear();u.mode='hold';u.atkCd=0;s.combat.updateUnit(u,0);const held=sample();s.combat.clear();const idle=sample();q.knockDown(u);const downStart=sample();u.downTimeLeft-=1;const downEnd=sample();out.push({cls,moving,held,idle,downStart,downEnd});}return out;}''')
  for c in row['cases']:
   cls=c['cls'];
   if cls!='priest':
    assert c['moving']['key'].startswith('spr_pl_basic_move_'+cls+'_'),c
    assert c['downEnd']['key'].startswith('spr_pl_down_'+cls+'_8__hair_'),c
    assert c['downEnd']['angle']==0,c
    assert abs(c['moving']['scale']-56/3/360*1.4*3)<.001,c
    if cls!='archer':
     assert c['held']['key'].startswith('spr_pl_basic_hold_'+cls+'_'),c
     assert c['idle']['key'].startswith('spr_pl_idle_'+cls+'_'),c
  assert not row['errors'],row['errors'];row['pass']=True;b.close()
except Exception as e:row['error']=repr(e)
finally:
 (ROOT/'verification'/'rc3748-pixellab-browser.json').write_text(json.dumps(row,indent=2)); print(json.dumps(row,ensure_ascii=False))
raise SystemExit(0 if row['pass'] else 1)
