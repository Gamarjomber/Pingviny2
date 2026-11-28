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
   page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless") }')
   page.wait_for_function('window.__game.scene.getScene("Endless").view?.transferArt',timeout=15000)
   r['cases']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,k=s.combat.skills,v=sc.view;sc.scene.pause();s.autoSpawn=false;q.godMode=true;q.world.solids=[];const out=[];for(const cls of ['knight','warrior','swordsman']){s.combat.clear();s.enemies.clear();q.chain=[];q.groups=[];q.fallen=[];q.leader.x=500;q.leader.y=500;const guard=q.addUnit('knight'),u=q.addUnit(cls);if(!q.splitAt(1))throw Error('split failed '+cls);q.transferEffects.length=0;Object.assign(u,{x:550,y:500,skillCd:0,skillProbe:0,hp:u.maxHp*.6});Object.assign(guard,{x:515,y:500,skillCd:99});const e=s.enemies.spawn('wolf',u.x-15,u.y);e.hp=e.maxHp=1000;s.enemies.rebuildGrid();const cast=k.cast(u);const frames=[];function sample(){v.draw();const im=v.sprites.get(u.id);frames.push({key:im.texture.key.split('__hair_')[0],flip:im.flipX});}sample();for(const dt of [.08,.08,.12,.10]){k.update(dt,q.aliveUnits());sample();}out.push({cls,cast,frames,final:frames.at(-1)});}return out;}''')
   for c in r['cases']:
    k=c['cls'];keys=[f['key'] for f in c['frames']];assert c['cast'],c
    assert keys[0]==f'spr_deployed_{k}_2' and f'spr_deployed_{k}_3' in keys,c
    assert all(f['flip'] for f in c['frames'] if f['key'].startswith('spr_deployed_')),c
    assert not c['final']['key'].startswith('spr_deployed_'),c
   assert not r['errors'],r['errors'];r['pass']=True
  except Exception as e:r['error']=repr(e)
  finally:page.close()
  print(json.dumps(r),flush=True)
 b.close()
(root/'verification'/'rc3715-deployed-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
