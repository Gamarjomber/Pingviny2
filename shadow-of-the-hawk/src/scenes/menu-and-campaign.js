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
        efbShowMenu(this);
    }
    activate(e) {
        if(e==='animationLab'){transitionTo(this,'AnimationLab');return;}
        if(e==='encyclopedia'){openHeroDossier(this);return;}
        if(e==='exit')showToast(this,tr('500'));
        else {if(e==='continue'){const run=campaignState.storage.loadRun();if(!run)return;campaignState.run=run;}transitionForAction(this,'MainMenu',e);}
    }
};

var introSlides = [{ label: tr("501"), caption: tr("502") }, { label: tr("503"), caption: tr("504") }, { label: tr("505"), caption: tr("506") }];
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
        this.add.image(UI_WIDTH/2,UI_HEIGHT/2,'efb-castle').setDisplaySize(UI_WIDTH,UI_HEIGHT);
        this.add.rectangle(0,0,UI_WIDTH,UI_HEIGHT,0x15120f,.30).setOrigin(0);
        addLabel(this, UI_WIDTH - 48, 36, tr("507"), 22, UI_COLORS.text, 1, 0);
        this.show();
        this.input.on(`pointerdown`, () => this.advance());
        this.input.keyboard.on(`keydown-SPACE`, () => this.advance());
        this.input.keyboard.on(`keydown-ESC`, () => this.finish());
    }
    show() {
        const slide=introSlides[this.i];
        const panel=addPanel(this,340,756,1240,212);
        const title=addLabel(this,UI_WIDTH/2,786,slide.label,38,UI_COLORS.accentCss,.5);
        const caption=addLabel(this,UI_WIDTH/2,846,slide.caption,26,UI_COLORS.text,.5).setWordWrapWidth(1090,true);
        const t=this.add.container(0,0,[panel,title,caption]);
        t.setAlpha(0);
        this.tweens.add({ targets: t, alpha: 1, duration: 350 });
        this.timer?.remove();
        this.timer = this.time.delayedCall(CAMPAIGN_CONFIG.cgSecondsPerPanel * 1e3, () => this.advance());
        this.children.list.filter(e => e !== t && e.depth === 1).forEach(e => e.destroy());
        t.setDepth(1);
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
        t(addCampaignSurface(this));
        t(addCampaignRail(this,0,88,UI_WIDTH,20));
        t(addLabel(this,48,20,tr("508",e.locationIndex+1,e.route.length),45,UI_COLORS.accentCss));
        t(addLabel(this,UI_WIDTH-48,34,tr("509",e.gold,e.roster.length,e.buffs.length),24,UI_COLORS.text,1));
        const activeRoute=routeDefinitions.find(route=>route.id===e.route[e.locationIndex]);
        const routeWidth=Math.floor((1824-12*(e.route.length-1))/e.route.length);
        e.route.forEach((id,index)=>{
            const route=routeDefinitions.find(route=>route.id===id);
            const x=48+index*(routeWidth+12),current=index===e.locationIndex,done=index<e.locationIndex;
            t(addPanel(this,x,132,routeWidth,106,current?UI_COLORS.panel2:UI_COLORS.panel,current?UI_COLORS.accent:UI_COLORS.line));
            t(addLabel(this,x+20,153,`${index+1}. ${route.name}`,24,current?UI_COLORS.accentCss:UI_COLORS.text)
                .setWordWrapWidth(routeWidth-40,true));
            if(current||done)t(addLabel(this,x+20,204,tr(current?"514":"513"),17,current?UI_COLORS.accentCss:UI_COLORS.good));
        });
        if(activeRoute){
            t(addLabel(this,48,257,tr("510",activeRoute.enemies.join(', ')),23,UI_COLORS.dim));
            t(addLabel(this,UI_WIDTH-48,257,tr("511",activeRoute.boss),23,UI_COLORS.dim,1));
        }
        const capacity=zoneCapacity(e),used=zoneUsed(e),selected=e.zones[e.locationIndex]??[];
        t(addLabel(this,48,319,tr("515",used,capacity),30,UI_COLORS.accentCss));
        for(let index=0;index<capacity;index++){
            t(this.add.rectangle(UI_WIDTH-48-index*29,339,17,17,index<used?UI_COLORS.accent:UI_COLORS.bg)
                .setOrigin(1,.5).setStrokeStyle(1,UI_COLORS.line));
        }
        t(addLabel(this,48,363,selected.length?tr("516",selected.map(id=>zoneDefinitions.find(zone=>zone.id===id)?.name).join(' · ')):tr("517"),20,UI_COLORS.dim));
        zoneDefinitions.forEach((zone,index)=>{
            const x=48+index%4*460,y=411+Math.floor(index/4)*231,active=selected.includes(zone.id);
            t(addPanel(this,x,y,444,208,active?UI_COLORS.panel2:UI_COLORS.panel,active?UI_COLORS.accent:UI_COLORS.line))
                .setInteractive({useHandCursor:true}).on('pointerdown',()=>{
                    toggleZone(e,zone.id)||showToast(this,tr("518"),UI_COLORS.bad);
                    this.render();
                });
            t(addLabel(this,x+20,y+18,zone.name,26,active?UI_COLORS.accentCss:UI_COLORS.text));
            t(addLabel(this,x+20,y+56,tr("520",starRating(zone.risk),zone.cost),19,UI_COLORS.dim));
            t(addLabel(this,x+20,y+86,tr("521",zone.reward),18,UI_COLORS.good).setWordWrapWidth(404,true));
            t(addLabel(this,x+20,y+128,zone.desc,18,UI_COLORS.text).setWordWrapWidth(404,true).setLineSpacing(3));
            t(addLabel(this,x+424,y+190,zone.status,15,UI_COLORS.dim,1,1));
        });
        t(addCampaignRail(this,0,931,UI_WIDTH,149));
        let a = lootCount(e, CAMPAIGN_CONFIG.healItem);
        t(addHeroCard(this, 40, UI_HEIGHT - 110, 380, 80, tr("137"), () => transitionForAction(this, `Prep2`, `toSquad`)).c);
        let o = canUseHealingItem(e);
        t(addHeroCard(this, 450, UI_HEIGHT - 110, 560, 80, tr("522", a), () => {
            useHealingItem(e);
            showToast(this, tr("523"), UI_COLORS.good);
            this.render();
        }, { enabled: o.ok, size: 26 }).c);
        o.ok || t(addLabel(this, 1030, UI_HEIGHT - 82, o.reason, 22, UI_COLORS.dim));
        t(addHeroCard(this, UI_WIDTH - 480, UI_HEIGHT - 110, 440, 80, tr("524"), () => transitionForAction(this, `Prep2`, `startLocation`, { mode: `location` }), { primary:true }).c);
    }
};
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
        addCampaignSurface(this).setDepth(-3);
        drawModularCityBackdrop(this,e.seed);
        this.add.rectangle(0,0,UI_WIDTH,UI_HEIGHT,0x15120f,.22).setOrigin(0);
        const plaques=new Map();
        this.plaques=plaques;
        const square=cityZones[0];
        const map=this.add.graphics().lineStyle(4,0xb8a27a,.65);
        for(const place of cityZones.slice(1)){
            map.lineBetween(square.x+square.w/2,square.y+square.h/2,place.x+place.w/2,place.y+place.h/2);
        }
        map.lineBetween(square.x+square.w/2,square.y+square.h/2,cityExit.x+cityExit.w/2,cityExit.y);
        for(const place of cityZones){
            const panel=addPanel(this,place.x,place.y,place.w,place.h,place===square?UI_COLORS.panel2:UI_COLORS.panel);
            plaques.set(place.id,sceneDistrictMarker(this,place,panel));
            this.add.rectangle(place.x+20,place.y+30,4,place.h-60,place.color).setOrigin(0);
            addLabel(this,place.x+40,place.y+35,place.name,30,UI_COLORS.accentCss).setWordWrapWidth(place.w-60,true);
            addLabel(this,place.x+40,place.y+88,place.role,21,UI_COLORS.dim).setWordWrapWidth(place.w-60,true);
        }
        addPanel(this,cityExit.x,cityExit.y-cityExit.h/2,cityExit.w,cityExit.h,UI_COLORS.panel2,UI_COLORS.accent);
        addLabel(this,cityExit.x+cityExit.w/2,cityExit.y,tr("541"),20,UI_COLORS.accentCss,.5,.5).setWordWrapWidth(cityExit.w-20,true);
        let t = leaderChoiceDefinitions.find(t => t.id === e.leaderId);
        this.me = drawHeroSprite(this, 900, 700, t?.sprite ?? `knight`, 0, 1.2).setDepth(10);
        this.add.rectangle(0,0,UI_WIDTH,90,UI_COLORS.bg).setOrigin(0).setDepth(20);
        addCampaignRail(this,0,90,UI_WIDTH,18).setDepth(20);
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
        for(const [id,marker] of this.plaques)marker.setVisible(this.nearPlace?.id===id);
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
                        } }], () => tr("548", e.gold), t);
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
function sceneDistrictMarker(scene,place,panel){
    const marker=scene.add.rectangle(0,place.h/2-13,place.w-42,2,UI_COLORS.accent);
    panel.add(marker);
    return marker.setVisible(false);
}
var PrepSquadScene = class extends PhaserEngine.Scene {
    sel = 0;
    constructor(){super('PrepSquad');}
    create(){
        this.sel=0;
        this.stage=efbMount(this);
        this.stage.classList.add('efb-prep');
        this.render();
        fadeInScene(this);
    }
    render(focus=''){
        const run=campaignState.ensureRun(),stage=this.stage;
        const el=dossierElement;
        const action=(label,fn,key,disabled=false)=>{
            const button=dossierButton(label,()=>{if(this.input.enabled)fn();},'prep-action');
            button.dataset.prep=key;button.disabled=disabled;
            return button;
        };
        const header=el('header','prep-heading');
        header.append(el('h1','',tr('137')),el('p','',tr('561',run.gold,Math.min(run.locationIndex+1,run.route.length),run.route.length)));
        const roster=el('nav','prep-roster');
        roster.setAttribute('aria-label',tr('137'));
        const leader=leaderChoiceDefinitions.find(choice=>choice.id===run.leaderId);
        for(const [index,member] of [null,...run.roster].entries()){
            const cls=member?.classId??leader?.sprite??'knight';
            const name=displayReactionName(member??{name:run.leaderName})||HERO_CLASSES[cls].name;
            const key='member-'+index;
            const row=member?action('',()=>{this.sel=index-1;this.render(key);},key):el('div','prep-leader');
            row.classList.add('prep-row');
            if(member)row.setAttribute('aria-pressed',String(index-1===this.sel));
            const meta=el('span','prep-name');
            meta.append(el('strong','',name),el('small','',member?HERO_CLASSES[cls].name:tr('563')));
            row.append(efbHeroFace(cls),meta);
            if(member){
                const hp=document.createElement('progress');hp.max=1;hp.value=member.hpFrac;
                hp.setAttribute('aria-label',LT('stat.hp'));meta.append(hp);
            }
            roster.append(row);
        }
        const selected=run.roster[this.sel];
        const detail=el('section','prep-detail');
        if(selected){
            const cls=selected.classId,definition=HERO_CLASSES[cls],profile=HERO_DOSSIERS[cls];
            const name=displayReactionName(selected)||profile.name;
            detail.append(efbFigure(cls,'unframed',name));
            const body=el('div','prep-description');
            body.append(el('h2','',name),el('p','',profile.name+' · '+profile.role));
            const stats=el('dl');
            const metric=(label,value)=>stats.append(el('dt','',label),el('dd','',value));
            metric(LT('stat.hp'),Math.round(selected.hpFrac*definition.maxHp)+' / '+definition.maxHp);
            const attack=definition.attack;
            const power=attack.damage??attack.healAmount;
            if(Number.isFinite(power))metric(tr('attack.'+attack.kind),dossierNumber(power));
            body.append(stats);
            const order=el('div','prep-order');
            for(const step of [-1,1]){
                const button=action(step<0?'◀':'▶',()=>this.move(step),'order-'+step,!run.roster[this.sel+step]);
                button.setAttribute('aria-label',LT(step<0?'moveEarlier':'moveLater'));order.append(button);
            }
            body.append(order,action(tr('567'),()=>this.dismiss(run),'dismiss',run.roster.length<=1));
            detail.append(body);
        }
        const stores=el('aside','prep-stores');
        stores.append(el('h2','',tr('568')));
        const list=Object.entries(run.loot).filter(([key,n])=>shopItems[key]&&Number(n)>0);
        for(const [key,count] of list)stores.append(el('p','',shopItems[key].name+' ×'+count));
        if(!list.length)stores.append(el('p','',tr('569')));
        const hires=el('section','prep-hires');hires.append(el('h2','',tr('571')));
        if(!run.hired.length)hires.append(el('p','',tr('572')));
        for(const cls of run.hired){
            const allowed=canRecruit(run,cls),key='hire-'+cls;
            const hire=action(tr('573',HERO_CLASSES[cls].name,recruitCosts[cls]),()=>{recruitHero(run,cls);this.render(key);},key,!allowed.ok);
            if(!allowed.ok)hire.title=allowed.reason;hires.append(hire);
        }
        stores.append(hires);
        const footer=el('footer','prep-footer');
        if(run.phase==='prep1'){
            footer.append(action(tr('574'),()=>transitionForAction(this,'PrepSquad','toCity'),'city'),
                action(tr('575'),()=>this.confirmDepart(run),'depart'));
        }else footer.append(action(tr('576'),()=>transitionForAction(this,'PrepSquad','back'),'back'));
        const scroll=stage.querySelector('.prep-roster')?.scrollTop??0;
        stage.replaceChildren(header,roster,detail,stores,footer);
        roster.scrollTop=scroll;
        if(focus)/** @type {HTMLElement} */ (stage.querySelector('[data-prep="'+focus+'"]:enabled'))?.focus({preventScroll:true});
    }
    move(step){
        const roster=campaignState.ensureRun().roster,next=this.sel+step;
        if(!roster[next])return;
        [roster[this.sel],roster[next]]=[roster[next],roster[this.sel]];
        this.sel=next;this.render('member-'+(next+1));
    }
    dismiss(run){
        run.roster.splice(this.sel,1);
        this.sel=Math.min(this.sel,run.roster.length-1);
        showToast(this,tr('577'));this.render('member-'+(this.sel+1));
    }
    confirmDepart(run){
        if(this.stage.querySelector('dialog'))return;
        const dialog=document.createElement('dialog');
        dialog.className='prep-confirm';dialog.setAttribute('aria-label',tr('579'));
        const heading=dossierElement('h2','',tr('579'));
        const list=document.createElement('ol');
        for(const member of run.roster)list.append(dossierElement('li','',displayReactionName(member)||HERO_CLASSES[member.classId].name));
        const count=dossierElement('p','',tr('547',run.roster.length));
        dialog.append(heading,count,list);
        if(run.roster.length<CAMPAIGN_CONFIG.rosterMax)dialog.append(dossierElement('p','',tr('578',CAMPAIGN_CONFIG.rosterMax-run.roster.length)));
        const close=()=>{dialog.close();dialog.remove();};
        const go=dossierButton(tr('549'),()=>{close();transitionForAction(this,'PrepSquad','depart');},'prep-action');
        const cancel=dossierButton(tr('550'),close,'prep-action');dialog.append(go,cancel);
        dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
        this.stage.append(dialog);dialog.showModal();cancel.focus();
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
        efbShowSettings(this);
    }
};
var CreditsScene = class extends PhaserEngine.Scene {
    constructor() {
        super(`Credits`);
    }
    create() {
        fadeInScene(this);
        this.add.rectangle(0, 0, UI_WIDTH, UI_HEIGHT, UI_COLORS.bg).setOrigin(0, 0);
        drawHeader(this,tr("144"));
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
        this.add.image(UI_WIDTH/2,UI_HEIGHT/2,'efb-castle').setDisplaySize(UI_WIDTH,UI_HEIGHT);
        this.add.rectangle(0,0,UI_WIDTH,UI_HEIGHT,0x100d0b,.46).setOrigin(0);
        addPanel(this,450,250,1020,530,UI_COLORS.panel,UI_COLORS.accent);
        campaignState.meta.endlessUnlocked = true;
        campaignState.meta.unlockedLeaders.includes(`thief`) || campaignState.meta.unlockedLeaders.push(`thief`);
        campaignState.saveMeta();
        campaignState.storage.clearRun();
        addLabel(this, UI_WIDTH / 2, 330, tr("592"), 80, UI_COLORS.accentCss, .5, .5);
        addLabel(this,UI_WIDTH/2,440,tr("ui.complete"),30,UI_COLORS.dim,.5,.5);
        addLabel(this, UI_WIDTH / 2, 520, tr("594"), 28, UI_COLORS.good, .5, .5);
        addHeroCard(this, UI_WIDTH / 2 - 200, 640, 400, 80, tr("595"), () => transitionForAction(this, `Ending`, `endingDone`), {primary:true});
    }
};
