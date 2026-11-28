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
   r['cases']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,v=sc.view,h=q.leader,w=s.warrior;sc.scene.pause();s.autoSpawn=false;q.godMode=true;q.world.solids=[];const out=[];
   for(const cls of ['rogue','archer','gunner']){w.clearEffects();w.abilityHeld=false;w.abilityCooldownLeft=0;w.slashCd=999;s.combat.clear();s.enemies.clear();Object.assign(h,{classId:cls,x:500,y:500,heading:Math.PI,speed:cls==='gunner'?0:q.cfg.leaderSpeed,atkCd:999,skillCd:999});
   const e=s.enemies.spawn('wolf',450,500);e.hp=e.maxHp=1000;e.targetUnitId=null;e.state='chase';s.enemies.rebuildGrid();const frames=[];function sample(){v.draw();const image=v.sprites.get(0);frames.push({key:image.texture.key.split('__hair_')[0],flip:image.flipX});}function step(dt){w.update(dt,{ability:false});sample();}
   w.update(0,{ability:true});sample();if(cls==='rogue'){step(.1);step(.1);step(.15);step(.1);}else if(cls==='archer'){h.x-=40;step(.1);step(.1);step(.1);step(.1);}else{step(.15);step(.15);step(.32);step(.17);step(.18);}const result={cls,frames,pathEffects:w.pathEffects.length,decoy:!!e.decoy,hp:e.hp,active:w.abilityActive};w.clearEffects();sample();result.final=frames.at(-1);out.push(result);
   }return out;}''')
   for c in r['cases']:
    k=c['cls'];frames=c['frames'];keys=[f['key'] for f in frames];assert all(f'spr_leader_{k}_{i}' in keys for i in ({'rogue':[2,3],'archer':[0,2,3],'gunner':[0,1,2,3]}[k])),c
    assert all(f['flip'] for f in frames if f['key'].startswith('spr_leader_')),c
    assert not c['final']['key'].startswith('spr_leader_'),c
    if k=='rogue':assert c['decoy'],c
    if k=='archer':assert c['pathEffects']>=1 or c['hp']<1000,c
    if k=='gunner':assert c['hp']<1000 and not c['active'],c
   assert not r['errors'],r['errors'];r['pass']=True
  except Exception as e:r['error']=repr(e)
  finally:page.close()
  print(json.dumps(r),flush=True)
 b.close()
(root/'verification'/'rc3713-leader-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
