// Automatic studio ident, then persistent title, then user-triggered main intro.
var INTRO_MEDIA = Object.freeze({first:'__SHADOW_INTRO_FIRST__',last:'__SHADOW_INTRO_LAST__',video:'__SHADOW_INTRO_VIDEO__',studioImage:'__SHADOW_INTRO_STUDIO_IMAGE__',studioAudio:'__SHADOW_INTRO_STUDIO_AUDIO__'});
// Reveal at exactly 45% of the actual audio duration. Hold the fully revealed image for one second.
var STUDIO_TIMING = Object.freeze({revealFraction:.45,fadeIn:.18,hold:1,fadeOut:.28,duration:3.221043,titleFadeMs:250});
var introPlayedThisSession = false;
var MainMenuScene = class extends PhaserEngine.Scene {
    menuShown = false;
    introVideo = null;
    studioAudio = null;
    introLayer = null;
    studioLayer = null;
    introState = 'title';
    introSerial = 0;
    titleShownAt = 0;
    studioSilentStart = null;
    studioLastTime = 0;
    studioProgressAt = 0;
    menuObjects = [];
    constructor() { super('MainMenu'); }
    preload() {
        if(!this.textures.exists('intro-first'))this.load.image('intro-first',INTRO_MEDIA.first);
        if(!this.textures.exists('intro-last'))this.load.image('intro-last',INTRO_MEDIA.last);
        if(!this.textures.exists('studio-splash'))this.load.image('studio-splash',INTRO_MEDIA.studioImage);
    }
    create() {
        fadeInScene(this);
        this.menuShown=false;
        this.menuObjects=[];
        campaignState.run=null;
        this.add.rectangle(0,0,UI_WIDTH,UI_HEIGHT,0x000000).setOrigin(0,0).setDepth(-4);
        const key='menu-intro-canvas';
        this.introCanvas=this.textures.exists(key)?this.textures.get(key):this.textures.createCanvas(key,UI_WIDTH,UI_HEIGHT);
        this.introLayer=this.add.image(0,0,'intro-first').setOrigin(0,0).setDepth(-2).setDisplaySize(UI_WIDTH,UI_HEIGHT).setAlpha(0);
        this.studioLayer=this.add.image(0,0,'studio-splash').setOrigin(0,0).setDepth(-2).setDisplaySize(UI_WIDTH,UI_HEIGHT).setAlpha(0);
        this.introState='title';
        this.events.once('shutdown',()=>{this.introSerial++;this.releaseStudio();this.releaseIntro();this.unbindIntro();});
        if(introPlayedThisSession){this.finishIntro(false);return;}
        this.prepareStudio();
        this.prepareIntro();
        this.input.on('pointerdown',this.handleIntroInput,this);
        this.input.keyboard?.on('keydown',this.handleIntroInput,this);
        this.startStudio();
    }
    unbindIntro() {
        this.input.off('pointerdown',this.handleIntroInput,this);
        this.input.keyboard?.off('keydown',this.handleIntroInput,this);
    }
    releaseStudio() {
        this.studioSilentStart=null;
        const a=this.studioAudio;this.studioAudio=null;
        if(a){a.onended=null;a.onerror=null;a.onloadedmetadata=null;a.pause();a.removeAttribute('src');a.load();}
        if(this.studioLayer)this.studioLayer.setAlpha(0);
    }
    releaseIntro() {
        const v=this.introVideo;this.introVideo=null;
        if(v){v.onended=null;v.onerror=null;v.onloadeddata=null;v.pause();v.removeAttribute('src');v.load();}
    }
    handleIntroInput(event) {
        if(event?.repeat)return;
        if(this.introState==='studio')return;
        if(this.introState==='title')this.startIntro();
        else if(this.introState==='playing'&&(this.introVideo?.currentTime??0)>=1)this.finishIntro();
    }
    prepareStudio() {
        if(this.studioAudio)return;
        const a=document.createElement('audio');this.studioAudio=a;a.preload='auto';a.src=INTRO_MEDIA.studioAudio;a.load();
    }
    prepareIntro() {
        if(this.introVideo)return;
        const v=document.createElement('video');this.introVideo=v;v.muted=true;v.playsInline=true;v.preload='auto';
        v.src=INTRO_MEDIA.video;v.load();
    }
    // Autoplay may be forbidden by the host browser. Never block the visual ident on a gesture.
    startSilentStudio() {
        if(this.introState!=='studio'||this.studioSilentStart!==null)return;
        const a=this.studioAudio;
        const elapsed=clamp(a?.currentTime||0,0,STUDIO_TIMING.duration);
        this.introSerial++;
        if(a){a.onended=null;a.onerror=null;a.onloadedmetadata=null;a.pause();}
        this.studioSilentStart=performance.now()-elapsed*1000;
    }
    startStudio() {
        if(this.introState!=='title')return;
        this.introState='studio';
        this.prepareStudio();
        this.studioSilentStart=null;this.studioLastTime=0;this.studioProgressAt=performance.now();
        this.studioLayer.setAlpha(0);this.introLayer.setAlpha(0);
        const a=this.studioAudio,serial=++this.introSerial;
        const valid=()=>serial===this.introSerial&&this.studioAudio===a&&this.sys.isActive()&&this.introState==='studio';
        a.onended=()=>{if(valid())this.showTitle();};
        a.onerror=()=>{if(valid())this.startSilentStudio();};
        if(a.error){this.startSilentStudio();return;}
        a.muted=false;a.currentTime=0;
        a.play().catch(()=>{if(valid())this.startSilentStudio();});
    }
    studioTime() {
        return this.studioSilentStart===null?(this.studioAudio?.currentTime??0):Math.max(0,(performance.now()-this.studioSilentStart)/1000);
    }
    showTitle() {
        if(this.introState!=='studio')return;
        this.introSerial++;this.releaseStudio();
        this.introState='titleFade';
        this.introLayer.setTexture('intro-first').setDisplaySize(UI_WIDTH,UI_HEIGHT).setAlpha(0);
        const serial=this.introSerial;
        this.tweens.add({targets:this.introLayer,alpha:1,duration:STUDIO_TIMING.titleFadeMs,onComplete:()=>{
            if(serial!==this.introSerial||!this.sys.isActive()||this.introState!=='titleFade')return;
            this.introState='title';this.titleShownAt=this.time.now;
        }});
    }
    startIntro() {
        if(this.introState!=='title')return;
        this.introState='playing';
        this.prepareIntro();
        const v=this.introVideo,serial=++this.introSerial;
        const valid=()=>serial===this.introSerial&&this.introVideo===v&&this.sys.isActive()&&this.introState==='playing';
        v.onloadeddata=()=>{if(valid())this.paintIntro(v);};
        v.onended=()=>{if(valid())this.finishIntro();};
        v.onerror=()=>{if(valid())this.finishIntro();};
        if(v.error){this.finishIntro();return;}
        this.introLayer.setAlpha(1);
        this.paintIntro(v);
        v.play().catch(()=>{if(valid())this.finishIntro();});
        // A short fail-open timeout covers unsupported or stalled decoding.
        this.time.delayedCall(3500,()=>{if(valid())this.finishIntro();});
    }
    paintStudio(now,duration) {
        if(this.introState!=='studio')return;
        const t=STUDIO_TIMING;
        const revealAt=duration*t.revealFraction,fadeOutAt=revealAt+t.fadeIn+t.hold;
        const alpha=now<fadeOutAt?clamp((now-revealAt)/t.fadeIn,0,1):clamp(1-(now-fadeOutAt)/t.fadeOut,0,1);
        this.studioLayer.setAlpha(alpha);
    }
    paintIntro(v) {
        if(!v.videoWidth||!v.videoHeight||v.readyState<2||v.seeking)return;
        if(this.introLayer.texture.key!=='menu-intro-canvas')this.introLayer.setTexture('menu-intro-canvas').setDisplaySize(UI_WIDTH,UI_HEIGHT);
        const c=this.introCanvas.context;c.drawImage(v,0,0,UI_WIDTH,UI_HEIGHT);this.introCanvas.refresh();
    }
    update() {
        if(this.introState==='studio'){
            const a=this.studioAudio,t=STUDIO_TIMING;
            // Also fail open if a media implementation never resolves play() or stalls.
            if(this.studioSilentStart===null){
                const current=a?.currentTime??0;
                if(current>this.studioLastTime+1e-4){this.studioLastTime=current;this.studioProgressAt=performance.now();}
                else if(performance.now()-this.studioProgressAt>1200)this.startSilentStudio();
            }
            const duration=this.studioSilentStart===null&&Number.isFinite(a?.duration)&&a.duration>0?a.duration:t.duration;
            const now=this.studioTime();
            this.paintStudio(now,duration);
            if(now>=duration)this.showTitle();
        }
        if(this.introState==='playing'&&this.introVideo)this.paintIntro(this.introVideo);
    }
    finishIntro(count=true) {
        if(this.introState==='menu')return;
        this.introState='menu';this.introSerial++;this.unbindIntro();this.releaseStudio();this.releaseIntro();
        this.introLayer.setTexture('intro-last').setDisplaySize(UI_WIDTH,UI_HEIGHT).setAlpha(1);
        introPlayedThisSession=true;
        if(count){campaignState.meta.introSeen+=1;campaignState.saveMeta();}
        this.showMenu();
    }
    showMenu() {
        if(this.menuShown)return;this.menuShown=true;
        const track=o=>{this.menuObjects.push(o);return o;};
        // A restrained side scrim keeps the final composition visible and buttons legible.
        const panel=track(this.add.rectangle(0,0,610,UI_HEIGHT,0x08060b,.78).setOrigin(0,0));
        const title=track(addLabel(this,54,110,'SHADOW OF\nTHE HAWK',58,UI_COLORS.accentCss));
        const buttons=[{label:tr('menu.new'),ev:'newGame',enabled:true},{label:tr('menu.continue'),ev:'continue',enabled:campaignState.storage.hasSave()},{label:tr('menu.endless'),ev:'endless',enabled:true},{label:tr('471'),ev:'encyclopedia',enabled:true},{label:tr('143'),ev:'settings',enabled:true},{label:tr('144'),ev:'credits',enabled:true},{label:'Animation Lab',ev:'animationLab',enabled:true},{label:tr('menu.exit'),ev:'exit',enabled:true}];
        buttons.forEach((b,i)=>{const c=track(addHeroCard(this,54,270+i*87,480,72,b.label,()=>this.activate(b.ev),{enabled:b.enabled}).c);c.setAlpha(0);this.tweens.add({targets:c,alpha:1,duration:100});});
        this.tweens.add({targets:[panel,title],alpha:{from:0,to:1},duration:100});
    }
    activate(e) {
        if(e==='animationLab'){transitionTo(this,'AnimationLab');return;}
        if(e==='encyclopedia'){openHeroDossier(this,'encyclopedia');return;}
        if(e==='exit')showToast(this,tr('500'));
        else {if(e==='continue'){const run=campaignState.storage.loadRun();if(!run)return;campaignState.run=run;}transitionForAction(this,'MainMenu',e);}
    }
};

