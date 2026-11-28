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
   for(const cls of ['mage','priest','bard']){w.clearEffects();w.abilityHeld=false;w.abilityCooldownLeft=0;w.slashCd=999;s.combat.clear();s.enemies.clear();Object.assign(h,{classId:cls,x:500,y:500,heading:Math.PI,speed:q.cfg.leaderSpeed,atkCd:999,skillCd:999});
   for(const u of q.chain.slice(1)){u.x=520;u.y=500;}
   const frames=[];let rescued=false,field=false,concert=false;let detached=null;
   if(cls==='priest'){if(!q.splitAt(1))throw Error('split failed');detached=q.groups[0].units[0];detached.hp=20;}
   function sample(){v.draw();const image=v.sprites.get(0);frames.push({key:image.texture.key.split('__hair_')[0],flip:image.flipX});}function step(dt){w.update(dt,{ability:false});sample();}
   w.update(0,{ability:true});if(!w.abilityActive)throw Error('activation failed '+cls);sample();step(.07);step(.08);step(.10);step(.06);
   if(cls==='mage'){h.x-=45;step(.04);field=w.pathEffects.length>0;step(.07);step(.08);step(.10);step(.06);}
   if(cls==='priest'){for(const g of q.groups)g.pendingJoin=true;q.checkRejoin(false);rescued=q.chain.includes(detached)&&detached.hp>20&&detached.fieldShield>0;sample();step(.07);step(.08);step(.10);step(.06);}
   if(cls==='bard'){concert=!!s.combat.skills.concert;}
   w.clearEffects();sample();out.push({cls,frames,field,rescued,concert,final:frames.at(-1)});
   }return out;}''')
   for c in r['cases']:
    k=c['cls'];frames=c['frames'];keys=[f['key'] for f in frames];assert all(f'spr_leader_{k}_{i}' in keys for i in [2,3]),c
    assert all(f['flip'] for f in frames if f['key'].startswith('spr_leader_')),c
    assert not c['final']['key'].startswith('spr_leader_'),c
    assert c[{'mage':'field','priest':'rescued','bard':'concert'}[k]],c
   assert not r['errors'],r['errors'];r['pass']=True
  except Exception as e:r['error']=repr(e)
  finally:page.close()
  print(json.dumps(r),flush=True)
 b.close()
(root/'verification'/'rc3714-leader-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
