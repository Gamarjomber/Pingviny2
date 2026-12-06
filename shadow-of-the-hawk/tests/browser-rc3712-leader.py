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
   r['cases']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,v=sc.view,h=q.leader,w=s.warrior;sc.scene.pause();s.autoSpawn=false;q.godMode=true;q.world.solids=[];s.combat.clear();s.enemies.clear();const out=[];for(const cls of ['knight','warrior','swordsman']){w.clearEffects();w.abilityHeld=false;w.abilityCooldownLeft=0;h.classId=cls;h.heading=Math.PI;h.speed=q.cfg.leaderSpeed;h.atkCd=999;h.skillCd=999;w.update(0,{ability:true});const duration=w.leaderVisual.duration;const frames=[];function sample(){v.draw();const image=v.sprites.get(0);frames.push({key:image.texture.key.split('__hair_')[0],flip:image.flipX});}sample();w.update(.12,{ability:false});sample();w.update(.12,{ability:false});sample();w.update(duration-.24+.05,{ability:false});sample();w.update(.2,{ability:false});sample();w.update(.2,{ability:false});sample();out.push({cls,frames,duration,cleared:w.leaderVisual===null});}return out;}''')
   for c in r['cases']:
    k=c['cls']; frames=c['frames']; expect=[0,1,1 if k=='swordsman' else 2,2 if k=='swordsman' else 3,3]
    assert [f['key'] for f in frames[:5]]==[f'spr_leader_{k}_{i}' for i in expect],c
    assert all(f['flip'] for f in frames[:5]),c
    assert c['cleared'] and not frames[-1]['key'].startswith('spr_leader_'),c
   assert not r['errors'],r['errors'];r['pass']=True
  except Exception as e:r['error']=repr(e)
  finally:page.close()
  print(json.dumps(r),flush=True)
 b.close()
(root/'verification'/'rc3712-leader-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
