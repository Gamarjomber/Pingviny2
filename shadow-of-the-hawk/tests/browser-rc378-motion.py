from build_path import build_path
from pathlib import Path
import json,os,sys,math
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile in ['balanced','horde','tactical']:
  r={'profile':profile,'pass':False,'errors':[]};rows.append(r);page=b.new_page(viewport={'width':1280,'height':800});page.on('pageerror',lambda e:r['errors'].append(str(e)))
  try:
   page.set_content((build_path(profile)).read_text(),wait_until='domcontentloaded',timeout=25000)
   page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=15000)
   page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless",{wing:["warrior","knight","mage","priest"]})}')
   page.wait_for_function('window.__game.scene.getScene("Endless").view?.transferArt',timeout=15000)
   r['art']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader,sv=sc.view;sc.scene.pause();s.autoSpawn=false;s.enemies.clear();const x=h.x,y=h.y;const textureKeys=['dash','split','rejoin','revive'].flatMap(k=>Array.from({length:4},(_,i)=>'vfx_'+k+'_'+i));const loaded=textureKeys.every(k=>sc.textures.exists(k));const u=q.chain[1];q.transferUnit(u,x+60,y+10,'split');q.transferUnit(u,x+20,y+15,'rejoin');const frames=[];for(const p of [.01,.26,.51,.76]){for(const f of q.transferEffects)f.age=f.duration*p;sv.drawTransfers();frames.push(sv.transferArt.images.filter(i=>i.visible).map(i=>({key:i.texture.key,x:i.x,y:i.y})));}q.transferEffects=[];sv.drawTransfers();const hidden=sv.transferArt.images.every(i=>!i.visible);sc.scene.resume();s.bus.emit('dash',{x,y,heading:1.3});s.bus.emit('unitRevived',{unitId:u.id,classId:u.classId,hp:u.hp,x:x+20,y:y+15});const effects=sc.children.list.filter(o=>o.depth===30&&o.texture?.key?.startsWith('vfx_')).map(o=>({key:o.texture.key,rotation:o.rotation,x:o.x,y:o.y}));return {loaded,frames,hidden,effects};}''')
   a=r['art'];assert a['loaded'],a;assert a['hidden'],a
   for i,frame in enumerate(a['frames']):
    assert [f['key'] for f in frame]==[f'vfx_split_{i}']*2+[f'vfx_rejoin_{i}']*2,frame
    assert frame[0]['x']!=frame[1]['x'] and frame[2]['x']!=frame[3]['x'],frame
   effects={e['key']:e for e in a['effects']};assert 'vfx_dash_0' in effects and 'vfx_revive_0' in effects,a;assert abs(effects['vfx_dash_0']['rotation']-1.3)<.001,a
   page.wait_for_timeout(1200)
   r['remaining']=page.evaluate('''()=>window.__game.scene.getScene('Endless').children.list.filter(o=>o.depth===30&&o.texture?.key?.startsWith('vfx_dash_')||o.depth===30&&o.texture?.key?.startsWith('vfx_revive_')).length''')
   assert r['remaining']==0,r;assert not r['errors'],r['errors'];r['pass']=True
  except Exception as e:r['error']=repr(e)
  finally:page.close()
  print(json.dumps(r),flush=True)
 b.close()
(root/'verification'/'rc378-motion-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
