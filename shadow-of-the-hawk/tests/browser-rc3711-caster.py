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
   page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless",{wing:["warrior","knight","warrior","swordsman"]})}')
   page.wait_for_function('window.__game.scene.getScene("Endless").view?.transferArt',timeout=15000)
   r['cases']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,v=sc.view,h=q.leader;sc.scene.pause();s.autoSpawn=false;q.godMode=true;q.world.solids=[];s.combat.clear();s.enemies.clear();q.chain=[];q.groups=[];q.fallen=[];const out=[];h.classId='warrior';h.atkCd=999;h.skillCd=999;h.skillPose=0;for(const id of ['mage','priest','bard']){s.combat.clear();s.enemies.clear();q.chain=[];const u=id==='leader'?h:q.addUnit(id);if(u!==h){u.x=h.x+(id==='priest'?20:80);u.y=h.y;u.unsettled=false;}u.skillCd=999;u.skillPose=0;u.atkCd=0;const target=s.enemies.spawn('wolf',u.x-10,u.y);target.hp=target.maxHp=10000;h.hp=h.maxHp-30;s.enemies.rebuildGrid();if(u===h)s.warrior.sweep(h,24,12,0,1);else s.combat.updateUnit(u,0);u.atkCd=999;const frames=[];for(const dt of [0,.04,.05,.12,.1]){if(dt)s.combat.update(dt);v.draw();const image=v.sprites.get(u===h?0:u.id);frames.push({key:image?.texture?.key,flip:image?.flipX,scale:image?.scaleX});}out.push({id,hp:target.hp,leaderHp:h.hp,leaderMax:h.maxHp,frames,projectiles:s.combat.projectiles.length});}return out;}''')
   for c in r['cases']:
    k='warrior' if c['id']=='leader' else c['id']; assert (c['leaderHp']>c['leaderMax']-30 if c['id']=='priest' else c['hp']<10000 or c['projectiles']>0),c
    assert [f['key'] for f in c['frames'][:4]]==[f'spr_attack_{k}_{i}' for i in [2,2,2,3]],c
    assert all(f['flip'] for f in c['frames'][:4]),c
    assert not c['frames'][4]['key'].startswith('spr_attack_'),c
   assert not r['errors'],r['errors'];r['pass']=True
  except Exception as e:r['error']=repr(e)
  finally:page.close()
  print(json.dumps(r),flush=True)
 b.close()
(root/'verification'/'rc3711-caster-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
