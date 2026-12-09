var formationLabel = e => e ? debugText("384") : debugText("385");
var warriorLabel = e => debugText("386", e ? debugText("387") : debugText("388"));
var SettingsPanel = class {
    root;
    cfg;
    stats;
    enemyInputs = new Map;
    presetSelect;
    presetNote;
    inputs = new Map;
    clickHandler;
    /** @type {null|(()=>void)} */
    holdSync = null;
    /** @type {null|(()=>void)} */
    huddleSync = null;
    constructor(e, t, n) {
        this.root = e;
        this.cfg = t;
        e.innerHTML = debugText("389", warriorLabel(true), debugText("debug.profile."+alphaProfile));
        (() => {
            let scale = e.querySelector(`[data-roster="scale"]`), v = e.querySelector(`[data-roster="value"]`);
            scale.value = rosterVisual.scale;
            v.textContent = Math.round(rosterVisual.scale * 100) + `%`;
            scale.addEventListener(`input`, () => {
                rosterVisual.scale = Number(scale.value);
                v.textContent = Math.round(rosterVisual.scale * 100) + `%`;
            });
            let walk = e.querySelector(`[data-roster="walk"]`), rate = e.querySelector(`[data-roster="rate"]`), rv = e.querySelector(`[data-roster="ratevalue"]`);
            walk.checked = rosterVisual.walk;
            walk.addEventListener(`change`, () => rosterVisual.walk = walk.checked);
            rate.value = rosterVisual.walkRate;
            rv.textContent = rosterVisual.walkRate.toFixed(2) + `×`;
            rate.addEventListener(`input`, () => {
                rosterVisual.walkRate = Number(rate.value);
                rv.textContent = rosterVisual.walkRate.toFixed(2) + `×`;
            });
        })();
        // Відчеплені коти: таймер повернення і спосіб (телепорт / бігом).
        (() => {
            const box = document.createElement(`div`); box.className = `hold-box`;
            box.innerHTML = `<div class="group">Відчеплені коти</div><label class="row"><span>Таймер повернення, с</span><input type="range" min="5" max="60" step="1"><em></em></label><button type="button" data-hold="mode"></button>`;
            const range = box.querySelector(`input`), val = box.querySelector(`em`), mode = box.querySelector(`[data-hold="mode"]`);
            const sync = () => { range.value = String(this.cfg.holdDuration); val.textContent = String(this.cfg.holdDuration); mode.textContent = `Повернення в загін: ` + ((this.cfg.holdReturnWalk ?? 0) >= .5 ? `бігом` : `телепорт`); };
            range.addEventListener(`input`, () => { this.cfg.holdDuration = Number(range.value); const other = this.inputs.get(`holdDuration`); if (other) { other.range.value = range.value; other.val.textContent = range.value; } sync(); this.save(); });
            mode.addEventListener(`click`, ev => { ev.stopPropagation(); this.cfg.holdReturnWalk = (this.cfg.holdReturnWalk ?? 0) >= .5 ? 0 : 1; sync(); /** @type {HTMLElement} */ (mode).blur(); this.save(); });
            sync(); this.holdSync = sync;
            (e.querySelector(`.btns`) ?? e.querySelector(`.fields`))?.before(box);
        })();
        // Бойова купка (дев-панель → Рух): один тогл. Коли вороги поруч, змійка м'яко збирається в натовп за лідером.
        (() => {
            const box = document.createElement(`div`); box.className = `huddle-box`;
            box.innerHTML = `<button type="button" data-huddle="toggle"></button>`;
            const btn = box.querySelector(`[data-huddle="toggle"]`);
            const sync = () => { const on = (this.cfg.huddleMode ?? 0) >= .5; btn.textContent = `Бойова купка: ` + (on ? `увімк.` : `вимк.`); btn.classList.toggle(`on`, on); };
            btn.addEventListener(`click`, ev => { ev.stopPropagation(); this.cfg.huddleMode = (this.cfg.huddleMode ?? 0) >= .5 ? 0 : 1; sync(); /** @type {HTMLElement} */ (btn).blur(); this.save(); });
            sync(); this.huddleSync = sync;
            (e.querySelector(`.fields`) ?? e.querySelector(`.btns`))?.before(box);
        })();
        this.stats = e.querySelector(`.stats`);
        let r = e.querySelector(`.fields`);
        this.presetSelect = e.querySelector(`select[data-act=preset]`);
        this.presetNote = e.querySelector(`.preset-note`);
        for (let e of movementPresets) {
            let t = document.createElement(`option`);
            t.value = e.id;
            t.textContent = `${e.name}${e.recommended ? ` ⭐` : ``}`;
            this.presetSelect.appendChild(t);
        }
        let i = document.createElement(`option`);
        i.value = `custom`;
        i.textContent = debugText("390");
        this.presetSelect.appendChild(i);
        this.presetSelect.addEventListener(`change`, () => {
            this.presetSelect.blur();
            this.applyPreset(this.presetSelect.value);
        });
        this.syncPresetSelect();
        let a = ``;
        for (let e of movementControls) {
            if (e.hidden) continue;
            if (e.group !== a) {
                a = e.group;
                let t = document.createElement(`div`);
                t.className = `group`;
                t.textContent = a;
                r.appendChild(t);
            }
            let n = document.createElement(`label`);
            n.className = `row`;
            n.innerHTML = `<span>${e.label}</span><input type="range" min="${e.min}" max="${e.max}" step="${e.step}"><em></em>`;
            let i = n.querySelector(`input`), o = n.querySelector(`em`);
            i.value = String(t[e.key]);
            o.textContent = String(t[e.key]);
            i.addEventListener(`input`, () => {
                t[e.key] = Number(i.value);
                o.textContent = i.value;
                this.syncPresetSelect(true);
                if (e.key === `naturalMode`)
                    this.setChainButton(t.naturalMode >= .5);
                this.save();
            });
            r.appendChild(n);
            this.inputs.set(e.key, { range: i, val: o });
        }
        for (let e of enemyControls) {
            if (e.group !== a) {
                a = e.group;
                let t = document.createElement(`div`);
                t.className = `group`;
                t.textContent = a;
                r.appendChild(t);
            }
            let t = document.createElement(`label`);
            t.className = `row`;
            t.innerHTML = `<span title="${e.label}">${e.label}</span><input type="range" min="${e.min}" max="${e.max}" step="${e.step}"><em></em>`;
            let n = t.querySelector(`input`), i = t.querySelector(`em`);
            n.value = String(e.get());
            i.textContent = String(e.get());
            n.addEventListener(`input`, () => {
                e.set(Number(n.value));
                i.textContent = n.value;
                saveEnemySettings();
            });
            r.appendChild(t);
            this.enemyInputs.set(e.key, { range: n, val: i });
        }
        this.setChainButton(t.naturalMode >= .5);
        // A shared panel survives scene restarts; bind exactly one owner.
        this.clickHandler = e => {
            let t = e.target.dataset.act;
            t && t !== `preset` && (t === `hide` && this.toggle(), t === `add` && n.addUnit(), t === `rm` && n.removeUnit(), t === `dbg` && n.toggleDebug(), t === `hurt` && n.damageRandom(), t === `restart` && n.restart(), t === `reset` && this.reset(), t === `enemies` && n.spawnEnemies(20), t === `killall` && n.killAll(), t === `chain` && (this.setChainButton(n.toggleChainMode())), t === `spawner` && (e.target.textContent = debugText("391", n.toggleSpawner() ? debugText("387") : debugText("388"))), t === `warrior` && (e.target.textContent = warriorLabel(n.toggleWarrior())), t === `god` && (e.target.textContent = debugText("392", n.toggleGod() ? debugText("387") : debugText("388"))), e.target.blur());
        };
        e.onclick = this.clickHandler;
    }
    dispose() {
        if (this.root.onclick === this.clickHandler)
            this.root.onclick = null;
    }
    setChainButton(e) {
        let t = this.root.querySelector(`[data-act=chain]`);
        t && (t.textContent = formationLabel(e));
        this.refreshSliders();
        this.syncPresetSelect();
        this.save();
    }
    setWarriorButton(e) {
        let t = this.root.querySelector(`[data-act=warrior]`);
        t && (t.textContent = warriorLabel(e));
    }
    toggle() {
        this.root.classList.toggle(`hidden`);
    }
    setStats(e) {
        this.stats.textContent !== e && (this.stats.textContent = e);
    }
    applyPreset(e) {
        let t = getPreset(e);
        t && (Object.assign(this.cfg, t.values), this.setChainButton(this.cfg.naturalMode >= .5));
    }
    syncPresetSelect(e = false) {
        let t = `custom`;
        for (let e of movementPresets)
            if (Object.keys(e.values).every(t => this.cfg[t] === e.values[t])) {
                t = e.id;
                break;
            }
        this.presetSelect.value = t;
        let n = getPreset(t);
        this.presetNote.textContent = n ? n.note : e || t === `custom` ? debugText("393") : ``;
        try {
            localStorage.setItem(PRESET_SAVE_KEY, t);
        }
        catch {
        }
    }
    refreshSliders() {
        for (let [e, { range: t, val: n }] of this.inputs)
            t.value = String(this.cfg[e]), n.textContent = String(this.cfg[e]);
        this.holdSync?.();
        this.huddleSync?.();
    }
    reset() {
        resetEnemySettings();
        for (let e of enemyControls) {
            let t = this.enemyInputs.get(e.key);
            t.range.value = String(e.get());
            t.val.textContent = String(e.get());
        }
        Object.assign(this.cfg, DEFAULT_SQUAD_CONFIG, getPreset(`natural`)?.values);
        this.refreshSliders();
        this.setChainButton(this.cfg.naturalMode >= .5);
    }
    save() {
        try {
            localStorage.setItem(MOVEMENT_SAVE_KEY, JSON.stringify({...this.cfg,biteCooldownRevision:1}));
        }
        catch {
        }
    }
};
