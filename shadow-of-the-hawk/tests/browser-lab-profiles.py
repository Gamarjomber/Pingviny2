import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("build", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
setup = """(() => {
    localStorage.setItem('gra.meta.v1', JSON.stringify({introSeen:1}));
    if(!localStorage.getItem('efb.world-grade.v1'))localStorage.setItem('efb.world-grade.v1', JSON.stringify({exposure:.17,vignette:.12}));
    const links=new WeakMap(), connect=AudioNode.prototype.connect, start=AudioBufferSourceNode.prototype.start;
    window.audioStarts=[];
    AudioNode.prototype.connect=function(node,...args){links.set(this,node);return connect.call(this,node,...args);};
    AudioBufferSourceNode.prototype.start=function(...args){
        const gain=links.get(this), next=gain&&links.get(gain), channel=next?.pan?links.get(next):next;
        audioStarts.push({rate:this.playbackRate.value,pan:next?.pan?.value,gain:gain?.gain?.value,bus:channel?.gain?.value});
        return start.apply(this,args);
    };
})()"""

def enter_game(page):
    page.wait_for_function("__game.scene.isActive('MainMenu')&&__game.scene.getScene('MainMenu').introState==='title'", timeout=50000)
    page.keyboard.press("Space")
    page.locator("[data-ui=endless]").click()
    page.wait_for_function("__game.scene.isActive('EndlessWing')")
    page.wait_for_timeout(650)
    start=page.locator("[data-wing-start]")
    if start.count(): start.click()
    else: page.mouse.click(1648,975)
    page.wait_for_function("__game.scene.isActive('Endless')&&__game.scene.getScene('Endless').sim?.time>0", timeout=35000)

def button(root, name):
    return root.get_by_role("button", name=name, exact=True)

def store(page, key):
    return page.evaluate("key=>JSON.parse(localStorage.getItem(key))", key)

def export(page, root, filename):
    with page.expect_download() as downloaded:
        button(root,"Export").click()
    file=args.output/filename
    downloaded.value.save_as(file)
    return json.loads(file.read_text())

def import_json(root, value):
    root.locator("input[type=file]").set_input_files({
        "name":"profile.json","mimeType":"application/json","buffer":json.dumps(value).encode()
    })

def change(root, selector, value):
    root.locator(selector).evaluate("(e,value)=>{e.value=String(value);e.dispatchEvent(new Event('input',{bubbles:true}));}",value)

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chrome",headless=True,args=["--autoplay-policy=user-gesture-required"])
    page=browser.new_page(viewport={"width":1920,"height":1080})
    errors=[]
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(setup)
    url=args.build.resolve().as_uri()+"?lang=ru"
    page.goto(url,wait_until="domcontentloaded",timeout=90000)
    enter_game(page)
    filter_key="efb.world-grade.v1"
    assert page.locator("#game canvas").evaluate("e=>e.style.filter").startswith("brightness(")
    assert page.locator("#efb-hud").evaluate("e=>getComputedStyle(e).filter")=="none"
    page.keyboard.press("Backquote")
    page.locator("[data-devtab-btn=filter]").click()
    filt=page.locator(".filter-dev")
    assert float(filt.locator("[name=exposure]").input_value())==.17
    assert filt.locator("[name=vignette]").count()==0
    button(filt,"CHIAROSCURO").click()
    assert "url(" in page.locator("#game canvas").evaluate("e=>e.style.filter")
    button(filt,"A/B RAW").click()
    assert page.locator("#game canvas").evaluate("e=>e.style.filter")=="none"
    button(filt,"A/B RAW").click()
    page.screenshot(path=args.output/"filter.png")
    grade=export(page,filt,"world-grade.json")
    assert "vignette" not in grade["settings"]
    button(filt,"Reset").click()
    assert page.locator("#game canvas").evaluate("e=>e.style.filter")=="none"
    import_json(filt,grade)
    filt.get_by_text("Imported for preview",exact=False).wait_for()
    button(filt,"Apply").click()
    page.keyboard.press("Escape")
    assert "url(" in page.locator("#game canvas").evaluate("e=>e.style.filter")
    assert "settings" not in store(page,filter_key)
    page.keyboard.press("Backquote")
    button(filt,"Save").click()
    assert store(page,filter_key)==grade

    page.locator("[data-devtab-btn=sound]").click()
    sound=page.locator(".sound-dev")
    sound.locator("[name=bank]").select_option("dash")
    sound.locator("[name=category]").select_option("foley")
    sound.locator("[name=sourceVariation]").uncheck()
    for key,value in {"master":.55,"busGain":.42,"gain":.8,"pitch":1.55,"variation":0,"pan":.35,"rolloff":.5}.items():
        change(sound, f"[name={key}]",value)
    button(sound,"Preview / Play batch").click()
    sound.get_by_text("Started 1/1",exact=False).wait_for()
    page.screenshot(path=args.output/"sound.png")
    assert store(page,"efb.combat-audio.v1") is None
    audio=export(page,sound,"combat-audio.json")
    import_json(sound,grade)
    sound.get_by_text("Import refused",exact=False).wait_for()
    button(sound,"Reset").click()
    assert float(sound.locator("[name=pitch]").input_value())==1
    import_json(sound,audio)
    sound.get_by_text("Imported for preview",exact=False).wait_for()
    button(sound,"Apply").click()
    page.keyboard.press("Escape")
    page.wait_for_function("__game.scene.isActive('Endless')")
    page.evaluate("""() => {const scene=__game.scene.getScene('Endless'), cam=scene.cameras.main.worldView;
        scene.sim.bus.emit('dash',{x:cam.centerX,y:cam.centerY,audioGroup:'profile-test'});
    }""")
    page.wait_for_function("audioStarts.some(x=>Math.abs(x.rate-1.55)<.001 && Math.abs(x.pan-.35)<.001 && x.bus!==undefined)")
    page.keyboard.press("Backquote")
    button(sound,"Save").click()
    assert store(page,"efb.combat-audio.v1")==audio
    page.keyboard.press("Escape")

    page.evaluate("() => {window.originalView=__game.scene.getScene('Endless').view;}")
    page.keyboard.press("F2")
    page.wait_for_function("__game.scene.isActive('DebugNav')")
    page.mouse.click(480,200)
    page.locator("[data-cal=gallery]").click(timeout=15000)
    animation=page.locator("#animation-lab")
    animation.locator("[data-al=compare]").select_option("basic_move")
    animation.locator("[data-al=target]").select_option("heroes:pl_basic_move_warrior")
    animation.locator("[data-al=fps]").fill("6")
    animation.locator("[data-al=size]").fill("1.2")
    animation.locator("[data-al=pivot]").check()
    animation.locator("[data-al=pivotx]").fill("62")
    animation.locator("[data-al=target]").select_option("effects:cleave")
    animation.locator("[data-al=fps]").fill("26")
    animation.locator("[data-al=anchorx]").fill("12")
    animation.locator("[data-al=contactfx]").select_option("cleave")
    button(animation,"Go to contact").click()
    animation.locator(".al-meta .contact").first.wait_for()
    page.screenshot(path=args.output/"animation.png")
    profiles=export(page,animation,"animation-presentation.json")
    assert profiles["settings"]["clips"]["pl_basic_move_warrior"]["pivot"][0]==.62
    assert profiles["settings"]["effects"]["cleave"]["attachment"][0]==12
    assert store(page,"efb.animation-presentation.v1") is None
    button(animation,"Reset").click()
    assert int(animation.locator("[data-al=fps]").input_value())==0
    import_json(animation,profiles)
    animation.get_by_text("Imported for preview",exact=False).wait_for()
    probe="""() => {
        const sc=__game.scene.getScene('AnimationLab');
        const view=new originalView.constructor(sc,{},null);
        const key='pl_basic_move_warrior',contact=3;
        const frames=[];
        for(const [index,frame] of [contact-1,contact].entries()){
            view.placeSprite(-913-index,'warrior',0,0,0,{attack:{art:'pl_basic_move_',frame,aim:0},alpha:1});
            frames.push(view.sprites.get(-913-index).texture.key.split('_').at(-1));
        }
        const sprite=view.sprites.get(-914);
        const pool=new originalView.transferArt.constructor(sc), {centerX,centerY}=sc.cameras.main.worldView;
        pool.stamp('cleave',centerX,centerY,0,50,50,1,0);
        const fx=pool.images[0];
        return {pivot:sprite.originX,scale:sprite.scaleX,anchor:fx.x-centerX,frames};
    }"""
    baseline=page.evaluate(probe)
    button(animation,"Apply").click()
    render=page.evaluate(probe)
    assert render["pivot"]==.62 and abs(render["scale"]/baseline["scale"]-1.2)<.0001,render
    assert render["anchor"]==12 and render["frames"]==["0","3"],render
    button(animation,"Save").click()
    assert store(page,"efb.animation-presentation.v1")==profiles
    assert not errors,errors

    page.reload(wait_until="domcontentloaded",timeout=90000)
    enter_game(page)
    assert "url(" in page.locator("#game canvas").evaluate("e=>e.style.filter")
    page.keyboard.press("Backquote")
    page.locator("[data-devtab-btn=sound]").click()
    sound.locator("[name=bank]").select_option("dash")
    assert float(sound.locator("[name=pitch]").input_value())==1.55
    page.keyboard.press("Escape")
    page.keyboard.press("F2")
    page.wait_for_function("__game.scene.isActive('DebugNav')")
    page.mouse.click(480,200)
    page.locator("[data-cal=gallery]").click(timeout=15000)
    animation.locator("[data-al=target]").select_option("effects:cleave")
    assert float(animation.locator("[data-al=anchorx]").input_value())==12
    assert not errors,errors
    (args.output/"lab-tests.json").write_text(json.dumps({"result":"PASS","resolution":[1920,1080],
        "profiles":["world-grade","combat-audio","animation-presentation"],"render":render,
        "verified":["legacy import","A/B","HUD isolation","preview","apply","save","export","import","invalid kind","reset","reload"]},indent=2))
    print("PASS Filter, Sound and Animation profile lifecycle and runtime")
