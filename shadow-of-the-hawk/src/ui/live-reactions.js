// UI adapter for the supplied, unchanged ReactionSystem.
function createReactionEngine(show) {
    const rx = new ReactionSystem(show);
    for (const language of REACTION_LANGUAGES) rx.addLanguage(language);
    rx.setLanguage(GAME_LANGUAGE);
    return rx;
}
let reactionNameDisplay;
function displayReactionName(cat) {
    if (!cat?.name) return '';
    reactionNameDisplay ??= createReactionEngine(() => {});
    reactionNameDisplay.setLanguage(GAME_LANGUAGE);
    return reactionNameDisplay.displayName(cat);
}
function uniqueReactionName(rx,cat,roster) {
    const others=roster.filter(other=>other!==cat);
    rx.nameNewCat(cat,others);
    // A debug squad can exhaust the eight names of a single class.
    if(others.some(other=>other.name===cat.name)) {
        let i=2; while(others.some(other=>other.name===`Stray ${i}`))i++;
        cat.name=`Stray ${i}`;
    }
}
function ensureCampaignReactionNames(run) {
    if (!run) return;
    const rx = createReactionEngine(() => {});
    const leader = {name:run.leaderName,cls:({warrior:'knight',ranger:'archer',mystic:'mage',thief:'rogue',priest:'priest'})[run.leaderId]??'knight'};
    const roster = [leader,...run.roster];
    for(const cat of run.roster)cat.cls=cat.classId;
    if (roster.every(cat=>!cat.name)) rx.assignNames(roster);
    const used = [];
    for (const cat of roster) {
        if (!cat.name || !REACTION_NAMES[cat.cls]?.includes(cat.name)&&!/^Stray(?: \d+)?$/.test(cat.name) || used.some(other => other.name === cat.name)) uniqueReactionName(rx,cat,used);
        used.push(cat);
    }
    run.leaderName = leader.name;
}
function newCampaignReactionCat(run,classId) {
    ensureCampaignReactionNames(run);
    const cat = {classId,cls:classId,hpFrac:1,name:'',reactionNew:true};
    uniqueReactionName(createReactionEngine(() => {}),cat,[{name:run.leaderName},...run.roster]);
    return cat;
}
class LiveReactions {
    constructor(scene) {
        this.scene = scene;
        this.squad = scene.sim.squad;
        this.bar = scene.chainBar;
        this.rx = createReactionEngine(data => this.show(data));
        this.lastStand = false;
        this.previousAlive = 0;
        this.nextCrowdCheck = 0;
        this.nextOverwhelmed = 0;
        this.started = false;
        this.low = new Set();
        this.kills = [];
        this.off = [];
        this.active = null;
        this.speaker = null;
        this.panel = document.createElement('div');
        this.panel.className = 'reaction-rx';
        this.panel.style.display = 'none';
        this.panel.innerHTML = '<div class="reaction-frame"><img alt=""><i class="reaction-stud reaction-s1"></i><i class="reaction-stud reaction-s2"></i><i class="reaction-stud reaction-s3"></i><i class="reaction-stud reaction-s4"></i><i class="reaction-stripe"></i></div><div class="reaction-bubble"><div class="reaction-who"><span class="reaction-name"></span><span class="reaction-cls"></span></div><div class="reaction-line"></div><div class="reaction-timer"></div></div>';
        document.body.append(this.panel);
        const leader = this.squad.leader;
        const run = scene.scene.key === 'Location' && scene.mode !== 'tutorial' ? campaignState.run : null;
        Object.assign(leader,{id:'leader',cls:this.bar.leaderClass});
        if (run) {ensureCampaignReactionNames(run);Object.assign(leader,{name:run.leaderName});}
        const roster = this.roster();
        for (const cat of roster) this.prepare(cat);
        if (!run) this.rx.assignNames(roster);
        const named=[];
        for (const cat of roster) {if (!cat.name || named.some(other=>other.name===cat.name)) uniqueReactionName(this.rx,cat,named);named.push(cat);}
        this.previousAlive=this.alive().length;
        for (const cat of roster) if (cat.hp / cat.maxHp < REACTION_RULES.lowHpThreshold) this.low.add(cat.id);
        const on = (event, handler) => this.off.push(this.squad.bus.on(event,handler));
        on('unitAdded',({unit})=>{this.prepare(unit);uniqueReactionName(this.rx,unit,this.roster());this.trigger('joined',unit);});
        on('damage', event=>{
            const cat = event.kind === 'leader' ? leader : event.kind === 'unit' ? this.find(event.unitId) : null;
            if (!cat || cat.hp <= 0) return;
            if (cat.hp/cat.maxHp < REACTION_RULES.lowHpThreshold && !this.low.has(cat.id)) {this.low.add(cat.id);this.trigger('lowHp',cat);}
        });
        on('unitDown',({unitId})=>{const cat=this.find(unitId);this.trigger('downed',cat);this.trigger('allyDown',this.randomAlive(unitId));});
        on('unitRevived',({unitId})=>{this.trigger('revived',this.find(unitId));this.trigger('allyRevived',this.randomAlive(unitId));});
        on('heal',event=>{const cat=this.find(event.unitId);if(!cat)return;if(cat.hp/cat.maxHp>REACTION_RULES.lowHpThreshold)this.low.delete(cat.id);if(event.amount>=cat.maxHp*.3)this.trigger('healed',cat);});
        on('rejoin',event=>this.trigger('regroup',this.find(event.unitIds?.[0])));
        on('abilityStart',()=>this.trigger('ability',leader));
        on('loot',()=>this.trigger('loot',this.randomAlive()));
        on('buff',()=>this.trigger('buff',this.randomAlive()));
        on('split',event=>{const group=this.squad.groups.find(g=>g.id===event.groupId);this.trigger('tailCut',group?.units[0]);});
        on('enemySpawned',event=>{if(this.isBoss(event.defId)) this.trigger('bossAppear',this.randomAlive());else if(this.isElite(event.defId)) this.trigger('eliteAppear',this.randomAlive());});
        on('enemyDied',event=>{
            if(this.isBoss(event.defId)) this.trigger('bossKilled',this.randomAlive());
            const now = scene.sim.time;
            this.kills = this.kills.filter(time=>now-time<=5);
            this.kills.push(now);
            if(this.kills.length>=15){this.kills.length=0;this.trigger('streak',this.randomAlive());}
        });
        on('exitFound',()=>this.trigger('victory',this.randomAlive()));
        this.pendingRecruits = roster.filter(cat=>cat.reactionNew);
        this.campaignCues = run ? {loot:!!run.reactionLoot,buff:!!run.reactionBuff,healed:roster.filter(cat=>run.roster.some(saved=>saved.name===cat.name&&saved.reactionHealed))} : {loot:false,buff:false,healed:[]};
        if(run){delete run.reactionLoot;delete run.reactionBuff;for(const saved of run.roster){delete saved.reactionHealed;delete saved.reactionNew;}}
        for (const cat of roster) if (cat.reactionNew) cat.reactionNew=false;
        scene.events.on('pause',this.pause,this);
        scene.events.on('resume',this.resume,this);
        scene.events.once('shutdown',()=>this.destroy());
    }
    prepare(cat){if(cat!==this.squad.leader) cat.cls=cat.classId;}
    roster(){return [...new Set([this.squad.leader,...this.squad.chain,...this.squad.groups.flatMap(g=>g.units),...this.squad.fallen])];}
    find(id){return this.roster().find(cat=>cat.id===id);}
    alive(){return this.roster().filter(cat=>cat.hp>0&&cat.mode!=='down'&&!cat.dead);}
    randomAlive(exclude=null){const alive=this.alive().filter(cat=>cat.id!==exclude);return alive[Math.floor(Math.random()*alive.length)];}
    isBoss(id){const def=ENEMY_DEFS[id];return !!(def?.boss||def?.isBoss||/boss/i.test(id));}
    isElite(id){const def=ENEMY_DEFS[id];return !!(def?.elite||def?.isElite||/elite/i.test(id));}
    syncContext(){this.rx.setLanguage(GAME_LANGUAGE);this.rx.setTrance(this.scene.sim.trance.rank.name);}
    trigger(event,cat){this.syncContext();if(cat) return this.rx.trigger(event,cat);return false;}
    show(data){
        this.clearSpeaker();
        this.active = {...data,text:data.text,start:this.rx.time};
        this.panel.style.display='flex';
        this.panel.dataset.trance=data.trance;
        this.panel.dataset.emotion=data.emotion;
        this.panel.style.visibility='hidden';
        this.panel.classList.remove('reaction-out');
        this.panel.style.setProperty('--c',hexColor(HERO_CLASSES[data.cat.cls]?.color ?? 0xffffff));
        const img=this.panel.querySelector('img'); img.src=REACTION_PORTRAITS[data.portrait] ?? REACTION_PORTRAITS[`portraits/${data.cat.cls}_${REACTION_EMOTION_FALLBACK[data.emotion]??'neutral'}.png`];
        this.panel.querySelector('.reaction-frame').classList.toggle('reaction-hurt',data.emotion==='hurt');
        this.panel.querySelector('.reaction-name').textContent=data.name;
        this.panel.querySelector('.reaction-cls').textContent=data.classLabel;
        this.panel.querySelector('.reaction-line').textContent='';
        (/** @type {HTMLElement} */(this.panel.querySelector('.reaction-timer'))).style.width='100%';
        this.position();
    }
    position(){
        if(!this.active) return;
        const cell=this.bar.cells.get(String(this.active.cat.id))?.cell;
        if(!cell){this.panel.style.visibility='hidden';this.clearSpeaker();return;}
        if(this.speaker!==cell){this.clearSpeaker();this.speaker=cell;cell.classList.add('hp-speaking');}
        const rect=cell.getBoundingClientRect(),w=this.panel.offsetWidth,h=this.panel.offsetHeight;
        const center=rect.left+rect.width/2;
        const x=Math.max(8,Math.min(innerWidth-w-8,center-w/2));
        const y=Math.max(12,Math.min(innerHeight-h-8,rect.bottom+15));
        this.panel.style.left=`${x}px`;this.panel.style.top=`${y}px`;
        this.panel.style.setProperty('--ox',`${Math.max(0,Math.min(w,center-x))}px`);
        this.panel.style.visibility='visible';
    }
    update(dt){
        const roster=this.roster();
        for(const cat of roster) if(cat.hp/cat.maxHp>REACTION_RULES.lowHpThreshold) this.low.delete(cat.id);
        this.syncContext();
        this.rx.update(dt);
        if(!this.started){
            this.started=true;
            // The campaign preparation screens have no squad HUD. Deliver their
            // actual event notifications once the location HUD exists, not a speech queue.
            for(const recruit of this.pendingRecruits)this.trigger('joined',recruit);
            for(const cat of this.campaignCues.healed)this.trigger('healed',cat);
            if(this.campaignCues.buff)this.trigger('buff',this.randomAlive());
            if(this.campaignCues.loot)this.trigger('loot',this.randomAlive());
            this.trigger('runStart',this.randomAlive());
            this.pendingRecruits.length=0;
        }
        const aliveCount=this.alive().length;
        if(!this.lastStand&&this.previousAlive>2&&aliveCount===2){this.lastStand=true;this.trigger('lastStand',this.randomAlive());}
        this.previousAlive=aliveCount;
        if(this.rx.time>=this.nextCrowdCheck){
            this.nextCrowdCheck=this.rx.time+.25;
            if(this.rx.time>=this.nextOverwhelmed&&!this.squad.leader.dead){
                const {x,y}=this.squad.leader;let count=0;
                for(const enemy of this.scene.sim.enemies.list)if(!enemy.dead&&(enemy.x-x)**2+(enemy.y-y)**2<=300**2&&++count>=40)break;
                if(count>=40){this.nextOverwhelmed=this.rx.time+20;this.trigger('overwhelmed',this.randomAlive());}
            }
        }
        if(!this.active)return;
        const elapsed=this.rx.time-this.active.start;
        if(elapsed>=this.active.duration+.25){this.hide();return;}
        if(elapsed>=this.active.duration){this.panel.classList.add('reaction-out');this.clearSpeaker();return;}
        const line=this.active.text.slice(0,Math.floor(elapsed*REACTION_RULES.typeSpeed));
        const target=this.panel.querySelector('.reaction-line');if(target.textContent!==line)target.textContent=line;
        (/** @type {HTMLElement} */(this.panel.querySelector('.reaction-timer'))).style.width=`${Math.max(0,1-elapsed/this.active.duration)*100}%`;
        const cell = this.bar.cells.get(String(this.active.cat.id))?.cell;
        if (cell !== this.speaker || this.rx.time >= (this.nextPositionAt ?? 0)) {
            this.nextPositionAt = this.rx.time + 1/20;
            this.position();
        }
    }
    clearSpeaker(){this.speaker?.classList.remove('hp-speaking','reaction-paused');this.speaker=null;}
    hide(){this.clearSpeaker();this.active=null;this.panel.style.display='none';}
    pause(){this.panel.classList.add('reaction-paused');this.bar.el.classList.add('reaction-paused');}
    resume(){this.panel.classList.remove('reaction-paused');this.bar.el.classList.remove('reaction-paused');}
    destroy(){for(const off of this.off)off();this.clearSpeaker();this.panel.remove();this.bar.el.classList.remove('reaction-paused');this.scene.events.off('pause',this.pause,this);this.scene.events.off('resume',this.resume,this);}
}
function installLiveReactions(scene){scene.reactions=new LiveReactions(scene);}
