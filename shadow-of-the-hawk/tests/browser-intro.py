from pathlib import Path
from build_path import build_path
from playwright.sync_api import sync_playwright
import json, sys, math
ROOT=Path(__file__).resolve().parents[1]
rows=[]
simulated="--simulate-blocked" in sys.argv
blocked="--blocked" in sys.argv or simulated
profiles=[x for x in sys.argv[1:] if x not in ("--blocked","--simulate-blocked")] or ["balanced","horde","tactical"]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files','--autoplay-policy='+('user-gesture-required' if blocked and not simulated else 'no-user-gesture-required')])
    for profile in profiles:
        context=browser.new_context(viewport={'width':960,'height':540})
        page=context.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        row={'profile':profile,'pass':False};rows.append(row)
        try:
            html=build_path(profile).read_text()
            if simulated:
                html=html.replace('<head>','<head><script>const originalAudioPlay=HTMLMediaElement.prototype.play;let audioDenied=false;HTMLMediaElement.prototype.play=function(){if(this.tagName==="AUDIO"&&!audioDenied){audioDenied=true;return Promise.reject(new DOMException("Autoplay blocked by test","NotAllowedError"));}return originalAudioPlay.call(this);};</script>',1)
            page.set_content(html,wait_until='domcontentloaded',timeout=25000)
            row['policy']='simulated-blocked' if simulated else 'blocked' if blocked else 'allowed'
            page.wait_for_function('window.__game?.scene.isActive("MainMenu") && window.__game.scene.getScene("MainMenu").introState==="studio"',timeout=15000)
            row['studioStarted']=True
            page.evaluate('''()=>{window.__studioSamples=[];const s=window.__game.scene.getScene('MainMenu');const capture=()=>{if(s.introState!=='studio'||!s.studioAudio)return;const a=s.studioAudio;window.__studioSamples.push([s.studioTime(),Number.isFinite(a.duration)?a.duration:3.221043,s.studioLayer.alpha,a.muted]);requestAnimationFrame(capture)};capture()}''')
            if blocked:
                page.wait_for_function('()=>{const s=window.__game.scene.getScene("MainMenu");return s.studioSilentStart!==null&&s.studioTime()>.2&&s.studioLayer.alpha===0}',timeout=5000)
                row['automaticSilentFallback']=True
            else:
                page.wait_for_function('()=>{const s=window.__game.scene.getScene("MainMenu");return s.studioAudio?.currentTime>.2&&!s.studioAudio.muted&&s.studioSilentStart===null&&s.studioLayer.alpha===0}',timeout=5000)
            # Do not interact at all until the title; the blocked path must never wait for a gesture.
            page.wait_for_function('()=>{const s=window.__game.scene.getScene("MainMenu");return s.studioTime()>1.7&&s.studioTime()<2.60&&s.studioLayer.alpha>.99}',timeout=6000)
            row['studioReveal']=True
            page.wait_for_function('()=>{const s=window.__game.scene.getScene("MainMenu");return s.studioTime()>2.68&&s.studioLayer.alpha<.9}',timeout=6000)
            row['studioFadeOut']=True
            samples=page.evaluate('window.__studioSamples')
            assert samples and all(not r[3] for r in samples)
            assert any(t<d*.45-.05 and alpha==0 for t,d,alpha,_ in samples if math.isfinite(d) and d>0)
            assert any(d*.45+.025<t<d*.45+.155 and 0<alpha<1 for t,d,alpha,_ in samples if math.isfinite(d) and d>0),[(t,alpha) for t,d,alpha,_ in samples if math.isfinite(d) and alpha>0][:12]
            assert all(abs(alpha-max(0,min(1,(t-d*.45)/.18,1-(t-(d*.45+.18+1))/.28)))<.4 for t,d,alpha,_ in samples if math.isfinite(d) and d>0),[(t,alpha) for t,d,alpha,_ in samples if math.isfinite(d) and alpha>0][:12]
            row['revealFraction45']=True
            page.wait_for_function('window.__game.scene.getScene("MainMenu").introState==="title"',timeout=10000)
            page.wait_for_timeout(2500)
            assert page.evaluate("""()=>{const s=window.__game.scene.getScene('MainMenu');return s.introState==='title'&&s.introLayer.alpha===1&&s.introLayer.texture.key==='intro-first'&&s.introVideo.currentTime===0&&!s.studioAudio}""")
            row['persistentTitle']=True
            if profile=='balanced':page.screenshot(path=str(ROOT/'verification'/'intro-title.png'))
            page.keyboard.press('Enter')
            page.wait_for_function('window.__game.scene.getScene("MainMenu").introState==="playing" && (window.__game.scene.getScene("MainMenu").introVideo?.currentTime ?? 0)>0.1',timeout=10000)
            row['videoPlayback']=True
            page.keyboard.press('Escape')
            assert page.evaluate('window.__game.scene.getScene("MainMenu").introState')=='playing'
            row['firstSecondUnskippable']=True
            page.wait_for_function('window.__game.scene.getScene("MainMenu").introVideo?.currentTime>=1',timeout=6000)
            page.keyboard.press('Escape')
            page.wait_for_function('window.__game.scene.getScene("MainMenu").introState==="menu"',timeout=12000)
            page.wait_for_timeout(600)
            assert page.evaluate('''()=>{const s=window.__game.scene.getScene('MainMenu');return s.introLayer.texture.key==='intro-last' && s.menuShown && s.menuObjects.length===9 && !s.introVideo && !s.studioAudio}''')
            row['finalFrame']=True
            if profile=='balanced':page.screenshot(path=str(ROOT/'verification'/'intro-menu.png'))
            page.mouse.click(147,255)
            page.wait_for_function('window.__game.scene.isActive("EndlessWing")',timeout=10000)
            row['menuNavigation']=True
            page.evaluate('''()=>{const g=window.__game;g.scene.stop('EndlessWing');g.scene.start('MainMenu')}''')
            page.wait_for_function('window.__game.scene.isActive("MainMenu") && window.__game.scene.getScene("MainMenu").introState==="menu"',timeout=10000)
            row['returnWithoutReplay']=True
            assert not errors,errors
            row['pass']=True
        except Exception as e:
            row['error']=str(e);row['errors']=errors
        print(row,flush=True)
        context.close()
    browser.close()
(ROOT/'verification'/('intro-browser-simulated-blocked.json' if simulated else 'intro-browser-blocked.json' if blocked else 'intro-browser.json')).write_text(json.dumps(rows,indent=2))
raise SystemExit(0 if all(r['pass'] for r in rows) else 1)
