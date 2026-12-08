var tutorialHints = [{ at: 1, text: tr("480") }, { at: 9, text: tr("481") }, { at: 18, text: tr("482") }, { at: 27, text: tr("483") }];
var LocationScene = class extends PhaserEngine.Scene {
    sim;
    view;
    enemyView;
    combatView;
    rig;
    input_;
    chainBar;
    reactions;
    stepper = new FixedStepper(FIXED_DT);
    mode = `location`;
    ending = false;
    kills = 0;
    gold = 0;
    tutorialTime = 0;
    hintIdx = 0;
    doomTimer = 0;
    doom = false;
    exitGfx;
    exitFound = false;
    seenZones = new Set;
    reserve = [];
    msgEl;
    constructor() {
        super(`Location`);
    }
    // Арена «Тёмного лесу» для локації кампанії (туторіал лишається на старій мапі).
    packArenaName(mode) {
        const run = campaignState.run;
        if (mode === `tutorial` || !run) return null;
        return packArenaForSeed(run.seed * 7 + run.locationIndex * 3);
    }
    preload() {
        const name = this.packArenaName(this.sys.settings.data?.mode ?? `location`);
        if (name) preloadPackArena(this, name);
    }
    create(e = {}) {
        this.mode = e.mode ?? `location`;
        this.ending = false;
        this.kills = 0;
        this.gold = 0;
        this.tutorialTime = 0;
        this.hintIdx = 0;
        this.doom = false;
        this.exitFound = false;
        this.seenZones.clear();
        this.reserve=[];
        this.stepper = new FixedStepper(FIXED_DT);
        document.body.classList.add(`loc`);
        this.events.once(`shutdown`, () => {
            document.body.classList.remove(`loc`);
            this.say(``);
        });
        this.msgEl = document.getElementById(`msg`);
        fadeInScene(this);
        let t = this.mode === `tutorial`, n = campaignState.run, r = t || !n ? campaignItems : routeDefinitions.find(e => e.id === n.route[n.locationIndex]) ?? campaignItems, i = t || !n ? [] : n.zones[n.locationIndex] ?? [], a = (n?.seed ?? 2026) * 100 + (n?.locationIndex ?? 0), o = this.packArenaName(this.mode) ? createPackLocationArena(this.packArenaName(this.mode), i, a) : createLocationArena(r, i, a, t || !n ? 1 : CAMPAIGN_CONFIG.locationScale);
        drawArena(this, o);
        if (!o.pack) this.add.rectangle(0, 0, o.width, o.height, r.color, .18).setOrigin(0, 0).setDepth(1);
        this.drawZones(o);
        o.exit && (this.exitGfx = this.add.graphics().setDepth(4));
        loadEnemySettings();
        this.sim = new Simulation(loadMovementSettings(), o, a);
        this.sim.squad.maxUnits = SQUAD_MAX_CATS;
        let s = t || !n ? [
            `knight`, `swordsman`, `archer`, `mage`, `priest`, `knight`
        ].map(e => ({ classId: e, hpFrac: 1 })) : n.roster;
        for (let e of s) {
            let t = this.sim.squad.addUnit(e.classId);
            if (!t) {
                if(!this.mode||this.mode==='location')this.reserve.push(e);
                continue;
            }
            t.hp = Math.max(1, Math.round(t.maxHp * e.hpFrac));
            if (!this.mode || this.mode !== `tutorial`) Object.assign(t, {name: e.name, reactionNew: e.reactionNew, hairColorId: validHairColorId(e.hairColorId)?e.hairColorId:(e.hairColorId=t.hairColorId)});
        }
        if(!t && n){if(!validHairColorId(n.leaderHairColorId))n.leaderHairColorId=this.sim.squad.leader.hairColorId;this.sim.squad.leader.hairColorId=n.leaderHairColorId;}
        this.sim.warrior.setEnabled(t || !n || n.leaderId === `warrior`);
        for (let e of n?.buffs ?? []) {
            let t = campaignBuffs.find(t => t.id === e);
            for (let [n, r] of Object.entries(t?.mods ?? {}))
                this.sim.squad.modifiers.set(`buff:${e}`, n, r);
        }
        this.sim.bus.on(`enemyDied`, () => {
            this.kills += 1;
            this.gold += 2;
        });
        this.sim.bus.on(`gameOver`, () => this.onLeaderDown());
        this.view = new SquadView(this, this.sim.squad, this.sim.warrior);
        this.enemyView = new CombatView(this, this.sim);
        this.combatView = new EnemyView(this, this.sim);
        this.rig = new CameraRig(this.cameras.main, CAMERA_CONFIG, this.sim.squad.leader,this.sim.arena);
        this.cameras.main.setBackgroundColor(`#0b0710`);
        spawnHitParticles(this, this.sim.bus, this.rig);
        bindCombatAudio(this,this.sim.bus);
        this.input_ = new InputController(this, () => this.sim.squad.leader);
        this.chainBar = new ChainBar(document.getElementById(`chainbar`), this.sim.squad, t ? `knight` : (leaderChoiceDefinitions.find(choice=>choice.id===n?.leaderId)?.sprite ?? `knight`));
        this.events.once(`shutdown`, () => this.chainBar.destroy());
        installLiveReactions(this);
        if(isDeveloperMode())installCampaignDevPanel(this);
        installCombatHud(this);
        installMasteryPanel(this);
        installLoot(this);
        let c = this.input.keyboard;
        c.removeAllListeners();
        c.addCapture(`SPACE,TAB`);
        c.on(`keydown-Q`, () => this.view.debug = !this.view.debug);
        c.on(`keydown-E`, () => this.tryExit());
        c.on(`keydown-V`, () => {
            let e = this.sim.warrior;
            e.setEnabled(!e.enabled);
        });
        if(!t&&n)this.sim.bus.emit('expeditionTitle',{name:r.name,chapter:tr('pv.event.location',n.locationIndex+1)});
    }
    drawZones(e) {
        let t = this.add.graphics().setDepth(2);
        for (let n of e.zones ?? []) {
            let e = zoneDefinitions.find(e => e.id === n.id), r = e?.color ?? 8947848;
            t.fillStyle(r, .16).fillCircle(n.x, n.y, n.r);
            t.lineStyle(2, r, .7).strokeCircle(n.x, n.y, n.r);
            this.add.text(n.x, n.y, e?.name ?? n.id, { fontFamily: `monospace`, fontSize: `14px`, color: `#e8e0f0` }).setOrigin(.5).setDepth(3).setAlpha(.85).setResolution(4);
        }
    }
    say(e, t = 0) {
        this.msgEl && (this.msgEl.textContent = e, this.msgEl.classList.toggle(`show`, e !== ``), t && this.time.delayedCall(t, () => {
            this.msgEl.textContent === e && this.say(``);
        }));
    }
    onLeaderDown() {
        if (this.ending)
            return;
        this.ending = true;
        let e = this.mode === `tutorial`;
        this.say('');
        this.time.delayedCall(1800, () => {
            e ? (campaignState.tutorialDone = true, transitionForAction(this, `Location`, `tutorialDied`, { fromDeath: true }, 700)) : (CAMPAIGN_CONFIG.deathClearsSave && campaignState.storage.clearRun(), transitionForAction(this, `Location`, `leaderDied`, { fromDeath: true }, 700));
        });
    }
    tryExit() {
        if (this.ending || this.sim.mastery.pending || this.mode !== `location` || !this.exitFound)
            return;
        let e = campaignState.run;
        if (!e)
            return;
        this.ending = true;
        let t = this.sim.squad;
        const deployed=[...t.chain,...t.groups.flatMap(group=>group.units)];
        const survivors=deployed.map(unit=>({classId:unit.classId,hpFrac:Math.max(.05,unit.hp/unit.maxHp),name:unit.name,hairColorId:unit.hairColorId}));
        finishLocation(e,[...survivors,...this.reserve],this.gold);
        transitionForAction(this, `Location`, `locationExit`, { gold: this.gold, kills: this.kills });
    }
    probeWorld() {
        let e = this.sim.squad.leader, t = this.sim.arena.exit;
        t && this.mode === `location` && (Math.hypot(e.x - t.x, e.y - t.y) < t.r + 60 && !this.exitFound && (this.exitFound = true, this.sim.bus.emit(`exitFound`, {}), this.say(tr("487"), 4e3)), this.exitFound && this.exitGfx && (this.exitGfx.clear().fillStyle(14266698, .25).fillCircle(t.x, t.y, t.r).lineStyle(3, 14266698, 1).strokeCircle(t.x, t.y, t.r), this.exitGfx.getData(`label`) || (this.exitGfx.setData(`label`, true), this.add.text(t.x, t.y, tr("488"), { fontFamily: `monospace`, fontSize: `16px`, color: `#d9b14a` }).setOrigin(.5).setDepth(4).setResolution(4))));
        for (let t of this.sim.arena.zones ?? [])
            if (!this.seenZones.has(t.id) && Math.hypot(e.x - t.x, e.y - t.y) < t.r) {
                this.seenZones.add(t.id);
                let e = zoneDefinitions.find(e => e.id === t.id);
                if(e?.name)this.sim.bus.emit('expeditionTitle',{name:e.name});
            }
    }
    tutorialDirector(e) {
        this.tutorialTime += e;
        let t = this.sim.squad, n = CAMPAIGN_CONFIG.tutorial.deathVariant;
        if (campaignState.meta.hints && !this.doom) {
            let e = tutorialHints[this.hintIdx];
            e && this.tutorialTime >= e.at && (this.say(e.text, 6e3), this.hintIdx += 1);
        }
        let r = CAMPAIGN_CONFIG.tutorial.duration + (n === 2 ? 20 : 0);
        if (!this.doom && this.tutorialTime >= r && (this.doom = true, this.say(n === 1 ? tr("490") : n === 2 ? tr("491") : tr("492"))), n === 2 && this.tutorialTime > CAMPAIGN_CONFIG.tutorial.duration - 10 && !this.doom && (this.doomTimer -= e, this.doomTimer <= 0 && (this.doomTimer = .4, this.sim.spawnRandom(), this.sim.spawnRandom())), !this.doom || (this.doomTimer -= e, this.doomTimer > 0))
            return;
        this.doomTimer = n === 3 ? 1.1 : n === 2 ? .8 : .4;
        t.godMode = false;
        let i = t.aliveUnits()[0];
        i ? t.damageUnit(i, 9999) : t.damageLeader(9999);
    }
    update(e, t) {
        let n = t / 1e3, r = this.sim.squad, i = this.input_.read(), a = this.cameras.main.worldView;
        this.sim.setViewport(a);
        this.ending && this.mode !== `tutorial` || this.stepper.advance(n * (i.slowTime ? .2 : 1), e => this.sim.update(e, i));
        this.view.deployAlt = !!i.highlightDeployed;
        this.mode === `tutorial` && !this.ending && !this.sim.mastery.pending && this.tutorialDirector(n);
        this.probeWorld();
        this.view.renderAlpha=clamp(this.stepper.acc/this.stepper.step,0,1);
        this.rig.update(this.view.interp(r.leader));
        this.view.draw();
        this.enemyView.draw();
        this.combatView.draw();
        this.chainBar.update();
        this.reactions.update(n);
    }
};