var introSlides = [{ label: tr("501"), caption: tr("502"), color: 2767450 }, { label: tr("503"), caption: tr("504"), color: 4864611 }, { label: tr("505"), caption: tr("506"), color: 3824186 }];
var NewGameScene = class extends PhaserEngine.Scene {
    i = 0;
    timer;
    done = false;
    constructor() {
        super(`NewGame`);
    }
    create() {
        fadeInScene(this);
        this.i = 0;
        this.done = false;
        this.add.rectangle(0, 0, UI_WIDTH, UI_HEIGHT, UI_COLORS.bg).setOrigin(0, 0);
        addLabel(this, UI_WIDTH - 32, 32, tr("507"), 22, UI_COLORS.dim, 1, 0);
        this.show();
        this.input.on(`pointerdown`, () => this.advance());
        this.input.keyboard.on(`keydown-SPACE`, () => this.advance());
        this.input.keyboard.on(`keydown-ESC`, () => this.finish());
    }
    show() {
        let e = introSlides[this.i], t = addButton(this, 260, 140, UI_WIDTH - 520, 620, e.label, e.color), n = addLabel(this, UI_WIDTH / 2, 840, e.caption, 40, UI_COLORS.text, .5, .5);
        t.setAlpha(0);
        n.setAlpha(0);
        this.tweens.add({ targets: [t, n], alpha: 1, duration: 350 });
        this.timer?.remove();
        this.timer = this.time.delayedCall(CAMPAIGN_CONFIG.cgSecondsPerPanel * 1e3, () => this.advance());
        this.children.list.filter(e => e !== t && e !== n && e.depth === 1).forEach(e => e.destroy());
        t.setDepth(1);
        n.setDepth(1);
    }
    advance() {
        if (!this.done) {
            if (this.i += 1, this.i >= introSlides.length)
                return this.finish();
            this.show();
        }
    }
    finish() {
        this.done || (this.done = true, campaignState.tutorialDone = false, transitionForAction(this, `NewGame`, `cgDone`, { mode: `tutorial` }));
    }
};
var starRating = e => `★`.repeat(e) + `☆`.repeat(3 - e);
var Prep2Scene = class extends PhaserEngine.Scene {
    layer = [];
    constructor() {
        super(`Prep2`);
    }
    create() {
        fadeInScene(this);
        let e = campaignState.ensureRun();
        e.phase = `prep2`;
        this.render();
    }
    render() {
        this.layer.forEach(e => e.destroy());
        this.layer = [];
        let e = campaignState.ensureRun(), t = e => (this.layer.push(e), e);
        t(this.add.rectangle(0, 0, UI_WIDTH, UI_HEIGHT, UI_COLORS.bg).setOrigin(0, 0));
        t(addLabel(this, 32, 18, tr("508", e.locationIndex + 1, e.route.length), 40, UI_COLORS.accentCss));
        t(addLabel(this, UI_WIDTH - 32, 26, tr("509", e.gold, e.roster.length, e.buffs.length), 28, UI_COLORS.text, 1, 0));
        e.route.forEach((n, r) => {
            let i = routeDefinitions.find(e => e.id === n), a = 40 + r * 465, o = r === e.locationIndex;
            t(addPanel(this, a, 80, 445, 250, o ? UI_COLORS.panel2 : UI_COLORS.panel, o ? UI_COLORS.accent : UI_COLORS.line));
            t(addButton(this, a + 12, 92, 150, 120, i.name.slice(0, 12), i.color));
            t(addLabel(this, a + 176, 94, `${r + 1}. ${i.name}`.slice(0, 20), 24, r < e.locationIndex ? UI_COLORS.dim : UI_COLORS.text));
            t(addLabel(this, a + 176, 138, tr("510", i.enemies.join(`, `)).slice(0, 26), 20, UI_COLORS.dim));
            t(addLabel(this, a + 176, 170, tr("511", i.boss).slice(0, 26), 20, UI_COLORS.dim));
            t(addButton(this, a + 12, 222, 110, 100, tr("512"), 2759194));
            t(addLabel(this, a + 140, 280, r < e.locationIndex ? tr("513") : o ? tr("514") : ``, 24, o ? UI_COLORS.accentCss : UI_COLORS.good));
        });
        let n = zoneCapacity(e), r = zoneUsed(e);
        t(addLabel(this, 40, 350, tr("515", r, n), 32, UI_COLORS.text));
        for (let e = 0; e < n; e++)
            t(this.add.rectangle(900 + e * 56, 368, 44, 44, e < r ? UI_COLORS.accent : 1380380).setStrokeStyle(2, UI_COLORS.line));
        let i = e.zones[e.locationIndex] ?? [];
        t(addLabel(this, 40, 396, i.length ? tr("516", i.map(e => zoneDefinitions.find(t => t.id === e)?.name).join(` · `)) : tr("517"), 24, UI_COLORS.dim));
        zoneDefinitions.forEach((n, r) => {
            let a = 40 + r % 4 * 465, o = 440 + Math.floor(r / 4) * 235, s = i.includes(n.id);
            t(addPanel(this, a, o, 445, 218, s ? UI_COLORS.panel2 : UI_COLORS.panel, s ? UI_COLORS.accent : UI_COLORS.line)).setInteractive({ useHandCursor: true }).on(`pointerdown`, () => {
                toggleZone(e, n.id) || showToast(this, tr("518"), UI_COLORS.bad);
                this.render();
            });
            t(addButton(this, a + 12, o + 12, 96, 96, tr("519"), n.color));
            t(addLabel(this, a + 120, o + 14, n.name, 28, UI_COLORS.text));
            t(addLabel(this, a + 120, o + 52, tr("520", starRating(n.risk), n.cost), 20, UI_COLORS.dim));
            t(addLabel(this, a + 120, o + 80, tr("521", n.reward), 20, UI_COLORS.good));
            t(addLabel(this, a + 12, o + 124, wrapText(n.desc, 40), 20, UI_COLORS.text).setLineSpacing(4));
            t(addLabel(this, a + 433, o + 200, n.status, 16, UI_COLORS.dim, 1, 1));
        });
        let a = lootCount(e, CAMPAIGN_CONFIG.healItem);
        t(addHeroCard(this, 40, UI_HEIGHT - 110, 380, 80, tr("137"), () => transitionForAction(this, `Prep2`, `toSquad`)).c);
        let o = canUseHealingItem(e);
        t(addHeroCard(this, 450, UI_HEIGHT - 110, 560, 80, tr("522", a), () => {
            useHealingItem(e);
            showToast(this, tr("523"), UI_COLORS.good);
            this.render();
        }, { enabled: o.ok, size: 26 }).c);
        o.ok || t(addLabel(this, 1030, UI_HEIGHT - 82, o.reason, 22, UI_COLORS.dim));
        t(addHeroCard(this, UI_WIDTH - 480, UI_HEIGHT - 110, 440, 80, tr("524"), () => transitionForAction(this, `Prep2`, `startLocation`, { mode: `location` })).c);
    }
};
function wrapText(e, t) {
    if (GAME_LANGUAGE === "ja") return Array.from(e).reduce((lines, char, index) => {
        if (index % t === 0) lines.push("");
        lines[lines.length - 1] += char; return lines;
    }, []).join("\n");
    let n = [], r = ``;
    for (let i of e.split(` `))
        (r + ` ` + i).trim().length > t ? (n.push(r), r = i) : r = (r + ` ` + i).trim();
    return n.push(r), n.join(`
`);
}
var cityZones = [{
        id: `square`, name: tr("525"), role: tr("526"), x: 760, y: 440, w: 400, h: 200, color: 3816010, status: tr("26")
    }, {
        id: `tavern`, name: tr("527"), role: tr("528"), x: 180, y: 260, w: 300, h: 220, color: 9067068, status: tr("16")
    }, {
        id: `church`, name: tr("529"), role: tr("530"), x: 560, y: 120, w: 260, h: 220, color: 14274720, status: tr("26")
    }, {
        id: `tower`, name: tr("531"), role: tr("532"), x: 1180, y: 140, w: 220, h: 260, color: 6974074, status: tr("26")
    }, {
        id: `market`, name: tr("533"), role: tr("534"), x: 360, y: 700, w: 340, h: 200, color: 6982218, status: tr("26")
    }];
