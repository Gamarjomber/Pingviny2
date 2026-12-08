var startingRoster = [
    `warrior`, `swordsman`, `rogue`, `archer`, `mage`, `priest`, `gunner`, `bard`, `knight`, `rogue`
];
var MAX_ROSTER = 4;
var ENDLESS_MAX_STEPS = 4;
var TOAST_STYLE = `position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:60;pointer-events:none;
font:600 14px/1.35 monospace;color:#e8dcc8;background:#160e1bd0;border:2px solid #5b4569;border-radius:4px;
padding:8px 14px;min-width:420px;text-align:center;text-shadow:0 1px 0 #0008`;
var endlessWing = null;
var endlessWingHair = null;
var EndlessWingScene = class extends PhaserEngine.Scene {
    constructor(){super(`EndlessWing`);}
    create(){
        this.slots=[...(endlessWing??[`warrior`,`knight`,`mage`,`priest`])];
        this.slotHair=this.slots.map((cls,i)=>validHairColorId(endlessWingHair?.[i])?endlessWingHair[i]:randomHairColorId());
        this.candidateHair=Object.fromEntries(rosterOrder.map(cls=>[cls,randomHairColorId()]));
        this.activeSlot=0;
        this.stage=efbMount(this);
        this.stage.classList.add('efb-wing');
        const prefix='wing.';
        this.labels=['leader','guard','third','fourth'].map(key=>tr(prefix+key));
        const formation=dossierElement('section','wing-formation');
        const roster=dossierElement('section','wing-roster');
        this.formation=formation;this.roster=roster;
        const header=dossierElement('header','wing-header');
        header.append(dossierElement('h1','',tr('wing.title')),dossierElement('p','',tr('wing.hint')));
        const footer=dossierElement('footer','wing-footer');
        const back=()=>transitionTo(this,'MainMenu');
        const start=(training=false)=>{
            if(!training){endlessWing=[...this.slots];endlessWingHair=[...this.slotHair];}
            transitionTo(this,'Endless',{wing:[...this.slots],hair:[...this.slotHair],waveLab:training});
        };
        const training=dossierButton(tr('ui.training'),()=>start(true));
        const launch=dossierButton(tr('wing.start'),()=>start(),'wing-start');
        launch.dataset.wingStart='';
        footer.append(dossierButton(tr('wing.back'),back),training,launch);
        this.stage.append(header,formation,roster,footer);
        this.render();
        fadeInScene(this);
        this.input.keyboard.once('keydown-ESC',back);
    }
    render(focus=null){
        const {labels,activeSlot}=this;
        const selected=dossierElement('div','wing-selected');
        this.slots.forEach((cls,index)=>{
            const profile=HERO_DOSSIERS[cls],button=dossierButton('',()=>{this.activeSlot=index;this.render('slot');},'wing-slot');
            button.dataset.wingSlot=String(index);
            button.setAttribute('aria-pressed',String(index===activeSlot));
            button.style.setProperty('--class-ink','#'+HERO_CLASSES[cls].color.toString(16).padStart(6,'0'));
            button.append(dossierElement('small','',labels[index]),efbPortrait('unframed',profile.portrait,'','full-body'),
                dossierElement('strong','',profile.name),dossierElement('span','',profile.role));
            selected.append(button);
        });
        const roles=dossierElement('div','wing-roles');
        for(const [index,key] of ['leader','guard'].entries()){
            const role=dossierElement('div');
            role.append(dossierElement('strong','',labels[index]),dossierElement('p','',tr('wing.role.'+key)));
            roles.append(role);
        }
        this.formation.replaceChildren(selected,roles);
        const title=dossierElement('h2','',tr('wing.choose',labels[activeSlot]));
        const grid=dossierElement('div','wing-picks');
        for(const cls of rosterOrder){
            const profile=HERO_DOSSIERS[cls];
            const button=dossierButton('',()=>{
                this.slots[activeSlot]=cls;
                this.slotHair[activeSlot]=this.candidateHair[cls];
                this.candidateHair[cls]=randomHairColorId(this.candidateHair[cls]);
                this.activeSlot=(activeSlot+1)%4;this.render(cls);
            },'wing-choice');
            button.dataset.wingClass=cls;
            button.setAttribute('aria-pressed',String(this.slots[activeSlot]===cls));
            button.style.setProperty('--class-ink','#'+HERO_CLASSES[cls].color.toString(16).padStart(6,'0'));
            const text=dossierElement('div');text.append(dossierElement('strong','',profile.name),dossierElement('small','',profile.role));
            button.append(efbHeroFace(cls),text);
            grid.append(button);
        }
        this.roster.replaceChildren(title,grid);
        if(focus==='slot')selected.querySelector('[aria-pressed=true]')?.focus();
        else if(focus)grid.querySelector(`[data-wing-class="${focus}"]`)?.focus();
    }
};
var EndlessScene = class extends PhaserEngine.Scene {
    sim;
    view;
    enemyView;
    combatView;
    rig;
    input_;
    chainBar;
    reactions;
    panel;
    statsTimer = 0;
    stepper = new FixedStepper(FIXED_DT);
    hud;
    kills = 0;
    toastUntil = 0;
    toast = ``;
    constructor() {
        super(`Endless`);
    }
    wing = null;
    wingHair = null;
    runSeed = 1;
    waveLab = false;
    init(data) {
        this.waveLab=!!data?.waveLab;
        this.runSeed=Number.isInteger(data?.seed)?data.seed>>>0:crypto.getRandomValues(new Uint32Array(1))[0];
        if(Array.isArray(data?.wing) && data.wing.length===4 && data.wing.every(c=>HERO_CLASSES[c])) this.wing=[...data.wing];
        else this.wing=null;
        this.wingHair=this.wing?this.wing.map((cls,i)=>validHairColorId(data?.hair?.[i])?data.hair[i]:randomHairColorId()):null;
        // RC37.95: Endless — одна велика процедурна локація «Темний ліс» (арени пака лишились кампанії).
        this.arenaName=this.waveLab?null:`forest`;
        // Арени-зони відомі вже в init: їхні тексти вантажить preload.
        this.forest=this.waveLab?null:createDarkForestArena(this.runSeed);
    }
    restartRun(repeat=false){this.scene.restart({...this.wing?{wing:[...this.wing],hair:[...this.wingHair]}:{},waveLab:this.waveLab,...repeat?{seed:this.runSeed}:{}});}
    preload() {
        preloadSprites(this);
        if(this.forest)preloadPackZones(this,this.forest);
    }
    create() {
        this.stepper = new FixedStepper(FIXED_DT);
        this.kills = 0;
        this.toast = ``;
        document.body.classList.add(`loc`, `sandbox`);
        fadeInScene(this);
        let e = /** @type {any} */ (this.waveLab?createForestWaveArena():this.forest);
        drawArena(this, e);
        createEnemyTextures(this);
        loadEnemySettings();
        let t = loadMovementSettings();
        this.sim = new Simulation(t, e, this.runSeed);
        this.sim.squad.maxUnits = SQUAD_MAX_CATS;
        this.sim.warrior.setEnabled(true);
        if(this.wing){
            const h=this.sim.squad.leader, cls=this.wing[0];
            Object.assign(h,{id:`leader`,classId:cls,hairColorId:this.wingHair[0],atkCd:0,skillCd:1.2});
            // Leader keeps captain HP; class determines attacks, signature skill and F.
            this.wing.slice(1).forEach((c,i)=>this.sim.squad.addUnit(c,undefined,this.wingHair[i+1]));
        } else for (let e = 0; e < ENDLESS_MAX_STEPS; e++) this.sim.squad.addUnit(startingRoster[e]);
        installMasteryPanel(this);
        installLoot(this);
        this.sim.bus.on(`enemyDied`, () => this.kills += 1);
        this.sim.bus.on(`split`, e => this.say(tr("610", e.count), 1800));
        this.sim.bus.on(`rejoin`, e => this.say(tr("611", e.count), 1500));
        this.sim.bus.on(`bounce`, () => this.say(tr("612"), 700));
        this.view = new SquadView(this, this.sim.squad, this.sim.warrior);
        this.enemyView = new CombatView(this, this.sim);
        this.combatView = new EnemyView(this, this.sim);
        this.rig = new CameraRig(this.cameras.main, CAMERA_CONFIG, this.sim.squad.leader,this.sim.arena);
        this.cameras.main.setBackgroundColor(`#0b0710`);
        spawnHitParticles(this, this.sim.bus, this.rig);
        bindCombatAudio(this,this.sim.bus);
        this.input_ = new InputController(this, () => this.sim.squad.leader);
        this.chainBar = new ChainBar(document.getElementById(`chainbar`), this.sim.squad, this.wing?.[0]??`knight`);
        this.events.once(`shutdown`, () => this.chainBar.destroy());
        installLiveReactions(this);
        installCombatHud(this);
        let n = document.getElementById(`gameover`);
        n.classList.remove(`show`);
        this.sim.bus.on('gameOver',event=>efbShowDefeat(this,
            event?.reason==='forestDeadline'?'ui.deadline':'ui.defeat',
            [[tr('ui.retry'),()=>this.restartRun()],[tr('ui.retryMap'),()=>this.restartRun(true)]]));
        // Спідометр і зведення забігу живуть у дев-панелі (Tab), а не посеред екрану.
        this.hud = document.createElement(`div`);
        this.hud.id = `velohud`;
        this.hud.className = `panel-hud`;
        this.panel = new SettingsPanel(document.getElementById(`panel`), t, {
            addUnit: () => this.addCat(), removeUnit: () => this.sim.squad.removeLastUnit(), restart: () => this.restartRun(), toggleDebug: () => this.view.debug = !this.view.debug, damageRandom: () => this.damageRandom(), spawnEnemies: e => {
                for (let t = 0; t < e; t++)
                    this.sim.spawnRandom();
            }, toggleSpawner: () => this.sim.autoSpawn = !this.sim.autoSpawn, toggleGod: () => this.sim.squad.godMode = !this.sim.squad.godMode, killAll: () => this.sim.enemies.clear(), toggleChainMode: () => this.toggleChainMode(), toggleWarrior: () => this.toggleWarrior()
        });
        installDevPanel(this, this.panel); // дев-панель на ' (пауза, вкладки)
        installLabTools(this); // вкладка «Лаба»: моби, лідер, коти в загін
        const panel = this.panel;
        (panel.root.querySelector(`.panel-head`) ?? panel.root.firstChild)?.after(this.hud);
        this.events.once(`shutdown`, () => panel.dispose());
        document.getElementById(`help`).textContent = LT(`controlsHelp`) + ` · Dark Forest · R = new seed · Shift+R = repeat seed · E = debug spawn · B = boss override (wave lab only) · [ / ] = -/+ cat · Shift+Num± = zoom · ' (or the key left of 1) = dev panel.`;
        let r = this.input.keyboard;
        r.removeAllListeners();
        r.addCapture(`SPACE,TAB`);
        r.on(`keydown-Q`, () => this.view.debug = !this.view.debug);
        r.on(`keydown-E`, () => {
            for (let e = 0; e < 20; e++)
                this.sim.spawnRandom();
        });
        r.on(`keydown-K`, () => this.damageRandom());
        r.on(`keydown-V`, () => this.panel.setWarriorButton(this.toggleWarrior()));
        r.on(`keydown-C`, () => this.panel.setChainButton(this.toggleChainMode()));
        r.on(`keydown-N`, () => {
            let e = this.sim.squad.cfg;
            e.naturalMode = e.naturalMode >= .5 ? 0 : 1;
            this.panel.setChainButton(e.naturalMode === 1);
            this.say(e.naturalMode ? tr("615") : tr("616"), 1800);
        });
        r.on(`keydown-R`, e => this.restartRun(e.shiftKey));
        r.on(`keydown-B`,()=>{if(!this.waveLab)return this.say(`Boss fixed by run seed`,1500);if(this.sim.forestBosses.has(`ancientTree`))return this.say(`Ancient Tree encounter already spawned`,2000);this.sim.forestBossVariant=this.sim.forestBossVariant===`forestSerpent`?`guardianBeast`:`forestSerpent`;this.say(`Ancient Tree: ${ENEMY_DEFS[this.sim.forestBossVariant].name}`,2000);});
        this.say(tr(this.waveLab?"ui.training":"ui.expedition"),2600);

        r.on(`keydown-OPEN_BRACKET`, () => this.sim.squad.removeLastUnit());
        r.on(`keydown-CLOSED_BRACKET`, () => this.addCat());
        this.events.once(`shutdown`, () => {
            document.body.classList.remove(`loc`, `sandbox`);
            this.hud.remove();
            n.classList.remove(`show`);
        });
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
    damageRandom() {
        let e = this.sim.squad.aliveUnits();
        e.length && this.sim.squad.damageUnit(e[Math.floor(this.sim.rng.next() * e.length)], 25);
    }
    addCat() {
        let e = this.sim.squad, t = e.chain.length + e.groups.reduce((e, t) => e + t.units.length, 0) + e.fallen.length;
        t >= MAX_ROSTER || e.addUnit(startingRoster[t % startingRoster.length]);
    }
    say(e, t) {
        this.toast = e;
        this.toastUntil = this.time.now + t;
    }
    update(e, t) {
        let n = t / 1e3, r = this.sim.squad, i = this.input_.read(), a = this.cameras.main.worldView;
        this.sim.setViewport(a);
        this.stepper.advance(n * (i.slowTime ? .2 : 1), e => this.sim.update(e, i));
        this.view.deployAlt = !!i.highlightDeployed;
        this.view.renderAlpha=clamp(this.stepper.acc/this.stepper.step,0,1);
        this.rig.update(this.view.interp(r.leader));
        if (this.view.draw(), this.enemyView.draw(), this.combatView.draw(), this.chainBar.update(), this.reactions.update(n), this.statsTimer -= n, this.statsTimer <= 0) {
            this.statsTimer = .15;
            this.drawHud();
            let e = this.sim.squad;
            this.panel.setStats(debugText("617", e.chain.length, e.groups.length, e.fallen.length, e.baseSpacing().toFixed(1), this.sim.enemies.list.length, this.sim.time.toFixed(0), Math.round(e.leader.hp), e.leader.maxHp, e.leader.speed.toFixed(0), e.movementCap().toFixed(0), Math.round(e.drive.realTurnRate), e.drive.counterBonus > 1 ? `×` + e.drive.counterBonus.toFixed(1) : `—`, Math.round(this.game.loop.actualFps)));
        }
    }
    drawHud() {
        let e = this.sim.squad, t = e.leader, n = e.drive, r = Math.max(e.cfg.leaderSpeed, e.abilitySpeed), i = Math.min(100, t.speed / r * 100), a = Math.max(0, t.hp / t.maxHp * 100), o = n.counterBonus > 1 ? tr("618", n.counterBonus.toFixed(1)) : tr("621"), s = e.chain.length + e.groups.reduce((e, t) => e + t.units.length, 0), c = (e, t) => `<div style="height:8px;background:#2b1d33;border:1px solid #000;margin:3px 0"><div style="height:100%;width:${e.toFixed(0)}%;background:${t}"></div></div>`, l = this.time.now < this.toastUntil ? this.toast : `&nbsp;`;
        this.hud.innerHTML = tr("622", o, t.speed.toFixed(0), e.movementCap().toFixed(0), c(i, `#7fb8e8`), Math.round(t.hp), t.maxHp, c(a, a < 30 ? `#c65d65` : a < 60 ? `#d3a466` : `#81b78b`), s, MAX_ROSTER, this.sim.enemies.list.length, this.kills, this.sim.time.toFixed(0), l) + `<div style="margin-top:4px;color:#e4ba62">F · ${tr('rc30.f.'+this.sim.warrior.leaderClass)} · ${this.sim.warrior.abilityCooldownLeft>0?this.sim.warrior.abilityCooldownLeft.toFixed(1)+'s':tr('rc30.ready')}</div>` + (this.sim.passives?.gold?`<div style="color:#e7c45a">Gold · ${this.sim.passives.gold}</div>`:'') + (this.sim.director?`<div style="color:#b9c6a2">Seed ${this.runSeed} · ${this.sim.zoneForPoint(t.x,t.y,100)?.name??'Wilds'} · ${this.sim.director.phase}</div><div style="color:${this.sim.time>=540?'#e77766':'#e6d6af'};font-size:16px">${Math.floor(Math.ceil(Math.max(0,600-this.sim.time))/60)}:${String(Math.ceil(Math.max(0,600-this.sim.time))%60).padStart(2,'0')} · Locations ${this.sim.expeditionVisited.size}/${this.sim.arena.zones.length} · Bosses ${this.sim.expeditionBossKills.size}/${this.sim.arena.zones.filter(z=>z.boss).length}${this.sim.time>=540?' · TIME IS RUNNING OUT':''}</div>`:'');
    }
};
