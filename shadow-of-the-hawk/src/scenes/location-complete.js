var LocationCompleteScene = class extends PhaserEngine.Scene {
    constructor() {
        super(`LocationComplete`);
    }
    create(e = {}) {
        fadeInScene(this);
        let t = campaignState.ensureRun();
        addCampaignSurface(this);
        addCampaignRail(this,0,94,UI_WIDTH,20);
        addLabel(this,56,22,tr("191"),48,UI_COLORS.accentCss);
        addLabel(this,UI_WIDTH-56,37,tr("192",e.gold??0,e.kills??0),24,UI_COLORS.dim,1);
        addLabel(this,UI_WIDTH/2,225,tr("193"),42,UI_COLORS.text,.5);
        chooseBuffs(t).forEach((id,index)=>{
            const buff=campaignBuffs.find(candidate=>candidate.id===id);
            const x=300+index*450;
            const card=addPanel(this,x,340,420,330,UI_COLORS.panel2).setInteractive({useHandCursor:true});
            const title=addLabel(this,x+26,380,buff.name,33,UI_COLORS.accentCss).setWordWrapWidth(368,true);
            addLabel(this,x+26,475,buff.desc,25,UI_COLORS.text).setWordWrapWidth(368,true).setLineSpacing(7);
            card.on('pointerover',()=>title.setColor('#f6e1bb'));
            card.on('pointerout',()=>title.setColor(UI_COLORS.accentCss));
            card.on('pointerdown',()=>this.pick(id));
            addHeroCard(this,x+26,582,368,58,tr('ui.takeReward'),()=>this.pick(id));
        });
        addLabel(this,UI_WIDTH/2,UI_HEIGHT-116,t.locationIndex>=t.route.length?tr("195"):tr("196",t.locationIndex+1,t.route.length),24,UI_COLORS.dim,.5);
    }
    pick(e) {
        let t = campaignState.ensureRun();
        applyBuff(t, e);
        t.locationIndex < t.route.length && campaignState.storage.saveRun(t);
        transitionForAction(this, `LocationComplete`, `buffPicked`);
    }
};
