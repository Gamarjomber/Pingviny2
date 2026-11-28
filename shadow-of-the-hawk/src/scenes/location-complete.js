var LocationCompleteScene = class extends PhaserEngine.Scene {
    constructor() {
        super(`LocationComplete`);
    }
    create(e = {}) {
        fadeInScene(this);
        let t = campaignState.ensureRun();
        this.add.rectangle(0, 0, UI_WIDTH, UI_HEIGHT, UI_COLORS.bg).setOrigin(0, 0);
        addLabel(this, UI_WIDTH / 2, 90, tr("191"), 52, UI_COLORS.accentCss, .5, .5);
        addLabel(this, UI_WIDTH / 2, 160, tr("192", e.gold ?? 0, e.kills ?? 0), 28, UI_COLORS.dim, .5, .5);
        addLabel(this, UI_WIDTH / 2, 260, tr("193"), 44, UI_COLORS.text, .5, .5);
        chooseBuffs(t).forEach((e, t) => {
            let n = campaignBuffs.find(t => t.id === e), r = UI_WIDTH / 2 - 700 + t * 480, i = addPanel(this, r, 330, 440, 420, UI_COLORS.panel).setInteractive({ useHandCursor: true });
            addButton(this, r + 20, 350, 400, 170, tr("194"), 3813194);
            addLabel(this, r + 220, 550, n.name, 38, UI_COLORS.accentCss, .5, 0);
            addLabel(this, r + 220, 620, n.desc, 26, UI_COLORS.text, .5, 0);
            i.on(`pointerover`, () => i.setStrokeStyle(4, UI_COLORS.accent));
            i.on(`pointerout`, () => i.setStrokeStyle(2, UI_COLORS.line));
            i.on(`pointerdown`, () => this.pick(e));
        });
        addLabel(this, UI_WIDTH / 2, UI_HEIGHT - 80, t.locationIndex >= t.route.length ? tr("195") : tr("196", t.locationIndex + 1, t.route.length), 26, UI_COLORS.dim, .5, .5);
    }
    pick(e) {
        let t = campaignState.ensureRun();
        applyBuff(t, e);
        t.locationIndex < t.route.length && campaignState.storage.saveRun(t);
        transitionForAction(this, `LocationComplete`, `buffPicked`);
    }
};
