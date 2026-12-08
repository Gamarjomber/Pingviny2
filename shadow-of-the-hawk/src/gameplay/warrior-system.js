var damageConfig = { critChance: .1, critMult: 1.5 };
// unit — хто б'є: лідерські здібності (воїн, розбійниця) додають шанс криту.
// Чи був крит в останньому rollDamage — читається одразу після кидка, щоб позначити подію damage як крит (анімація crit, червоні цифри).
var LAST_DAMAGE_ROLL_CRIT = false;
function rollDamage(baseDamage, squad, random, unit = null) {
    let r = baseDamage * squad.modifiers.get(`damage`);
    LAST_DAMAGE_ROLL_CRIT = false;
    // Шанс і шкода криту — зі статів класу (data/class-stats.js); без кота — загальні damageConfig.
    if (random.next() < critChanceOf(unit, squad)) { r *= critMultOf(unit) * squad.modifiers.get(`critMult`); LAST_DAMAGE_ROLL_CRIT = true; if (unit) squad.perks?.onCrit?.(unit); }
    return r;
}
var WARRIOR_ID = `warrior`;
var WAVE_ARC = 70 * Math.PI / 180;
function wavePoints(wave, segments = 8) {
    let n = Math.cos(wave.dir), r = Math.sin(wave.dir), i = wave.length, a = [];
    for (let o = 0; o <= segments; o++) {
        let s = -WAVE_ARC + 2 * WAVE_ARC * o / segments, c = i * Math.cos(s) - i, l = i * Math.sin(s);
        a.push({ x: wave.x + c * n - l * r, y: wave.y + c * r + l * n });
    }
    return a;
}
function waveHitsCircle(wave, x, y, radius) {
    let i = wavePoints(wave), a = radius + wave.halfWidth;
    for (let e = 1; e < i.length; e++) {
        let r = i[e - 1], o = i[e], s = o.x - r.x, c = o.y - r.y, l = Math.max(0, Math.min(1, ((x - r.x) * s + (y - r.y) * c) / (s * s + c * c || 1)));
        if (Math.hypot(x - (r.x + s * l), y - (r.y + c * l)) <= a)
            return true;
    }
    return false;
}
var LEADER_ABILITIES = Object.freeze({
    knight:{cd:18,range:110}, warrior:{cd:12,range:92}, swordsman:{cd:13,range:75}, rogue:{cd:12,range:65}, archer:{cd:15,range:140}, mage:{cd:16,range:135}, priest:{cd:18,range:90}, gunner:{cd:14,range:190}, bard:{cd:17,range:100}
});
// RC32: leader-only movement arts. Independent of detached class fields.
var PATH_ARTS = Object.freeze({warrior:{time:3,step:12,cap:24,r:38,damage:40},swordsman:{time:2,step:12,cap:24,r:44,damage:54},archer:{time:4,step:32,cap:7,r:32,damage:18,life:6},mage:{time:3,step:24,cap:9,r:52,damage:30,life:4}});
var WarriorSystem = class {
    commandArt = null;
    leaderVisual = null;
    recentPath = [];
    pathArt = null;
    pathEffects = [];
    /** @type {any} лідерські здібності не-лицарів (gameplay/leader-arts.js) */
    arts = null;

    squad;
    enemies;
    bus;
    rng;
    id = `warrior`;
    enabled = true;
    abilityTimeLeft = 0;
    abilityCooldownLeft = 0;
    abilityHeld = false;
    skills = null;
    slashCd = 0;
    auraPulseLeft = 0;
    sweeps = [];
    waves = [];
    constructor(squad, enemies, eventBus, random) {
        this.squad = squad;
        this.enemies = enemies;
        this.bus = eventBus;
        this.rng = random;
        this.arts = new LeaderArts(this);
        this.bus.on('rejoin', e=>{if(!e.autoRecall)this.rescue(e.unitIds);});
        this.bus.on('unitRevived', e=>this.rescue([e.unitId]));
        this.bus.on('gameOver', ()=>this.clearEffects());
        // Visual state only: follows successful F events, never alters combat.
        this.bus.on('abilityStart', e=>{
            if(!rosterKeys.has(e.classId))return;
            const owner=this.squad.leader;
            this.leaderVisual={owner,cls:e.classId,age:0,duration:e.classId==='knight'?this.abilityTimeLeft:(this.arts?.cur?.left??this.pathArt?.def.time??this.commandArt?.left??0),placedAt:-100,placedAim:owner.heading,firedAt:-100,castAt:0,castAim:owner.heading};
        });
        this.bus.on('abilityEnd',e=>{const v=this.leaderVisual;if(v&&v.cls===e.classId&&['rogue','archer','gunner','mage','priest','bard','swordsman'].includes(v.cls))v.duration=v.age;});
    }
    get abilityActive() {
        return this.enabled && (this.abilityTimeLeft > 0 || !!this.pathArt || !!this.commandArt || !!this.arts?.cur);
    }
    setEnabled(enabled) {
        enabled !== this.enabled && (this.enabled = enabled, enabled || this.clearEffects());
    }
    update(dt, input) {
        const v=this.leaderVisual;
        if(v){v.age+=dt;if(v.age>=v.duration+(v.cls==='swordsman'?.52:.32)||v.owner!==this.squad.leader||v.cls!==this.leaderClass||!this.enabled||v.owner.dead)this.leaderVisual=null;}
        for (const fx of this.sweeps)
            fx.life -= dt;
        this.sweeps = this.sweeps.filter(fx => fx.life > 0);
        if(!this.enabled || this.squad.leader.dead){this.pathArt=null;this.pathEffects=[];this.endCommand();this.arts?.clear();if(this.abilityTimeLeft>0){this.abilityTimeLeft=0;this.clearAbilityEffects();}}
        // Paladin buffs belong to the knight, not to a replacement leader.
        if(this.abilityTimeLeft>0 && this.leaderClass!=='knight'){this.abilityTimeLeft=0;this.clearAbilityEffects();}
        this.enabled && !this.squad.leader.dead && (this.slashCd -= dt*this.squad.tranceTempo().basic, this.abilityCooldownLeft = Math.max(0, this.abilityCooldownLeft - dt*this.squad.tranceTempo().leader), this.updateAbility(dt, input), this.updateAnimatedSlash(dt));
    }
    leaderArtPose() {
        const v=this.leaderVisual,h=this.squad.leader;
        if(!v||v.owner!==h||v.cls!==this.leaderClass||h.dead||!this.enabled)return null;
        let frame=0;
        if(v.cls==='warrior')return null; // native run, then ordinary gait; never legacy leader art
        if(v.cls==='knight') {
            const guarding=v.age<v.duration && this.abilityTimeLeft>0;
            frame=guarding?Math.min(6,Math.floor(v.age/.075)):Math.max(0,5-Math.floor(Math.max(0,v.age-v.duration)/.055));
            // Distance-driven shield-bearing walk, never repeat the mace attack.
            return {frame,aim:h.heading,art:'leader_',guardWalk:guarding && h.speed>5 && v.age>=.225};
        }
        // Visual-only short action poses; movement itself is never paused.
        // Short cast animation at F activation and at actual field placement or rescue.
        if(['mage','priest','bard'].includes(v.cls)){
            const since=v.age-v.castAt;
            if(since<0||since>=.30)return null;
            frame=since<.15?2:3;
            return {frame,aim:v.cls==='mage'?v.castAim:h.heading,art:'leader_'};
        }
        if(v.cls==='rogue'){
            if(v.age>=v.duration || v.age>.42)return null;
            frame=v.age<.16?2:3;
            return {frame,aim:h.heading,art:'leader_'};
        }
        if(v.cls==='archer'){
            const since=v.age-v.placedAt;
            if(since>=0&&since<.25)frame=since<.12?2:3;
            else if(v.age<.09&&v.age<v.duration)frame=0;
            else return null;
            return {frame,aim:since>=0?v.placedAim:h.heading,art:'leader_'};
        }
        if(v.cls==='gunner'){
            const since=v.age-v.firedAt;
            if(since>=0&&since<.32)frame=since<.15?2:3;
            else if(v.age>=v.duration)return null;
            else if(v.age<.08)frame=0;
            else if(this.commandArt?.charge>0||(this.arts?.cur?.cls==='gunner'&&!this.arts.cur.fired))frame=1;
            else return null;
            return {frame,aim:since>=0?v.firedAim??h.heading:h.heading,art:'leader_'};
        }
        if(v.age>=v.duration){
            const recovery=v.age-v.duration;
            frame=v.cls==='swordsman'&&recovery<.19?2:3;
        }else if(v.age<.09)frame=0;
        else if(v.cls==='swordsman')frame=1;
        else if(v.age<.22)frame=1;
        else frame=v.cls==='warrior'&&h.speed<this.squad.cfg.leaderSpeed*.8?1:2;
        return {frame,aim:h.heading,art:'leader_'};
    }
    get leaderClass() { return this.squad.leader.classId || 'knight'; }
    get abilityDefinition() { return LEADER_ABILITIES[this.leaderClass] ?? LEADER_ABILITIES.warrior; }
    get abilityCooldown() { return (this.leaderClass === 'knight' ? this.squad.cfg.warriorAbilityCooldown : this.abilityDefinition.cd)*Math.max(.7,1-masteryValue(this.squad.leader,'leaderCd')); }
    updateAbility(dt, input) {
        const q=this.squad, cfg=q.cfg, h=q.leader;
        if(this.leaderClass==='rogue') this.recordPath(dt);
        else if(this.recentPath.length) {this.recentPath=[];this.pathOwner=null;this.pathClass=null;}
        const pressed=!!input.ability && !this.abilityHeld; this.abilityHeld=!!input.ability;
        if (pressed && this.abilityCooldownLeft<=0 && this.abilityTimeLeft<=0 && !this.pathArt && !this.commandArt && !this.arts.cur) {
            if (this.leaderClass==='knight') {
                this.abilityTimeLeft=this.squad.perks?.fDuration(cfg.warriorAbilityDuration)??cfg.warriorAbilityDuration; this.auraPulseLeft=0; this.abilityCooldownLeft=this.abilityCooldown*(this.squad.perks?.fCooldownMult()??1);
                this.bus.emit('abilityStart',{x:h.x,y:h.y,classId:this.leaderClass});
            } else if (this.arts.start(this.leaderClass)) {
                // Нові лідерські здібності (gameplay/leader-arts.js). Старі PATH_ARTS/castLeader більше не викликаються.
                this.abilityCooldownLeft=this.abilityCooldown;
                this.bus.emit('abilityStart',{x:h.x,y:h.y,classId:this.leaderClass});
            }
        }
        this.updatePathArt(dt);
        this.updateCommand(dt, input);
        this.arts.update(dt);
        if (this.abilityTimeLeft<=0) return;
        this.abilityTimeLeft=Math.max(0,this.abilityTimeLeft-dt);
        if (!this.abilityTimeLeft) {this.clearAbilityEffects();this.bus.emit('abilityEnd',{x:h.x,y:h.y,classId:'knight'});return;}
        q.abilitySpeed=LEGACY_COMBAT.paladinAura?100:0;
        q.modifiers.set(WARRIOR_ID,'damage',this.squad.perks?.fTeamDamage(cfg.warriorTeamDamageMult)??cfg.warriorTeamDamageMult);
        q.modifiers.set(WARRIOR_ID,'critMult',cfg.warriorTeamCritMult);
        q.frontGuardHalfArc=Math.min(180,cfg.warriorShieldHalfArcDeg*masteryMultiplier(h,'guardArc'))*Math.PI/180;
        // Старе: сповільнення ворогів довкола й удар щитом — лише з LEGACY_COMBAT.paladinAura.
        if(!LEGACY_COMBAT.paladinAura)return;
        this.auraPulseLeft-=dt;if(this.auraPulseLeft>1e-9)return;this.auraPulseLeft=.1;
        let affected=0;
        this.enemies.grid.query(h.x,h.y,cfg.warriorSlowRadius+12,index=>{
            const e=this.enemies.list[index];
            if(!e||e.dead||Math.hypot(e.x-h.x,e.y-h.y)>cfg.warriorSlowRadius+ENEMY_DEFS[e.defId].radius||!this.enemies.lineClear(h.x,h.y,e.x,e.y))return;
            this.enemies.slow(e,cfg.warriorSlowMult,.16);
            const a=Math.atan2(e.y-h.y,e.x-h.x);if(Math.hypot(e.x-h.x,e.y-h.y)<=44&&Math.abs(wrapAngle(a-h.heading))<1.25&&this.enemies.clock>=(e.leaderBashReady??0)){e.leaderBashReady=this.enemies.clock+.7;this.skills.hit(h,e,20,345);this.skills.control(e,.25,.9,true,110,h);if(this.enemies.clock>=(h.leaderBashVisualReady??0)){h.leaderBashVisualReady=this.enemies.clock+.45;this.skills.fx(h,'shield',h.x,h.y,38,e.x,e.y,.55);}}
            affected++;
        });
        if(affected)this.bus.emit('abilityUseful',{count:affected,x:h.x,y:h.y,classId:'knight'});
    }
    startPathArt() {
        const h=this.squad.leader, cls=this.leaderClass, base=PATH_ARTS[cls], def={...base,time:base.time+masteryValue(h,'pathTime'),r:base.r*masteryMultiplier(h,'pathRadius'),damage:base.damage*masteryMultiplier(h,'damage')};
        this.pathArt={cls,owner:h,def,left:def.time,last:{x:h.x,y:h.y},points:[{x:h.x,y:h.y}],hit:new Set(),credited:false};
        if(cls==='mage'){this.skills.fx(h,'inferno',h.x,h.y,52);this.pathStrike(this.pathArt,h);}
    }
    pathHit(art,p,e) {
        if(e.dead || art.hit.has(e.id) || art.hit.size>=24) return false;
        art.hit.add(e.id);
        const {cls,def,owner}=art;
        this.enemies.hurt(e,rollDamage(def.damage,this.squad,this.rng,owner),p.x,p.y,cls==='warrior'?230:cls==='swordsman'?100:cls==='mage'?155:0,'leaderArt',{id:owner.id,x:p.x,y:p.y,detached:false,classId:cls},LAST_DAMAGE_ROLL_CRIT);
        if(cls==='archer'&&!e.dead)this.enemies.slow(e,.18,3.6);
        if(cls==='mage'&&!e.dead)this.enemies.burn(e);
        if(['warrior','swordsman','mage'].includes(cls)&&!e.dead)this.skills.control(e,.55,.8,true);
        if(!art.credited){art.credited=true;this.skills.lightSustain(owner);this.bus.emit('abilityUseful',{count:1,x:p.x,y:p.y,classId:cls});}
        return true;
    }
    pathStrike(art,p) {
        let hits=0;
        for(const e of this.skills.targets(p.x,p.y,art.def.r,12)) if(this.pathHit(art,p,e))hits++;
        return hits;
    }
    rangedPathPoint(h,art,p,prev) {
        const range=LEADER_ABILITIES[art.cls].range*masteryMultiplier(h,'range');
        const valid=(x,y)=>Math.hypot(x-h.x,y-h.y)>=32&&Math.hypot(x-h.x,y-h.y)<=range&&x>=3&&y>=3&&x<=this.squad.world.width-3&&y<=this.squad.world.height-3&&this.enemies.lineClear(h.x,h.y,x,y)&&!solidContact(this.squad.world.solids,x,y,3);
        const target=this.skills.combat.selectTargets(h,range,24).find(e=>valid(e.x,e.y)&&!this.pathEffects.some(f=>f.art===art&&Math.hypot(f.x-e.x,f.y-e.y)<16));
        if(target)return {x:target.x,y:target.y};
        const angle=Math.atan2(p.y-prev.y,p.x-prev.x),distance=Math.min(range,art.cls==='archer'?64:72);
        for(const d of [distance,distance*.75,distance*.5])for(const delta of [0,-.6,.6]){
            const x=h.x+Math.cos(angle+delta)*d,y=h.y+Math.sin(angle+delta)*d;
            if(valid(x,y))return {x,y};
        }
        return null;
    }
    updatePathArt(dt) {
        const h=this.squad.leader,a=this.pathArt;
        if(a && (a.owner!==h||a.cls!==this.leaderClass)){this.pathArt=null;this.pathEffects=[];return;}
        if(a){
            a.left-=dt;
            const d=Math.hypot(h.x-a.last.x,h.y-a.last.y);
            // Sample travelled ground only. Never create a segment across a wall or teleport.
            if(d>180 || !this.enemies.lineClear(a.last.x,a.last.y,h.x,h.y)){a.last={x:h.x,y:h.y};a.breakNext=true;}
            else if(d>=a.def.step && a.points.length<a.def.cap){
                const p={x:h.x,y:h.y,breakBefore:!!a.breakNext};a.breakNext=false;const prev=a.last;a.last=p;a.points.push(p);
                if(a.cls==='warrior' && h.speed>=this.squad.cfg.leaderSpeed*.8){
                    if(this.pathStrike(a,p)){this.skills.fx(h,'warriorSpin',p.x,p.y,38,p.x+Math.cos(h.heading),p.y+Math.sin(h.heading),.55);h.skillPose=.24;}
                }else if(a.cls==='archer'||a.cls==='mage'){
                    const remote=this.rangedPathPoint(h,a,p,prev);
                    if(remote){
                        this.pathEffects.push({art:a,...remote,life:a.def.life,probe:0});
                        this.skills.fx(h,a.cls==='archer'?'snare':'inferno',remote.x,remote.y,a.def.r,remote.x,remote.y,.9);
                        const v=this.leaderVisual, aim=Math.atan2(remote.y-h.y,remote.x-h.x);
                        if(a.cls==='archer'&&v?.cls==='archer'){v.placedAt=v.age;v.placedAim=aim;}
                        if(a.cls==='mage'&&v?.cls==='mage'&&v.age-v.castAt>=.30){v.castAt=v.age;v.castAim=aim;}
                    }
                }
            }
            if(a.left<=0){
                if(a.cls==='swordsman'){
                    if(this.leaderVisual?.cls==='swordsman')this.leaderVisual.duration=this.leaderVisual.age;
                    for(let i=1;i<a.points.length;i++){const p=a.points[i],prev=a.points[i-1];
                        if(p.breakBefore || !this.enemies.lineClear(prev.x,prev.y,p.x,p.y))continue;
                        this.pathStrike(a,p);if(i%3===0||i===a.points.length-1)this.skills.fx(h,'pathSlash',prev.x,prev.y,36,p.x,p.y,.65);}
                    this.pathStrike(a,h);this.skills.fx(h,'samuraiF',h.x,h.y,45,h.x+Math.cos(h.heading),h.y+Math.sin(h.heading),.7);h.skillPose=.35;
                }
                this.pathArt=null;this.bus.emit('abilityEnd',{x:h.x,y:h.y,classId:a.cls});
            }
        }
        for(const p of this.pathEffects){
            if(p.art.owner!==h || p.art.cls!==this.leaderClass){p.life=0;continue;}
            p.life-=dt;p.probe-=dt;
            if(p.life<=0||p.probe>0)continue;p.probe=.12;
            if(this.pathStrike(p.art,p)&&p.art.cls==='archer'){p.life=0;this.skills.fx(h,'impact',p.x,p.y,19,p.x,p.y,.22);}
        }
        this.pathEffects=this.pathEffects.filter(p=>p.life>0 && p.art.owner===h && p.art.cls===this.leaderClass);
    }
    recordPath(dt) {
        const h=this.squad.leader;
        if(this.pathOwner!==h || this.pathClass!==h.classId){this.recentPath=[];this.pathOwner=h;this.pathClass=h.classId;}
        for(const p of this.recentPath)p.age+=dt;
        this.recentPath=this.recentPath.filter(p=>p.age<2.5);
        const last=this.recentPath.at(-1);
        const d=last?Math.hypot(h.x-last.x,h.y-last.y):Infinity;
        if(d<10)return;
        if(last && (d>180 || !this.enemies.lineClear(last.x,last.y,h.x,h.y))) this.recentPath=[];
        this.recentPath.push({x:h.x,y:h.y,age:0});
        if(this.recentPath.length>32)this.recentPath.shift();
    }
    castLeader() {
        const h=this.squad.leader, cls=this.leaderClass, k=this.skills;
        if(!k)return false;
        const a={cls,owner:h,left:0,credited:false,used:new Set()};
        if(cls==='rogue'){
            a.left=3+masteryValue(h,'commandTime'); a.x=h.x;a.y=h.y;a.points=this.recentPath.slice().reverse();a.index=0;a.targets=new Set();
            for(const e of k.targets(h.x,h.y,85,24)){
                if(e.targetUnitId!==null || e.state!=='chase')continue;
                a.targets.add(e);e.decoy=a;if(a.targets.size>=8+masteryExtra(h,'decoys'))break;
            }
            if(!a.targets.size)return false;
            a.lastSeen={x:h.x,y:h.y,concealed:true};this.squad.concealment=a;
        }else if(cls==='priest'){
            if(!this.squad.groups.some(g=>g.units.length) && !this.squad.fallen.length && !k.allies(h.x,h.y,90).some(u=>u.hp<u.maxHp*.8))return false;
            a.left=6+masteryValue(h,'commandTime');
            const patients=k.allies(h.x,h.y,90).filter(u=>u.hp<u.maxHp);k.healArea(h.x,h.y,90,34*masteryMultiplier(h,'healing'),h);if(patients.length)this.creditCommand(a,patients.length);k.fx(h,'holy',h.x,h.y,90);for(const u of k.allies(h.x,h.y,90)){k.ward(u,20);k.fx(h,'holyPillar',u.x,u.y,22);}
        }else if(cls==='gunner'){
            a.left=3;a.charge=.35;a.angle=h.heading;
        }else if(cls==='bard'){
            a.left=5+masteryValue(h,'commandTime');a.eligible=new Set(k.allies(h.x,h.y,100).filter(u=>u!==h));
            if(!a.eligible.size)return false;
            k.concert=a;k.rally(h.x,h.y,100,5);k.fx(h,'song',h.x,h.y,100);for(const u of a.eligible)k.fx(h,'bardBurst',u.x,u.y,22);
        }else return false;
        this.commandArt=a;return true;
    }
    creditCommand(a,count=1) {
        if(a.credited||count<=0)return;
        a.credited=true;this.skills.lightSustain(a.owner);this.bus.emit('abilityUseful',{count,x:a.owner.x,y:a.owner.y,classId:a.cls});
    }
    rescue(ids) {
        const a=this.commandArt,h=this.squad.leader;
        if(!a || a.cls!=='priest'||a.owner!==h||h.classId!=='priest'||h.dead||a.left<=0)return;
        for(const id of ids){
            const u=this.squad.chain.find(u=>u.id===id);
            if(!u||u.hp<=0||a.used.has(u))continue;
            a.used.add(u);const before=u.hp;const v=this.leaderVisual;if(v?.cls==='priest'&&v.age-v.castAt>=.30)v.castAt=v.age;
            this.squad.healUnit(u,Math.min(26,u.maxHp*.3)*masteryMultiplier(h,'rescueHeal'),h);
            u.fieldShield=Math.max(u.fieldShield??0,12*masteryMultiplier(h,'ward'));u.fieldShieldTime=Math.max(u.fieldShieldTime??0,3);
            this.skills.fx(h,'holy',u.x,u.y,15,u.x,u.y,.45);
            if(u.hp>before)this.creditCommand(a);
        }
    }
    endCommand() {
        const a=this.commandArt;if(!a)return;
        a.left=0;
        if(a.targets)for(const e of a.targets)if(e.decoy===a)e.decoy=null;
        if(this.squad.concealment===a)this.squad.concealment=null;
        if(this.skills?.concert===a)this.skills.concert=null;
        this.commandArt=null;
        this.bus.emit('abilityEnd',{x:a.owner.x,y:a.owner.y,classId:a.cls});
    }
    updateCommand(dt,input) {
        const a=this.commandArt,h=this.squad.leader,k=this.skills;
        if(!a)return;
        if(a.owner!==h||a.cls!==this.leaderClass||h.dead){this.endCommand();return;}
        a.left-=dt;
        if(a.left<=0){this.endCommand();return;}
        if(a.cls==='rogue'){
            let travel=55*dt;
            while(travel>0&&a.index<a.points.length){
                const p=a.points[a.index],d=Math.hypot(p.x-a.x,p.y-a.y);
                if(!this.enemies.lineClear(a.x,a.y,p.x,p.y)){a.index=a.points.length;break;}
                if(d<=travel){a.x=p.x;a.y=p.y;a.index++;travel-=d;}
                else{a.x+=(p.x-a.x)*travel/d;a.y+=(p.y-a.y)*travel/d;travel=0;}
            }
            if(Math.hypot(h.x-a.x,h.y-a.y)>35 && [...a.targets].some(e=>!e.dead&&e.decoy===a&&e.state==='chase'))this.creditCommand(a);
        }else if(a.cls==='gunner'){
            a.angle=h.heading;
            a.charge+=dt;
            if(a.charge>=.6){
                const nx=Math.cos(a.angle),ny=Math.sin(a.angle),range=190;
                const targets=k.targets(h.x,h.y,range,64).map(e=>({e,d:(e.x-h.x)*nx+(e.y-h.y)*ny,side:Math.abs((e.x-h.x)*ny-(e.y-h.y)*nx)})).filter(t=>t.d>=0&&t.d<=range&&t.side<=14).sort((a,b)=>a.d-b.d||a.e.id-b.e.id).slice(0,10+masteryExtra(h,'targets'));
                if(this.leaderVisual?.cls==='gunner'){this.leaderVisual.firedAt=this.leaderVisual.age;this.leaderVisual.firedAim=a.angle;}
                h.recoilLeft=.11;h.recoilAim=a.angle;
                this.bus.emit('weaponRelease',{classId:'gunner',unitId:h.id,x:h.x,y:h.y,heavy:true});
                for(const {e} of targets){if(!this.enemies.lineClear(h.x,h.y,e.x,e.y))continue;k.hit(h,e,85,320);k.control(e,.45,.8,true);k.fx(h,'rifleHit',h.x,h.y,24,e.x,e.y,.65);}
                let distance=range;for(let d=4;d<=range;d+=4)if(!this.enemies.lineClear(h.x,h.y,h.x+nx*d,h.y+ny*d)){distance=d-4;break;}
                k.fx(h,'shot',h.x,h.y,8,h.x+nx*distance,h.y+ny*distance,.4);h.skillPose=.36;
                this.creditCommand(a,targets.length);this.endCommand();
            }
        }else if(a.cls==='bard'&&a.used.size>0){this.creditCommand(a,a.used.size);}
    }
    clearAbilityEffects() {
        this.squad.abilitySpeed = 0;
        this.squad.modifiers.clear(WARRIOR_ID);
        this.squad.frontGuardHalfArc = 0;
    }
    slashRange(hero = this.squad.leader) {
        const cfg = this.squad.cfg;
        return Math.min(cfg.warriorWaveRange, Math.max(26, cfg.warriorWaveLength)) * meleeReachScale('warrior') * masteryMultiplier(hero, 'range');
    }
    updateAnimatedSlash(dt) {
        const hero=this.squad.leader;
        if(hero.classId!=='warrior'){this.updateSlash(dt);return;}
        const boost=this.arts?.selfMult(hero)??{range:1,damage:1};
        // Стати воїна (дев-панель ' → «Стати класів») масштабують окремі числа удару лідера-воїна (cfg.warriorWave*).
        const st=classStats('warrior'),base=CLASS_BASE_STATS.warrior,statRate=st.attackSpeed/base.attackSpeed;
        const dmgMult=masteryMultiplier(hero,'damage')*(1+st.damage/100)*(this.squad.passives?.statMult(hero).damage??1)*st.attack/base.attack;
        const cfg=this.squad.cfg,range=this.slashRange(hero)*boost.range*st.range/base.range,interval=cfg.warriorWaveInterval/masteryMultiplier(hero,'rate')/statRate/(this.squad.passives?.statMult(hero).rate??1);
        if(this.skills?.reserveCast(hero)&&!basicCycles.has(hero))return;
        // update() already decremented slashCd. The common timeline owns the contact clock.
        this.slashCd=advanceBasicCycle(hero,this.slashCd+dt,dt,interval,
            lead=>this.skills?.reserveCast(hero)?null:this.skills?.combat.preparationTarget(hero,range,lead,true),
            ()=>this.squad.passives?.warriorWave(hero,cfg.warriorWaveDamage*dmgMult*boost.damage)?interval:(this.arts?.cur?.cls==='warrior'?this.arts.slam(hero,range,cfg.warriorWaveDamage*dmgMult*boost.damage):this.sweep(hero,range,cfg.warriorWaveDamage*dmgMult*boost.damage,cfg.warriorWaveKnockback,5+masteryExtra(hero,'targets')))?interval:0);
    }
    updateSlash(dt) {
        this.waves = [];
        if (this.squad.leader.classId && this.squad.leader.classId !== `warrior`) return;
        const { squad: q } = this, cfg = q.cfg, hero = q.leader;
        const range = this.slashRange(hero);
        if(this.slashCd>0){
            if(this.slashCd<=.26 && this.skills && hero.classId==='warrior')heroWarriorWindup(hero,this.slashCd,(this.squad.tactical?this.skills.combat.selectTargets(hero,range,1):this.skills.targets(hero.x,hero.y,range,1))[0]);
            return;
        }
        if (this.sweep(hero, range, cfg.warriorWaveDamage*masteryMultiplier(hero,'damage'), cfg.warriorWaveKnockback, 5+masteryExtra(hero,'targets')))
            this.slashCd = cfg.warriorWaveInterval/masteryMultiplier(hero,'rate');
    }
    sweep(hero, range, damage, knockback, maxTargets) {
        if (hero !== this.squad.leader)
            return false;
        const list = this.enemies.list, candidates = [];
        this.enemies.grid.query(hero.x, hero.y, range + 12, index => {
            const m = list[index];
            if (!m || m.dead)
                return;
            const d = Math.hypot(m.x - hero.x, m.y - hero.y);
            if (d <= range + ENEMY_DEFS[m.defId].radius && this.enemies.lineClear(hero.x, hero.y, m.x, m.y))
                candidates.push({ m, d });
        });
        candidates.sort((a, b) => a.d - b.d || a.m.id - b.m.id);
        if(this.squad.tactical){const order=this.squad.commandTargets(hero,candidates.map(c=>c.m),candidates.length);candidates.sort((a,b)=>order.indexOf(a.m)-order.indexOf(b.m));}
        if (!candidates.length)
            return false;
        const angle = Math.atan2(candidates[0].m.y - hero.y, candidates[0].m.x - hero.x);
        contactAim(hero,angle);
        let hits = 0, damageDealt=0;
        for (const { m, d } of candidates) {
            const offset = Math.abs(wrapAngle(Math.atan2(m.y - hero.y, m.x - hero.x) - angle));
            if (offset > WAVE_ARC + Math.asin(Math.min(1, ENEMY_DEFS[m.defId].radius / Math.max(d, .001))))
                continue;
            const sweepDamage=rollDamage(damage * ((hero.skillRally ?? 0) > 0 ? 1.22 : 1), this.squad, this.rng, hero);
            damageDealt+=this.enemies.hurt(m, sweepDamage, hero.x, hero.y, knockback, `sweep`, attackOrigin(hero), LAST_DAMAGE_ROLL_CRIT)??0;
            this.skills?.innate(hero,m);
            if (++hits >= maxTargets)
                break;
        }
        this.skills?.meleeSustain(hero,damageDealt);
        playHeroAttackArt(hero,angle);
        this.sweeps.push({ x: hero.x, y: hero.y, dir: angle, range, life: .24 });
        this.bus.emit(`sweepHit`, { count: hits, x: hero.x, y: hero.y, classId:hero.classId, unitId:hero.id, angle });
        return true;
    }
    moveWaves(dt) {
        let { squad: t } = this, n = t.cfg, r = this.enemies.list;
        for (let i of this.waves) {
            let a = n.warriorWaveSpeed * dt;
            if (i.x += Math.cos(i.dir) * a, i.y += Math.sin(i.dir) * a, i.traveled += a, i.traveled >= i.range || solidContact(t.world.solids, i.x, i.y, 2)) {
                i.dead = true;
                continue;
            }
            let o = i.x - Math.cos(i.dir) * i.length, s = i.y - Math.sin(i.dir) * i.length;
            this.enemies.grid.query(o, s, i.length + i.halfWidth + 12, e => {
                let a = r[e];
                a.dead || i.hit.has(a.id) || waveHitsCircle(i, a.x, a.y, ENEMY_DEFS[a.defId].radius) && (i.hit.add(a.id), this.enemies.hurt(a, rollDamage(i.damage, t, this.rng), i.x, i.y, n.warriorWaveKnockback, undefined, undefined, LAST_DAMAGE_ROLL_CRIT));
            });
        }
        this.waves.some(e => e.dead) && (this.waves = this.waves.filter(e => !e.dead));
    }
    clearEffects() {
        this.leaderVisual=null;
        let e = this.abilityTimeLeft > 0;
        this.abilityTimeLeft = 0;
        this.pathArt=null;this.pathEffects=[];this.endCommand();this.arts?.clear();
        this.clearAbilityEffects();
        this.waves = [];
        this.sweeps = [];
        if(e)this.bus.emit('abilityEnd',{x:this.squad.leader.x,y:this.squad.leader.y,classId:'knight'});
    }
};
