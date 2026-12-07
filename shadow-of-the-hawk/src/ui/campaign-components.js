var UI_COLORS = {
    bg: 0x181615, panel: 0x242220, panel2: 0x2d2925, line: 0x655e52, hover: 0x40382e,
    accent: 0xcbb07a, text: '#eee6d6', dim: '#b9ae9d', accentCss: '#e3c590', good: '#a5be94', bad: '#de8b7f'
};
var UI_WIDTH = SCREEN_WIDTH;
var UI_HEIGHT = SCREEN_HEIGHT;
function addLabel(e, t, n, r, i = 28, a = UI_COLORS.text, o = 0, s = 0) {
    return e.add.text(t, n, r, {
        fontFamily: GAME_LANGUAGE === "ja" ? "Noto Sans CJK JP, Yu Gothic, Meiryo, sans-serif" : `PT Serif, Georgia, serif`, fontSize: `${i}px`, color: a, align: o === .5 ? `center` : `left`, wordWrap: void 0
    }).setOrigin(o, s);
}
function addCampaignSurface(scene) {
    return scene.add.tileSprite(0,0,UI_WIDTH,UI_HEIGHT,'efb-leather').setOrigin(0);
}
function addCampaignRail(scene,x,y,width,height) {
    return scene.add.tileSprite(x,y,width,height,'efb-wood').setOrigin(0);
}
function addPanel(scene,x,y,width,height,material=UI_COLORS.panel,edge=UI_COLORS.line) {
    const panel=scene.add.container(x+width/2,y+height/2).setSize(width,height);
    const frame=scene.add.nineslice(0,0,'efb-frame',undefined,width,height,25,25,25,25);
    frame.setTint(edge===UI_COLORS.accent?0xddc5a1:0x9c9388);
    const leather=scene.add.tileSprite(0,0,width-28,height-28,'efb-leather');
    leather.setTint(material===UI_COLORS.panel2?0xd4c0aa:0xaaaaaa);
    const rule=scene.add.rectangle(0,-height/2+13,width-44,2,edge,edge===UI_COLORS.accent?1:.62);
    panel.add([frame,leather,rule]);
    return panel;
}
function addHeroCard(e, t, n, r, i, a, o, s = {}) {
    let c = e.add.container(t, n), l = e.add.rectangle(0, 0, r, i, UI_COLORS.panel2).setOrigin(0, 0).setStrokeStyle(2, UI_COLORS.line), u = addLabel(e,s.left?23:r/2,i/2,a,s.size??28,UI_COLORS.text,s.left?0:.5,.5);
    const fitLabel = text => {
        u.setText(text).setFontSize(s.size??28);
        if(s.left){
            u.setWordWrapWidth(r-48,true);
            if(u.height>i-12)u.setFontSize(Math.max(13,Math.floor((s.size??28)*(i-12)/u.height)));
        }else if(u.width>r-30)u.setFontSize(Math.max(12,Math.floor((s.size??28)*(r-30)/u.width)));
        return u;
    };
    fitLabel(a);
    const art = e.textures.exists('efb-button') ? e.add.nineslice(0,0,s.primary?'efb-button-gold':'efb-button',undefined,r,i,45,45,30,30).setOrigin(0,0) : null;
    c.add(art ? [art,l,u] : [l,u]);
    let d = s.enabled ?? true, f = e => {
        l.setFillStyle(d ? e ? UI_COLORS.hover : UI_COLORS.panel2 : 1380380, art ? 0 : 1).setStrokeStyle(2, e && d ? UI_COLORS.accent : UI_COLORS.line, art ? 0 : 1);
        art?.setAlpha(d ? (e ? 1 : .86) : .42);
        u.setColor(d ? UI_COLORS.text : '#a2998a');
    };
    return l.setInteractive({ useHandCursor: true }), l.on(`pointerover`, () => f(true)), l.on(`pointerout`, () => f(false)), l.on(`pointerdown`, () => d && o()), f(false), { c, setEnabled: e => {
            d = e;
            f(false);
        }, setLabel: fitLabel };
}
function drawHeader(e, t, n) {
    addCampaignSurface(e);
    addCampaignRail(e,0,94,UI_WIDTH,16);
    addLabel(e, 64, 18, t, 52, UI_COLORS.accentCss);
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
    let r = addLabel(e, UI_WIDTH / 2, UI_HEIGHT - 120, t, 30, n, .5, .5).setDepth(200).setBackgroundColor(`#25201a`);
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
        const c=n(),columns=c.length>4?2:1,span=columns===2?1120:900;
        const rowHeight=70,cardWidth=(span-56-(columns-1)*14)/columns;
        const l=222+Math.ceil(c.length/columns)*rowHeight,u=(UI_WIDTH-span)/2,d=(UI_HEIGHT-l)/2;
        const shade=e.add.rectangle(0,0,UI_WIDTH,UI_HEIGHT,0x13100d,.72).setOrigin(0).setInteractive().setDepth(100);
        const panel=addPanel(e,u,d,span,l,UI_COLORS.panel,UI_COLORS.accent).setDepth(101);
        const title=addLabel(e,u+28,d+26,t,41,UI_COLORS.accentCss).setDepth(101);
        const balance=addLabel(e,u+28,d+83,r(),22,UI_COLORS.dim).setWordWrapWidth(span-56,true).setDepth(101);
        a.push(shade,panel,title,balance);
        c.forEach((entry,index)=>{
            const x=u+28+index%columns*(cardWidth+14),y=d+146+Math.floor(index/columns)*rowHeight;
            const button=addHeroCard(e,x,y,cardWidth,54,entry.label,()=>{entry.onClick();s();},
                {enabled:entry.enabled,size:23,left:true});
            button.c.setDepth(102);
            a.push(button.c);
        });
        let g = addHeroCard(e, u + 28, d + l - 73, 260, 50, tr("132"), () => {
            o();
            i?.();
        }, { size: 24 });
        g.c.setDepth(102);
        a.push(g.c);
    };
    return s(), o;
}
