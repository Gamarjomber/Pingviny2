var UI_COLORS = {
    bg: 722704, panel: 1709090, panel2: 2432048, line: 3813194, hover: 3812686, accent: 14266698, text: `#e8e0f0`, dim: `#9a8fb0`, accentCss: `#d9b14a`, good: `#6fcf6f`, bad: `#e05050`
};
var UI_WIDTH = SCREEN_WIDTH;
var UI_HEIGHT = SCREEN_HEIGHT;
function addLabel(e, t, n, r, i = 28, a = UI_COLORS.text, o = 0, s = 0) {
    return e.add.text(t, n, r, {
        fontFamily: GAME_LANGUAGE === "ja" ? "Noto Sans CJK JP, Yu Gothic, Meiryo, sans-serif" : `PT Serif, Georgia, serif`, fontSize: `${i}px`, color: a, align: o === .5 ? `center` : `left`, wordWrap: void 0
    }).setOrigin(o, s);
}
function addPanel(e, t, n, r, i, a = UI_COLORS.panel, o = UI_COLORS.line) {
    return e.add.rectangle(t, n, r, i, a).setOrigin(0, 0).setStrokeStyle(2, o);
}
function addButton(e, t, n, r, i, a, o = 3813194) {
    let s = e.add.container(t, n), c = e.add.rectangle(0, 0, r, i, o, .55).setOrigin(0, 0).setStrokeStyle(2, 10129328), l = e.add.graphics().lineStyle(1, 10129328, .35).lineBetween(0, 0, r, i).lineBetween(r, 0, 0, i), u = addLabel(e, r / 2, i / 2, a, Math.max(16, Math.min(26, r / Math.max(6, a.length) * 1.5)), UI_COLORS.text, .5, .5);
    return s.add([c, l, u]), s;
}
function addHeroCard(e, t, n, r, i, a, o, s = {}) {
    let c = e.add.container(t, n), l = e.add.rectangle(0, 0, r, i, UI_COLORS.panel2).setOrigin(0, 0).setStrokeStyle(2, UI_COLORS.line), u = addLabel(e, r / 2, i / 2, a, s.size ?? 28, UI_COLORS.text, .5, .5);
    const fitLabel = text => {
        u.setText(text).setFontSize(s.size ?? 28);
        if (u.width > r - 24) u.setFontSize(Math.max(12, Math.floor((s.size ?? 28) * (r - 24) / u.width)));
        return u;
    };
    fitLabel(a);
    const art = e.textures.exists('efb-button') ? e.add.nineslice(0,0,'efb-button',undefined,r,i,45,45,30,30).setOrigin(0,0) : null;
    c.add(art ? [art,l,u] : [l,u]);
    let d = s.enabled ?? true, f = e => {
        l.setFillStyle(d ? e ? UI_COLORS.hover : UI_COLORS.panel2 : 1380380, art ? 0 : 1).setStrokeStyle(2, e && d ? UI_COLORS.accent : UI_COLORS.line, art ? 0 : 1);
        art?.setAlpha(d ? (e ? 1 : .86) : .42);
        u.setColor(d ? UI_COLORS.text : `#5a5068`);
    };
    return l.setInteractive({ useHandCursor: true }), l.on(`pointerover`, () => f(true)), l.on(`pointerout`, () => f(false)), l.on(`pointerdown`, () => d && o()), f(false), { c, setEnabled: e => {
            d = e;
            f(false);
        }, setLabel: fitLabel };
}
function drawHeader(e, t, n) {
    if (e.textures.exists('efb-leather')) e.add.tileSprite(0,0,UI_WIDTH,UI_HEIGHT,'efb-leather').setOrigin(0,0);
    else e.add.rectangle(0,0,UI_WIDTH,90,UI_COLORS.panel).setOrigin(0,0);
    addLabel(e, 64, 18, t, 60, '#e3c25a');
    n && addLabel(e, UI_WIDTH - 32, 34, n, 26, UI_COLORS.dim, 1, 0);
}
function drawFooter(e, t) {
    addLabel(e, 32, UI_HEIGHT - 40, t, 22, UI_COLORS.dim);
}
function drawHeroSprite(e, t, n, r, i = 0, a = 1.5, hairColorId = null) {
    let o = HERO_CLASSES[r]?.sprite ?? r, s = spriteTextureKey(resolveSpriteVariant(o, i), 0);
    if (e.textures.exists(s) || (s = spriteTextureKey(o, 0)), !e.textures.exists(s))
        return e.add.image(t, n, `__MISSING`);
    let c = e.add.image(t, n, hairTexture(e,s,hairColorId));
    return c.setScale(a * 64 / c.height), c;
}
function transitionForAction(e, t, n, r, i = 280) {
    let a = campaignState.next(t, n);
    a ? transitionTo(e, a, r, i) : console.warn(debugText("131", t, n));
}
function transitionTo(e, t, n, r = 280) {
    e.input.enabled = false;
    e.cameras.main.fadeOut(r, 8, 4, 12);
    e.cameras.main.once(`camerafadeoutcomplete`, () => e.scene.start(t, n));
}
function fadeInScene(e, t = 280) {
    e.cameras.main.fadeIn(t, 8, 4, 12);
}
function showDialog(e, t, n, r, i = 820) {
    let a = [], o = e.add.rectangle(0, 0, UI_WIDTH, UI_HEIGHT, 0, .65).setOrigin(0, 0).setInteractive().setDepth(100);
    a.push(o);
    let s = 170 + n.length * 36 + 90, c = (UI_WIDTH - i) / 2, l = (UI_HEIGHT - s) / 2, u = addPanel(e, c, l, i, s, UI_COLORS.panel, UI_COLORS.accent).setDepth(101), d = addLabel(e, c + 28, l + 24, t, 36, UI_COLORS.accentCss).setDepth(101), f = addLabel(e, c + 28, l + 100, n.join(`
`), 26, UI_COLORS.text).setDepth(101).setLineSpacing(10);
    a.push(u, d, f);
    let p = () => a.forEach(e => e.destroy()), m = Math.min(260, (i - 56 - (r.length - 1) * 16) / r.length);
    return r.forEach((t, n) => {
        let r = addHeroCard(e, c + 28 + n * (m + 16), l + s - 84, m, 60, t.label, () => {
            p();
            t.onClick();
        }, { enabled: t.enabled, size: 24 });
        r.c.setDepth(102);
        a.push(r.c);
    }), p;
}
function showToast(e, t, n = UI_COLORS.text) {
    let r = addLabel(e, UI_WIDTH / 2, UI_HEIGHT - 120, t, 30, n, .5, .5).setDepth(200).setBackgroundColor(`#1a1422`);
    r.setPadding(16, 8);
    e.tweens.add({
        targets: r, y: UI_HEIGHT - 170, alpha: 0, delay: 900, duration: 700, onComplete: () => r.destroy()
    });
}
function renderList(e, t, n, r, i) {
    let a = [], o = () => {
        a.forEach(e => e.destroy());
        a = [];
    }, s = () => {
        o();
        let c = n(), l = 220 + c.length * 80 + 90, u = (UI_WIDTH - 900) / 2, d = Math.max(20, (UI_HEIGHT - l) / 2), f = e.add.rectangle(0, 0, UI_WIDTH, UI_HEIGHT, 0, .65).setOrigin(0, 0).setInteractive().setDepth(100), p = addPanel(e, u, d, 900, l, UI_COLORS.panel, UI_COLORS.accent).setDepth(101), m = addLabel(e, u + 28, d + 22, t, 36, UI_COLORS.accentCss).setDepth(101), h = addLabel(e, u + 28, d + 86, r(), 24, UI_COLORS.dim).setDepth(101);
        a.push(f, p, m, h);
        c.forEach((t, n) => {
            let r = addHeroCard(e, u + 28, d + 150 + n * 80, 844, 68, t.label, () => {
                t.onClick();
                s();
            }, { enabled: t.enabled, size: 26 });
            r.c.setDepth(102);
            a.push(r.c);
        });
        let g = addHeroCard(e, u + 28, d + l - 84, 260, 60, tr("132"), () => {
            o();
            i?.();
        }, { size: 24 });
        g.c.setDepth(102);
        a.push(g.c);
    };
    return s(), o;
}
