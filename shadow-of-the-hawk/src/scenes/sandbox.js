var SANDBOX_BORDER = 64;
function createSandboxArena() {
    let e = 1400;
    return {
        width: e, height: 800, solids: [
            {
                kind: `rect`, x: -64, y: -64, w: 1528, h: SANDBOX_BORDER
            },
            {
                kind: `rect`, x: -64, y: 800, w: 1528, h: SANDBOX_BORDER
            },
            {
                kind: `rect`, x: -64, y: 0, w: SANDBOX_BORDER, h: 800
            },
            {
                kind: `rect`, x: e, y: 0, w: SANDBOX_BORDER, h: 800
            },
            {
                kind: `circle`, x: 360, y: 220, r: 26
            },
            {
                kind: `circle`, x: 520, y: 560, r: 34
            },
            {
                kind: `circle`, x: 900, y: 180, r: 30
            },
            {
                kind: `circle`, x: 1100, y: 600, r: 40
            },
            {
                kind: `rect`, x: 640, y: 300, w: 24, h: 120
            },
            {
                kind: `rect`, x: 760, y: 300, w: 24, h: 120
            },
            {
                kind: `rect`, x: 640, y: 290, w: 144, h: 18
            },
            {
                kind: `rect`, x: 220, y: 460, w: 120, h: 20
            },
            {
                kind: `rect`, x: 1e3, y: 380, w: 20, h: 140
            }
        ], spawn: { x: 220, y: 400, heading: 0 }
    };
}
var SANDBOX_MAX_STEPS = 4;
var SnakeDemoScene = class extends PhaserEngine.Scene {
    sim;
    view;
    enemyView;
    combatView;
    rig;
    input_;
    chainBar;
    reactions;
    panel;
    stepper = new FixedStepper(FIXED_DT);
    statsTimer = 0;
    classCursor = 0;
    cfg = loadMovementSettings();
    constructor() {
        super(`SnakeDemo`);
    }
    preload() {
        preloadSprites(this);
    }
    create() {
        document.body.classList.add(`sandbox`);
        this.events.once(`shutdown`, () => document.body.classList.remove(`sandbox`));
        this.stepper = new FixedStepper(FIXED_DT);
        this.classCursor = 0;
        let e = createSandboxArena();
        drawArena(this, e);
        createEnemyTextures(this);
        loadEnemySettings();
        this.sim = new Simulation(this.cfg, e, 2026);
        this.sim.squad.maxUnits = SQUAD_MAX_CATS;
        for (let e = 0; e < SANDBOX_MAX_STEPS; e++)
            this.addCat();
        this.view = new SquadView(this, this.sim.squad, this.sim.warrior);
        this.enemyView = new CombatView(this, this.sim);
        this.combatView = new EnemyView(this, this.sim);
        this.rig = new CameraRig(this.cameras.main, CAMERA_CONFIG, this.sim.squad.leader);
        this.cameras.main.setBackgroundColor(`#0b0710`);
        spawnHitParticles(this, this.sim.bus, this.rig);
        bindCombatAudio(this,this.sim.bus);
        this.input_ = new InputController(this, () => this.sim.squad.leader);
        let t = document.getElementById(`gameover`);
        t.classList.remove(`show`);
        this.sim.bus.on('gameOver',()=>efbShowDefeat(this,'ui.defeat',[[tr('ui.retry'),()=>this.scene.restart()]]));
        this.chainBar = new ChainBar(document.getElementById(`chainbar`), this.sim.squad);
        this.events.once(`shutdown`, () => this.chainBar.destroy());
        installLiveReactions(this);
        installCombatHud(this);
        installMasteryPanel(this);
        installLoot(this);
        this.panel = new SettingsPanel(document.getElementById(`panel`), this.cfg, {
            addUnit: () => this.addCat(), removeUnit: () => this.sim.squad.removeLastUnit(), restart: () => this.scene.restart(), toggleDebug: () => this.view.debug = !this.view.debug, damageRandom: () => this.damageRandom(), spawnEnemies: e => this.spawnEnemies(e), toggleSpawner: () => this.sim.autoSpawn = !this.sim.autoSpawn, toggleGod: () => this.sim.squad.godMode = !this.sim.squad.godMode, killAll: () => this.sim.enemies.clear(), toggleChainMode: () => this.toggleChainMode(), toggleWarrior: () => this.toggleWarrior()
        });
        installDevPanel(this, this.panel); // дев-панель на ' (пауза, вкладки)
        const panel = this.panel;
        this.events.once(`shutdown`, () => panel.dispose());
        document.getElementById(`help`).textContent = debugText("596");
        let n = this.input.keyboard;
        n.removeAllListeners();
        n.on(`keydown-Q`, () => this.view.debug = !this.view.debug);
        n.on(`keydown-F1`, e => {
            e.preventDefault();
            this.view.debug = !this.view.debug;
        });
        n.addCapture(`F1`);
        n.on(`keydown-K`, () => this.damageRandom());
        n.on(`keydown-E`, () => this.spawnEnemies(20));
        n.on(`keydown-V`, () => this.panel.setWarriorButton(this.toggleWarrior()));
        n.on(`keydown-C`, () => this.panel.setChainButton(this.toggleChainMode()));
        n.on(`keydown-R`, () => this.scene.restart());
        n.addCapture(`SPACE,TAB`);
    }
    toggleWarrior() {
        let e = this.sim.warrior;
        return e.setEnabled(!e.enabled), e.enabled;
    }
    toggleChainMode() {
        let e = this.sim.squad;
        e.cfg.naturalMode = e.cfg.naturalMode >= .5 ? 0 : 1;
        return e.cfg.naturalMode === 1;
    }
    addCat() {
        let order = [
            `warrior`, `swordsman`, `rogue`, `archer`, `mage`, `priest`, `gunner`, `bard`, `knight`
        ], e = order[this.classCursor++ % order.length];
        this.sim.squad.addUnit(e);
    }
    spawnEnemies(e) {
        for (let t = 0; t < e; t++)
            this.sim.spawnRandom();
    }
    damageRandom() {
        let e = this.sim.squad.aliveUnits();
        e.length !== 0 && this.sim.squad.damageUnit(e[Math.floor(this.sim.rng.next() * e.length)], 25);
    }
    update(e, t) {
        let n = t / 1e3, r = this.sim.squad, i = this.input_.read(), a = this.cameras.main.worldView;
        this.sim.setViewport(a);
        this.stepper.advance(n * (i.slowTime ? .2 : 1), e => this.sim.update(e, i));
        this.view.deployAlt = !!i.highlightDeployed;
        let o = this.input.activePointer, s = this.cameras.main.getWorldPoint(o.x, o.y), c = r.chain.length + r.groups.reduce((e, t) => e + t.units.length, 0);
        if (this.rig.update(n, r.leader, s, c), this.view.renderAlpha = clamp(this.stepper.acc / this.stepper.step, 0, 1), this.view.draw(), this.enemyView.draw(), this.combatView.draw(), this.chainBar.update(), this.reactions.update(n), this.statsTimer -= n, this.statsTimer <= 0) {
            this.statsTimer = .15;
            let e = r.leader;
            this.panel.setStats(debugText("597", r.chain.length, r.groups.length, r.fallen.length, this.sim.enemies.list.length, this.sim.time.toFixed(0), Math.round(e.hp), e.maxHp, e.speed.toFixed(0), r.lazyRadius().toFixed(1), r.minTurnRadius().toFixed(1)) + warriorStatus(this.sim.warrior) + debugText("598", e.dashTimeLeft > 0 ? debugText("599") : e.dashCooldownLeft > 0 ? e.dashCooldownLeft.toFixed(1) + debugText("344") : debugText("600"), Math.round(this.game.loop.actualFps)));
        }
    }
};
var formatSeconds = e => debugText("601", e.toFixed(1));
function warriorStatus(e) {
    return `\nF · ${tr('rc30.f.'+e.leaderClass)}: ${e.abilityActive?formatSeconds(e.arts?.cur?.left??e.pathArt?.left??e.commandArt?.left??e.abilityTimeLeft):e.abilityCooldownLeft>0?formatSeconds(e.abilityCooldownLeft):debugText("605")} `;
}
