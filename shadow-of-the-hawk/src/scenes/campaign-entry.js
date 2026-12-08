var BootScene = class extends PhaserEngine.Scene {
    constructor() {
        super(`Boot`);
    }
    preload() {
        preloadSprites(this);
        this.load.image('efb-leather','@@EFB_UI:ui/leather.png@@');
        this.load.image('efb-button','@@EFB_UI:ui/p_btn_a.png@@');
        this.load.image('efb-button-gold','@@EFB_UI:ui/p_btn_gold.png@@');
        this.load.image('efb-frame','@@EFB_UI:ui/campaign-steel.png@@');
        this.load.image('efb-castle','@@EFB_UI:img/castle.png@@');
        preloadPackArena(this,'village');
        this.load.image('efb-wood','@@EFB_UI:ui/campaign-oak.png@@');
    }
    create() {
        createEnemyTextures(this);
        const params = new URLSearchParams(location.search);
        if (params.has("settings")) {
            params.delete("settings");
            try { history.replaceState(null, "", location.pathname + (params.size ? "?" + params : "")); } catch {}
            transitionTo(this, "Settings", undefined, 1); return;
        }
        let e = params.has(`sandbox`);
        transitionTo(this, e ? `SnakeDemo` : campaignState.next(`Boot`, `booted`) ?? `MainMenu`, void 0, 1);
    }
};
var sceneShortcuts = [
    {key:`AnimationLab`,label:`Animation Lab`},
    { key: `MainMenu`, label: debugText("133") }, { key: `NewGame`, label: debugText("134") }, { key: `Location`, label: debugText("135"), data: { mode: `tutorial` } }, { key: `KingHall`, label: debugText("136") }, { key: `PrepSquad`, label: debugText("137") }, { key: `PrepCity`, label: debugText("138") }, { key: `Journey`, label: debugText("139") }, { key: `Prep2`, label: debugText("debug.prep") }, { key: `Location`, label: debugText("140"), data: { mode: `location` } }, { key: `LocationComplete`, label: debugText("141") }, { key: `Ending`, label: debugText("142") }, { key: `Settings`, label: debugText("143") }, { key: `Credits`, label: debugText("144") }, { key: `SnakeDemo`, label: debugText("145") }, { key: `Endless`, label: debugText("146") }
];
var DebugNavScene = class extends PhaserEngine.Scene {
    constructor() {
        super(`DebugNav`);
    }
    create() {
        document.body.classList.add('efb-debug-nav');
        this.events.once('shutdown', () => document.body.classList.remove('efb-debug-nav'));
        this.add.rectangle(0, 0, UI_WIDTH, UI_HEIGHT, 0, .8).setOrigin(0, 0).setInteractive();
        addLabel(this, UI_WIDTH / 2, 80, debugText("147"), 36, UI_COLORS.accentCss, .5, .5);
        sceneShortcuts.forEach((e, t) => {
            let n = UI_WIDTH / 2 - 700 + t % 3 * 480, r = 160 + Math.floor(t / 3) * 110;
            addHeroCard(this, n, r, 440, 84, e.label, () => this.jump(e.key, e.data), { size: 28 });
        });
    }
    jump(e, t) {
        let n = campaignState.ensureRun();
        n.phase = e === `PrepSquad` || e === `PrepCity` || e === `Journey` ? `prep1` : `prep2`;
        e === `MainMenu` && (campaignState.run = null);
        // Release shared HUD and panel listeners before the target scene mounts them.
        for(const scene of this.game.scene.getScenes(false)){
            const key=scene.scene.key;
            if(key!=='DebugNav'&&(scene.scene.isActive()||scene.scene.isPaused()||scene.scene.isSleeping()))this.scene.stop(key);
        }
        this.scene.start(e,t);
    }
};
var leaderChoiceDefinitions = [{
        id: `warrior`, name: tr("148"), className: tr("79"), sprite: `knight`, ability: tr("149"), abilityCost: tr("150"), weakness: tr("151"), quote: tr("152"), implemented: true, unlocked: true, unlockHint: ``
    }, {
        id: `ranger`, name: tr("153"), className: tr("80"), sprite: `archer`, ability: tr("154"), abilityCost: tr("155"), weakness: tr("156"), quote: tr("157"), implemented: false, unlocked: true, unlockHint: ``
    }, {
        id: `mystic`, name: tr("158"), className: tr("159"), sprite: `mage`, ability: tr("160"), abilityCost: tr("161"), weakness: tr("162"), quote: tr("163"), implemented: false, unlocked: true, unlockHint: ``
    }, {
        id: `thief`, name: tr("164"), className: tr("165"), sprite: `rogue`, ability: tr("166"), abilityCost: tr("167"), weakness: tr("168"), quote: tr("169"), implemented: false, unlocked: false, unlockHint: tr("170")
    }, {
        id: `priest`, name: tr("171"), className: tr("78"), sprite: `priest`, ability: tr("172"), abilityCost: tr("173"), weakness: tr("174"), quote: tr("175"), implemented: false, unlocked: false, unlockHint: tr("176")
    }];
