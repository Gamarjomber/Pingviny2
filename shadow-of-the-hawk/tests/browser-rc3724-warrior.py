"""Verify eight native warrior frames, hair variants, and contact playback in real Phaser."""
from build_path import build_path
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
root=Path(__file__).resolve().parents[1];rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile in ['balanced','horde','tactical']:
  row={'profile':profile,'pass':False,'errors':[]};rows.append(row);pg=b.new_page(viewport={'width':1280,'height':800});pg.on('pageerror',lambda e:row['errors'].append(str(e)))
  try:
   pg.set_content(build_path(profile).read_text(),wait_until='domcontentloaded',timeout=30000)
   pg.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=25000)
   pg.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless",{wing:["warrior","knight","mage","priest"]})}')
   pg.wait_for_function('window.__game.scene.getScene("Endless").view?.sprites',timeout=20000)
   row['cases']=pg.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,v=sc.view;sc.scene.pause();s.autoSpawn=false;q.world.solids=[];const ids=['original_blonde','golden_blonde','honey_brown','dark_brown','auburn','muted_ginger','raven_black','warm_chestnut','strawberry_blonde','midnight_raven'];let count=0;
   for(const id of ids)for(let f=0;f<8;f++){v.placeSprite(9000,'warrior',300,300,0,{alpha:1,hairColorId:id,attack:{frame:f,aim:0}});const im=v.sprites.get(9000);if(im.texture.key!==`spr_attack_warrior_${f}__hair_${id}`||im.texture.getSourceImage().width!==128||im.texture.getSourceImage().height!==128)throw Error(im.texture.key);count++;}
   s.combat.clear();s.enemies.clear();q.chain=[];q.groups=[];q.fallen=[];Object.assign(q.leader,{x:500,y:500,atkCd:999,skillCd:999});const u=q.addUnit('warrior');Object.assign(u,{x:520,y:500,atkCd:0,skillCd:999,hairColorId:'midnight_raven'});const e=s.enemies.spawn('wolf',u.x+10,u.y);e.hp=e.maxHp=10000;s.enemies.rebuildGrid();s.combat.updateUnit(u,0);u.atkCd=999;
   const keys=[];const sample=()=>{v.draw();keys.push(v.sprites.get(u.id).texture.key);};sample();s.combat.update(.08);sample();s.combat.update(.10);sample();s.combat.update(.28);sample();if(keys[0]!=='spr_attack_warrior_3__hair_midnight_raven'||keys[1]!=='spr_attack_warrior_4__hair_midnight_raven'||keys[2]!=='spr_attack_warrior_5__hair_midnight_raven'||keys[3].startsWith('spr_attack_warrior_'))throw Error(keys.join(','));const pre=e.hp;const phases=[];const capture=()=>{v.draw();phases.push(v.sprites.get(u.id).texture.key);};u.atkCd=.25;s.combat.updateUnit(u,0);capture();s.combat.updateUnit(u,.09);capture();s.combat.updateUnit(u,.06);capture();if(e.hp!==pre)throw Error('windup caused damage');s.combat.updateUnit(u,.12);capture();if(e.hp>=pre)throw Error('contact missing damage');u.atkCd=999;for(const dt of [.08,.10,.11,.10,.08]){s.combat.update(dt);capture();}const expected=[0,1,2,3,4,5,6,7];if(expected.some((f,i)=>phases[i]!==`spr_attack_warrior_${f}__hair_midnight_raven`)||phases[8].startsWith('spr_attack_warrior_'))throw Error(phases.join(','));return {textures:count,keys,phases};}''')
   assert not row['errors'],row['errors'];row['pass']=True
  except Exception as e:row['error']=repr(e)
  finally:pg.close()
  print(json.dumps(row),flush=True)
 b.close()
(root/'verification'/'rc3724-warrior-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