var cityExit = {
    x: 1780, y: 540, w: 100, h: 260
};
var shopItems = { bandage: {
        id: `bandage`, name: tr("535"), sellPrice: 4, buyPrice: 10, desc: tr("536")
    }, charm: {
        id: `charm`, name: tr("537"), sellPrice: 12, buyPrice: 30, desc: tr("538")
    }, soulshard: {
        id: `soulshard`, name: tr("539"), sellPrice: 6, buyPrice: 15, desc: tr("540")
    } };
var CITY_MOVE_SPEED = 520;
var PrepCityScene = class extends PhaserEngine.Scene {
    me;
    target = null;
    keys;
    prompt;
    goldText;
    nearPlace = null;
    busy = false;
    constructor() {
        super(`PrepCity`);
    }
    create() {
        fadeInScene(this);
        this.busy = false;
        this.target = null;
        let e = campaignState.ensureRun();
        this.add.rectangle(0, 0, UI_WIDTH, UI_HEIGHT, 1911327).setOrigin(0, 0);
        addButton(this, 0, 0, UI_WIDTH, UI_HEIGHT, ``, 1911327).setAlpha(.4);
        for (let e of cityZones)
            addButton(this, e.x, e.y, e.w, e.h, `${e.name}\n${e.role}`, e.color);
        addButton(this, cityExit.x, cityExit.y - cityExit.h / 2, cityExit.w, cityExit.h, tr("541"), 6965802);
        let t = leaderChoiceDefinitions.find(t => t.id === e.leaderId);
        this.me = drawHeroSprite(this, 900, 700, t?.sprite ?? `knight`, 0, 1.2).setDepth(10);
        this.add.rectangle(0, 0, UI_WIDTH, 90, UI_COLORS.panel, .9).setOrigin(0, 0).setDepth(20);
        addLabel(this, 32, 22, tr("138"), 44, UI_COLORS.accentCss).setDepth(21);
        this.goldText = addLabel(this, UI_WIDTH - 420, 34, ``, 28, UI_COLORS.text, 1, 0).setDepth(21);
        addHeroCard(this, UI_WIDTH - 380, 14, 340, 62, tr("542"), () => this.toSquad(), { size: 24 }).c.setDepth(21);
        this.prompt = addLabel(this, UI_WIDTH / 2, UI_HEIGHT - 80, ``, 34, UI_COLORS.accentCss, .5, .5).setDepth(21);
        addLabel(this, 32, UI_HEIGHT - 40, tr("543"), 22, UI_COLORS.dim).setDepth(21);
        let n = this.input.keyboard;
        this.keys = n.addKeys(`W,A,S,D,UP,DOWN,LEFT,RIGHT`);
        n.on(`keydown-E`, () => this.interact());
        n.on(`keydown-TAB`, e => {
            e.preventDefault();
            this.toSquad();
        });
        n.addCapture(`TAB`);
        this.input.on(`pointerdown`, e => {
            !this.busy && e.y > 100 && (this.target = { x: e.x, y: e.y });
        });
    }
    toSquad() {
        this.busy || transitionForAction(this, `PrepCity`, `toSquad`);
    }
    update(e, t) {
        let n = campaignState.ensureRun();
        if (this.goldText.setText(tr("544", n.gold, n.roster.length)), this.busy)
            return;
        let r = t / 1e3, i = (this.keys.D.isDown || this.keys.RIGHT.isDown ? 1 : 0) - (this.keys.A.isDown || this.keys.LEFT.isDown ? 1 : 0), a = (this.keys.S.isDown || this.keys.DOWN.isDown ? 1 : 0) - (this.keys.W.isDown || this.keys.UP.isDown ? 1 : 0);
        if (i || a)
            this.target = null;
        else if (this.target) {
            let e = this.target.x - this.me.x, t = this.target.y - this.me.y, n = Math.hypot(e, t);
            n < 8 ? this.target = null : (i = e / n, a = t / n);
        }
        let o = Math.hypot(i, a) || 1;
        this.me.x = PhaserEngine.Math.Clamp(this.me.x + i / o * CITY_MOVE_SPEED * r, 40, UI_WIDTH - 40);
        this.me.y = PhaserEngine.Math.Clamp(this.me.y + a / o * CITY_MOVE_SPEED * r, 140, UI_HEIGHT - 100);
        i && this.me.setFlipX(i < 0);
        this.nearPlace = cityZones.find(e => e.id !== `square` && this.me.x > e.x - 60 && this.me.x < e.x + e.w + 60 && this.me.y > e.y - 60 && this.me.y < e.y + e.h + 60) ?? null;
        let s = cityZones.find(e => e.id === `square`), c = this.me.x > s.x && this.me.x < s.x + s.w && this.me.y > s.y && this.me.y < s.y + s.h;
        this.prompt.setText(this.nearPlace ? `E — ${this.nearPlace.name}` : c ? tr("545") : ``);
        this.me.x > cityExit.x - 20 && Math.abs(this.me.y - cityExit.y) < cityExit.h / 2 && this.gate();
    }
    gate() {
        if (this.busy)
            return;
        this.busy = true;
        let e = campaignState.ensureRun();
        showDialog(this, tr("546"), [tr("547", e.roster.length), tr("548", e.gold)], [{ label: tr("549"), onClick: () => transitionForAction(this, `PrepCity`, `depart`) }, { label: tr("550"), onClick: () => {
                    this.busy = false;
                    this.me.x = cityExit.x - 120;
                } }]);
    }
    interact() {
        if (this.busy || !this.nearPlace)
            return;
        this.busy = true;
        let e = campaignState.ensureRun(), t = () => {
            this.busy = false;
        };
        switch (this.nearPlace.id) {
            case `tavern`:
                renderList(this, tr("551"), () => Object.keys(recruitCosts).map(t => {
                    let n = canRecruit(e, t);
                    return { label: tr("552", HERO_CLASSES[t]?.name ?? t, recruitCosts[t], n.ok ? `` : `  (${n.reason})`, e.hired.includes(t) ? tr("553") : ``), enabled: n.ok, onClick: () => {
                            recruitHero(e, t);
                        } };
                }), () => tr("554", e.gold, e.roster.length), t);
                break;
            case `church`:
                renderList(this, tr("529"), () => [{ label: tr("555"), enabled: hasInjuredHeroes(e) && e.gold >= 10, onClick: () => {
                            let t = buyHealing(e);
                            t.ok || showToast(this, t.reason);
                        } }, { label: tr("556"), enabled: false, onClick: () => void 0 }], () => tr("548", e.gold), t);
                break;
            case `tower`:
                renderList(this, tr("531"), () => [{ label: tr("557"), enabled: e.bonusSlots < 1 && e.gold >= 15, onClick: () => {
                            let t = buyScouting(e);
                            t.ok || showToast(this, t.reason);
                        } }], () => tr("558", e.gold, e.bonusSlots), t);
                break;
            case `market`:
                renderList(this, tr("533"), () => [...Object.keys(shopItems).map(t => ({ label: tr("559", shopItems[t].name, shopItems[t].buyPrice), enabled: e.gold >= shopItems[t].buyPrice, onClick: () => {
                            buyItem(e, t, shopItems[t].buyPrice);
                        } })), ...Object.keys(shopItems).filter(t => lootCount(e, t) > 0).map(t => ({ label: tr("560", shopItems[t].name, lootCount(e, t), shopItems[t].sellPrice), onClick: () => {
                            sellItem(e, t, shopItems[t].sellPrice);
                        } }))], () => tr("548", e.gold), t);
                break;
            default: this.busy = false;
        }
    }
};
var PrepSquadScene = class extends PhaserEngine.Scene {
    sel = 0;
    layer = [];
    constructor() {
        super(`PrepSquad`);
    }
    create() {
        fadeInScene(this);
        this.sel = 0;
        this.render();
    }
    render() {
        this.layer.forEach(e => e.destroy());
        this.layer = [];
        let e = campaignState.ensureRun(), t = e => (this.layer.push(e), e);
        t(this.add.rectangle(0, 0, UI_WIDTH, UI_HEIGHT, UI_COLORS.bg).setOrigin(0, 0));
        let n = leaderChoiceDefinitions.find(t => t.id === e.leaderId);
        this.layer.push(...drawCityHeader(this, tr("137"), tr("561", e.gold, Math.min(e.locationIndex + 1, e.route.length), e.route.length)));
        t(addLabel(this, 40, 120, tr("562", e.roster.length, CAMPAIGN_CONFIG.rosterMax), 28, UI_COLORS.dim));
        t(addPanel(this, 30, 160, UI_WIDTH - 60, 230, UI_COLORS.panel));
        n && (t(drawHeroSprite(this, 100, 270, n.sprite, 0, 1.4)), t(addLabel(this, 100, 340, `${displayReactionName({name:e.leaderName}) || tr("563")}`, 20, UI_COLORS.accentCss, .5)));
        e.roster.forEach((e, n) => {
            let r = 100 + (n + 1) * 130, i = t(drawHeroSprite(this, r, 270, e.classId, n, 1.2));
            n === this.sel && t(this.add.rectangle(r, 272, 120, 200).setStrokeStyle(4, UI_COLORS.accent));
            i.setInteractive({ useHandCursor: true }).on(`pointerdown`, () => {
                this.sel = n;
                this.render();
            });
            t(this.add.rectangle(r - 40, 350, 80, 10, 1709090).setOrigin(0, .5));
            t(this.add.rectangle(r - 40, 350, 80 * e.hpFrac, 10, e.hpFrac < .4 ? 14700624 : 7327599).setOrigin(0, .5));
        });
        let r = e.roster[this.sel];
        if (t(addPanel(this, 30, 410, 760, 400, UI_COLORS.panel)), r) {
            let n = HERO_CLASSES[r.classId];
            t(addLabel(this, 54, 430, `${r.name ? displayReactionName(r) + " · " : ""}${n?.name ?? r.classId}`, 40, UI_COLORS.accentCss));
            t(addLabel(this, 54, 490, tr("564", Math.round(r.hpFrac * (n?.maxHp ?? 0)), n?.maxHp ?? 0, tr("role."+n?.role), tr("attack."+n?.attack.kind), n?.attack.damage), 26).setLineSpacing(10));
            t(addLabel(this, 54, 600, tr("565"), 26, UI_COLORS.dim));
            for (let e = 0; e < 3; e++)
                t(this.add.rectangle(54 + e * 100, 650, 84, 84, 1380380).setOrigin(0, 0).setStrokeStyle(2, UI_COLORS.line));
            t(addLabel(this, 54, 750, tr("566"), 20, UI_COLORS.dim));
            t(addHeroCard(this, 480, 440, 130, 56, `◀`, () => this.move(-1), { enabled: this.sel > 0 }).c);
            t(addHeroCard(this, 630, 440, 130, 56, `▶`, () => this.move(1), { enabled: this.sel < e.roster.length - 1 }).c);
            t(addHeroCard(this, 480, 700, 280, 56, tr("567"), () => this.dismiss(e), { size: 24, enabled: e.roster.length > 1 }).c);
        }
        t(addPanel(this, 810, 410, 520, 400, UI_COLORS.panel));
        t(addLabel(this, 834, 430, tr("568"), 34, UI_COLORS.accentCss));
        let i = Object.entries(e.loot);
        t(addLabel(this, 834, 490, i.length ? i.map(([e, t]) => `${shopItems[e]?.name ?? e} ×${t}`).join(`
`) : tr("569"), 28).setLineSpacing(10));
        t(addLabel(this, 834, 740, tr("570", lootCount(e, CAMPAIGN_CONFIG.healItem)), 22, UI_COLORS.dim));
        t(addPanel(this, 1350, 410, 540, 400, UI_COLORS.panel));
        t(addLabel(this, 1374, 430, tr("571"), 34, UI_COLORS.accentCss));
        e.hired.length || t(addLabel(this, 1374, 490, tr("572"), 24, UI_COLORS.dim).setLineSpacing(8));
        e.hired.forEach((n, r) => {
            let i = canRecruit(e, n);
            t(addHeroCard(this, 1374, 490 + r * 72, 492, 62, tr("573", HERO_CLASSES[n]?.name ?? n, recruitCosts[n]), () => {
                recruitHero(e, n);
                this.render();
            }, { enabled: i.ok, size: 24 }).c);
        });
        e.phase === `prep1` ? (t(addHeroCard(this, 30, UI_HEIGHT - 150, 360, 80, tr("574"), () => transitionForAction(this, `PrepSquad`, `toCity`)).c), t(addHeroCard(this, UI_WIDTH - 430, UI_HEIGHT - 150, 400, 80, tr("575"), () => this.confirmDepart(e)).c)) : t(addHeroCard(this, 30, UI_HEIGHT - 150, 360, 80, tr("576"), () => transitionForAction(this, `PrepSquad`, `back`)).c);
    }
    move(e) {
        let t = campaignState.ensureRun().roster, n = this.sel + e;
        n < 0 || n >= t.length || ([t[this.sel], t[n]] = [t[n], t[this.sel]], this.sel = n, this.render());
    }
    dismiss(e) {
        e.roster.splice(this.sel, 1);
        this.sel = Math.min(this.sel, e.roster.length - 1);
        showToast(this, tr("577"));
        this.render();
    }
    confirmDepart(e) {
        let t = [tr("547", e.roster.length), ...e.roster.map((e, t) => `${t + 1}. ${e.name ? displayReactionName(e) + " · " : ""}${HERO_CLASSES[e.classId]?.name ?? e.classId}`)];
        e.roster.length < CAMPAIGN_CONFIG.rosterMax && t.push(``, tr("578", CAMPAIGN_CONFIG.rosterMax - e.roster.length));
        showDialog(this, tr("579"), t, [{ label: tr("549"), onClick: () => transitionForAction(this, `PrepSquad`, `depart`) }, { label: tr("550"), onClick: () => void 0 }]);
    }
};
function drawCityHeader(e, t, n) {
    let r = new Set(e.children.list);
    return drawHeader(e, t, n), e.children.list.filter(e => !r.has(e));
}
var SettingsScene = class extends PhaserEngine.Scene {
    constructor() {
        super(`Settings`);
    }
    create() {
        fadeInScene(this);
        this.add.rectangle(0, 0, UI_WIDTH, UI_HEIGHT, UI_COLORS.bg).setOrigin(0, 0);
        drawHeader(this, tr("143"), tr("580"));
        let e = [tr("581"), tr("582"), tr("583")];
        e.forEach((e, t) => {
            addLabel(this, 400, 200 + t * 90, e, 32);
            const y=218+t*90;
            this.add.rectangle(900,y,500,10,UI_COLORS.line).setOrigin(0,.5);
            const knob=this.add.rectangle(t===1?900+500*getCombatEffectsVolume():t===2?900:1150,y,24,34,UI_COLORS.accent);
            if(t===1){
                const value=addLabel(this,1430,y-14,Math.round(getCombatEffectsVolume()*100)+'%',24);
                const change=pointer=>{const v=clamp((pointer.worldX-900)/500,0,1);setCombatEffectsVolume(v);knob.x=900+500*v;value.setText(Math.round(v*100)+'%');};
                const track=this.add.rectangle(1150,y,524,46,0,0).setInteractive({useHandCursor:true});
                track.on('pointerdown',change);track.on('pointermove',pointer=>{if(pointer.isDown)change(pointer);});
            }
        });
        addLabel(this, 400, 485, tr("menu.language"), 32);
        LANGUAGE_ORDER.forEach((language,index) => {
            const active = language === GAME_LANGUAGE;
            const button = addHeroCard(this, 400 + (index % 3) * 330, 540 + Math.floor(index/3)*72, 312, 60, (active ? "✓ " : "") + GAME_LANGUAGES[language], () => chooseGameLanguage(language), {size: 26});
            if(active) button.c.setAlpha(.72);
        });
        let t = addHeroCard(this, 400, 710, 620, 70, tr("585", campaignState.meta.hints ? tr("586") : tr("587")), () => {
            campaignState.meta.hints = !campaignState.meta.hints;
            campaignState.saveMeta();
            t.setLabel(tr("585", campaignState.meta.hints ? tr("586") : tr("587")));
        });
        const modeLabel=()=> (GAME_LANGUAGE==='ru'?'Управление: ':'Controls: ')+(tacticalSetting()?'Tactical Command':'Classic');
        const mode=addHeroCard(this, 1050, 710, 520, 70,modeLabel(),()=>{setTacticalSetting(!tacticalSetting());mode.setLabel(modeLabel());},{size:24});
        addLabel(this, 400, 805, tr("588"), 24, UI_COLORS.dim);
        addLabel(this, 1050, 792, GAME_LANGUAGE==='ru'?'Применяется в следующем забеге':'Applies to the next run',22,UI_COLORS.dim);
        addHeroCard(this, 400, 880, 320, 76, tr("589"), () => transitionForAction(this, `Settings`, `back`));
        drawFooter(this, tr("590"));
        this.input.keyboard.once(`keydown-ESC`, () => transitionForAction(this, `Settings`, `back`));
    }
};
var CreditsScene = class extends PhaserEngine.Scene {
    constructor() {
        super(`Credits`);
    }
    create() {
        fadeInScene(this);
        this.add.rectangle(0, 0, UI_WIDTH, UI_HEIGHT, UI_COLORS.bg).setOrigin(0, 0);
        drawHeader(this, tr("144"), tr("580"));
        let e = addLabel(this, UI_WIDTH / 2, UI_HEIGHT + 40, tr("591"), 40, UI_COLORS.text, .5, 0).setLineSpacing(18);
        this.tweens.add({
            targets: e, y: 140, duration: 9e3, ease: `Sine.easeOut`
        });
        addHeroCard(this, UI_WIDTH - 400, UI_HEIGHT - 130, 320, 76, tr("589"), () => transitionForAction(this, `Credits`, `back`));
        drawFooter(this, tr("590"));
        this.input.keyboard.once(`keydown-ESC`, () => transitionForAction(this, `Credits`, `back`));
    }
};
var EndingScene = class extends PhaserEngine.Scene {
    constructor() {
        super(`Ending`);
    }
    create() {
        fadeInScene(this);
        this.add.rectangle(0, 0, UI_WIDTH, UI_HEIGHT, UI_COLORS.bg).setOrigin(0, 0);
        campaignState.meta.endlessUnlocked = true;
        campaignState.meta.unlockedLeaders.includes(`thief`) || campaignState.meta.unlockedLeaders.push(`thief`);
        campaignState.saveMeta();
        campaignState.storage.clearRun();
        addLabel(this, UI_WIDTH / 2, 330, tr("592"), 80, UI_COLORS.accentCss, .5, .5);
        addLabel(this, UI_WIDTH / 2, 440, tr("593"), 30, UI_COLORS.dim, .5, .5);
        addLabel(this, UI_WIDTH / 2, 520, tr("594"), 28, UI_COLORS.good, .5, .5);
        addHeroCard(this, UI_WIDTH / 2 - 200, 640, 400, 80, tr("595"), () => transitionForAction(this, `Ending`, `endingDone`));
    }
};