var JourneyScene = class extends PhaserEngine.Scene {
    constructor() {
        super(`Journey`);
    }
    create() {
        fadeInScene(this);
        let e = campaignState.ensureRun();
        e.phase = `prep2`;
        this.add.image(UI_WIDTH/2,UI_HEIGHT/2,'efb-castle').setDisplaySize(UI_WIDTH,UI_HEIGHT);
        this.add.rectangle(0,0,UI_WIDTH,UI_HEIGHT,0x15120f,.22).setOrigin(0);
        addCampaignRail(this,0,UI_HEIGHT-26,UI_WIDTH,26);
        let t = [leaderChoiceDefinitions.find(t => t.id === e.leaderId)?.sprite ?? `knight`, ...e.roster.map(e => e.classId)];
        t.forEach((e, t) => {
            let n = drawHeroSprite(this, -80 - t * 100, 760, e, t, 1.2);
            this.tweens.add({
                targets: n, x: UI_WIDTH + 200, duration: 3200, delay: t * 120, ease: `Sine.easeInOut`
            });
            this.tweens.add({
                targets: n, y: 748, duration: 180, yoyo: true, repeat: -1
            });
        });
        addPanel(this,510,64,900,110);
        addLabel(this,UI_WIDTH/2,119,tr("179"),40,UI_COLORS.text,.5,.5);
        this.time.delayedCall(3200 + t.length * 120, () => transitionForAction(this, `Journey`, `journeyDone`, void 0, 500));
        this.input.keyboard.once(`keydown`, () => transitionForAction(this, `Journey`, `journeyDone`));
    }
};
var KingHallScene = class extends PhaserEngine.Scene {
    info = [];
    pinned = null;
    constructor() {
        super(`KingHall`);
    }
    create(e = {}) {
        fadeInScene(this);
        this.pinned = null;
        this.info = [];
        addCampaignSurface(this);
        addPanel(this,55,120,860,428);
        this.add.image(485,334,'efb-castle').setDisplaySize(810,386);
        addCampaignRail(this,0,925,UI_WIDTH,28);
        addLabel(this, UI_WIDTH / 2, 32, tr("182"), 44, UI_COLORS.accentCss, .5, 0);
        e.fromDeath && addLabel(this, UI_WIDTH / 2, 96, tr("183"), 28, UI_COLORS.dim, .5, 0);
        let t = UI_WIDTH / 2 - (leaderChoiceDefinitions.length - 1) * 300 / 2;
        leaderChoiceDefinitions.forEach((e, n) => {
            let r = e.unlocked || campaignState.meta.unlockedLeaders.includes(e.id), i = t + n * 300;
            addPanel(this,i-110,586,220,315);
            let a = this.add.rectangle(i, 710, 220, 260, 14266698, 0).setStrokeStyle(4, UI_COLORS.accent, 0), o = drawHeroSprite(this, i, 700, e.sprite, n, 2.2);
            r || o.setTint(2236962);
            addLabel(this, i, 830, r ? e.name : `???`, 24, r ? UI_COLORS.text : UI_COLORS.dim, .5, 0);
            addLabel(this, i, 862, e.className, 22, UI_COLORS.dim, .5, 0);
            let s = this.add.rectangle(i, 710, 220, 260, 0, 0).setInteractive({ useHandCursor: true });
            s.on(`pointerover`, () => {
                a.setStrokeStyle(4, UI_COLORS.accent, 1);
                this.pinned || this.showInfo(e, r, false);
            });
            s.on(`pointerout`, () => {
                this.pinned !== e && a.setStrokeStyle(4, UI_COLORS.accent, 0);
                this.pinned || this.clearInfo();
            });
            s.on(`pointerdown`, () => {
                this.pinned = e;
                this.showInfo(e, r, true);
            });
        });
        addLabel(this, 32, UI_HEIGHT - 40, tr("184"), 22, UI_COLORS.dim);
        this.input.keyboard.once(`keydown-ESC`, () => transitionForAction(this, `KingHall`, `back`));
    }
    clearInfo() {
        this.info.forEach(e => e.destroy());
        this.info = [];
    }
    showInfo(e, t, n) {
        this.clearInfo();
        let r = UI_WIDTH - 700, i = t ? [
            `${e.name} — ${e.className}`, ``, tr("185", e.ability), tr("186", e.abilityCost), tr("187", e.weakness), ``, e.quote
        ] : [`${e.name}`, ``, tr("189"), e.unlockHint], a = addPanel(this, r, 120, 640, 520, UI_COLORS.panel, n ? UI_COLORS.accent : UI_COLORS.line).setDepth(20), o = addLabel(this, r + 24, 144, wrapWords(i.join(`
`), 40), 26).setDepth(21).setLineSpacing(8);
        if (this.info.push(a, o), n && t) {
            let t = addHeroCard(this, r + 24, 550, 592, 70, tr("190"), () => this.pick(e), { size: 30 });
            t.c.setDepth(22);
            this.info.push(t.c);
        }
    }
    pick(e) {
        campaignState.run = createRun(Date.now() % 1e5, e.id);
        campaignState.storage.clearRun();
        transitionForAction(this, `KingHall`, `leaderPicked`);
    }
};
function wrapWords(e, t) {
    return e.split(`
`).map(e => {
        let n = [], r = ``;
        for (let i of e.split(` `))
            (r + ` ` + i).trim().length > t ? (n.push(r), r = i) : r = (r + ` ` + i).trim();
        return n.push(r), n.join(`
`);
    }).join(`
`);
}
