var DEFAULT_META = {
    endlessUnlocked: true, introSeen: 0, hints: true, unlockedLeaders: []
};
var RUN_SAVE_KEY = `gra.save.v1`;
var META_SAVE_KEY = `gra.meta.v1`;
var getStorage = () => {
    try {
        return typeof localStorage > `u` ? null : localStorage;
    }
    catch {
        return null;
    }
};
var SaveStore = class {
    kv;
    constructor(e = getStorage()) {
        this.kv = e;
    }
    loadMeta() {
        try {
            let e = this.kv?.getItem(META_SAVE_KEY);
            return e ? { ...DEFAULT_META, ...JSON.parse(e) } : { ...DEFAULT_META };
        }
        catch {
            return { ...DEFAULT_META };
        }
    }
    saveMeta(e) {
        try {
            this.kv?.setItem(META_SAVE_KEY, JSON.stringify(e));
        }
        catch {
        }
    }
    hasSave() {
        return this.loadRun() !== null;
    }
    saveRun(e) {
        try {
            this.kv?.setItem(RUN_SAVE_KEY, JSON.stringify({ v: 1, run: e }));
        }
        catch {
        }
    }
    loadRun() {
        try {
            let e = this.kv?.getItem(RUN_SAVE_KEY);
            if (!e)
                return null;
            let t = JSON.parse(e);
            if (t.v !== 1 || !t.run?.route?.length) return null;
            ensureCampaignReactionNames(t.run);
            return t.run;
        }
        catch {
            return null;
        }
    }
    clearRun() {
        try {
            this.kv?.removeItem(RUN_SAVE_KEY);
        }
        catch {
        }
    }
};
var campaignState = new class {
    storage = new SaveStore;
    meta = this.storage.loadMeta();
    run = null;
    tutorialDone = false;
    ctx() {
        return {
            phase: this.run?.phase ?? `prep1`, locationIndex: this.run?.locationIndex ?? 0, routeLength: this.run?.route.length ?? CAMPAIGN_CONFIG.routeLength, leaderDeathTo: CAMPAIGN_CONFIG.leaderDeathTo
        };
    }
    next(e, t) {
        return nextSceneForAction(e, t, this.ctx());
    }
    saveMeta() {
        this.storage.saveMeta(this.meta);
    }
    ensureRun() {
        return this.run ??= createRun(Date.now() % 1e5, `warrior`);
    }
};
