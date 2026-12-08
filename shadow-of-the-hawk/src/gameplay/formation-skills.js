// RC23: tactical class abilities. Movement and transfers stay owned by Squad.
// No extra player buttons: the player chooses casts through formation, speed and exposure.
// Старі механіки бою з тестових версій. У грі лишаються лише АА, пасивки класів, здібності лідера (F)
// і бафи з карток — усе інше тут вимкнено. Код, числа й анімації лишаються (старі тести вмикають прапорці в себе).
// classSkills — автоматичні навички класів (каст за перезарядкою від місця в загоні, вроджені ефекти, навичка при підбиранні);
// sustain — самолікування від влучань; catalysts — комбо-каталізатори на ворогах; crossfire — +20% перехресного вогню;
// trance — бонуси темпу Battle Trance; рахунок, ранг і HUD працюють окремо; paladinAura — у F паладина розгін, сповільнення й удар щитом.
var LEGACY_COMBAT = {classSkills:false, sustain:false, catalysts:false, crossfire:false, trance:false, paladinAura:false};
var CLASS_SKILLS = Object.freeze({
    knight: { cd: 7, range: 38, zone: 'front' },
    warrior: { cd: 6, range: 38, zone: 'front' },
    swordsman: { cd: 7, range: 65, zone: 'front' },
    rogue: { cd: 6, range: 48, zone: 'rear' },
    archer: { cd: 8, range: 100, zone: 'rear' },
    mage: { cd: 8, range: 105, zone: 'rear' },
    priest: { cd: 8, range: 90, zone: 'middle' },
    gunner: { cd: 7, range: 155, zone: 'rear' },
    bard: { cd: 9, range: 90, zone: 'middle' }
});
// RC35: class role effects are data, not positional damage multipliers.
// Each effect has a finite radius, target cap and independent control immunity window.
var ROLE_ARTS = Object.freeze({
    knight:    {innate:'selfGuard',leader:'guardLine',guard:'leaderGuard',front:'shock',middle:'cover',rear:'rearWard',pickup:'cover'},
    warrior:   {innate:'stagger',leader:'shock',guard:'repel',front:'shock',middle:'rupture',rear:'rearWard',pickup:'repel'},
    swordsman: {innate:'interrupt',leader:'intercept',guard:'intercept',front:'intercept',middle:'rupture',rear:'rearWard',pickup:'intercept'},
    rogue:     {innate:'cripple',leader:'smoke',guard:'smoke',front:'rupture',middle:'cripple',rear:'smoke',pickup:'smoke'},
    archer:    {innate:'pin',leader:'pinWave',guard:'pinWave',front:'pinWave',middle:'focus',rear:'pinWave',pickup:'pinWave'},
    mage:      {innate:'ignite',leader:'embers',guard:'embers',front:'embers',middle:'kindle',rear:'embers',pickup:'embers'},
    priest:    {innate:'bless',leader:'cover',guard:'leaderGuard',front:'cover',middle:'mend',rear:'cover',pickup:'mend'},
    gunner:    {innate:'pin',leader:'lineShock',guard:'lineShock',front:'lineShock',middle:'focus',rear:'lineShock',pickup:'lineShock'},
    bard:      {innate:'tempo',leader:'tempo',guard:'tempo',front:'tempo',middle:'chorus',rear:'chorus',pickup:'chorus'}
});
// Ranged skills acquire targets at their full class range; support remains ally-centered.
// Лікування жриці (було 3/10/16 — загін майже не втрачав ХП): тік святого поля, каст у фігурі, каст у ланцюжку.
var PRIEST_HEAL = ({fieldTick:1, holdCast:5, chainCast:7});
var RANGED_CLASS_IDS = new Set(['archer','mage','priest','gunner','bard']);
// Увесь контроль ворогів (оглушення, сповільнення, знерухомлення) — удвічі довший (рішення власника, 0.84.x).
var FORMATION_CC_MULT = 2;
var LIGHT_SUSTAIN_HP = ({archer:3,gunner:3,bard:3});
function tacticalRole(squad,u) {
    if(u===squad.leader)return 'leader';
    const p=formationSlot(squad,u);return p.guard?'guard':p.zone;
}
function formationSlot(squad, unit) {
    if(unit===squad.leader && unit.classId) return {slot:0,zone:`front`,guard:false,next:squad.chain[0]??null,prev:null};
    const index = squad.chain.indexOf(unit), count = squad.chain.length;
    if(unit.mode==='travel')return {slot:unit.cutSlot??1,zone:'rear',guard:false,next:null,prev:null};
    if (index < 0) return {slot: 0, zone: unit.mode === 'hold' ? 'hold' : 'none', guard: false, next: null, prev: null};
    // Midpoints partition the living followers into thirds; for 6 cats: 2/2/2.
    const zone = index === 0 ? 'front' : ['front','middle','rear'][Math.min(2, Math.floor((index + .5) * 3 / count))];
    return {slot: index + 1, zone, guard: index === 0, next: squad.chain[index + 1] ?? null, prev: squad.chain[index - 1] ?? null};
}
function formationStats(squad, unit) {
    // Без бонусів за позицію в загоні (передня/середня/задня зона, охоронець) і за швидкість руху — їх прибрано.
    // Стати змінюють лише: стати класу, бафи-картки, пасивки, здібності лідера й модифікатори загону.
    const position = formationSlot(squad, unit), detached = position.zone === 'hold', preferred = false, fast = false, slow = false;
    let damage = 1, rate = 1, range = 1, healing = 1;
    // Копії мага б'ють слабше; воїн-лідер у здібності сповільнює атаки загону.
    damage *= unit.artDamageScale ?? 1; rate *= squad.leaderArts?.rateMult(unit) ?? 1;
    const ps = squad.passives?.statMult(unit); if (ps) { damage *= ps.damage; rate *= ps.rate; }
    // Стат «Damage» класу — загальне підсилення шкоди, %.
    damage *= 1 + unitStats(unit).damage / 100;
    // Атака кота понад базову класу (плюсики, ріст з рівнем): шкода від Атаки класу × damage росте пропорційно.
    damage *= unitAttackRatio(unit);
    // Лут: швидкість атаки зі спорядження/плюсиків і динамічні бафи (артефакти, пасивки предметів).
    rate *= 1 + (unit.statBonus?.attackSpeed ?? 0) / 100;
    const loot = squad.loot; if (loot?.enabled) { damage *= loot.dynamicDamage(unit); rate *= loot.dynamicRate(unit); }
    return {...position, preferred, detached, fast, slow, damage:damage*masteryMultiplier(unit,'damage'), rate:rate*masteryMultiplier(unit,'rate'), range:range*masteryMultiplier(unit,'range'), healing:healing*masteryMultiplier(unit,'healing')};
}
var FormationSkills = class {
    combat;
    squad;
    enemies;
    effects = [];
    fields = [];
    meteors = [];
    concert = null;
    castBoost = 1;
    constructor(combat) {
        this.combat = combat; this.squad = combat.squad; this.enemies = combat.enemies;
        this.squad.bastionIntercept = (u,damage,x,y)=>this.intercept(u,damage,x,y);
        this.squad.onClassPickup = u=>this.pickupArt(u);
        this.squad.bus.on('transfer', ({unitId, kind}) => {
            const u = this.squad.aliveUnits().find(u => u.id === unitId);
            if(u)deployedCastArt.delete(u);
            if (kind !== 'split') return;
            // Do not reset a spent cooldown by repeatedly cutting and collecting.
            if (u && u.skillCd === undefined) u.skillCd = .3;
        });
    }
    clear() { this.effects.length = 0; this.fields.length = 0; this.meteors.length=0; this.concert=null; this.castBoost=1; this.castHits=null; }
    updateMeteors(dt,units) {
        const pending=this.meteors;this.meteors=[];
        for(const m of pending){
            m.left-=dt;
            if(!units.includes(m.owner)||m.owner.hp<=0||m.owner.mode==='down'||m.owner.dead){m.art.life=0;continue;}
            if(m.left>1e-8){this.meteors.push(m);continue;}
            for(const e of this.targets(m.x,m.y,24,4).filter(e=>this.enemies.lineClear(m.x,m.y,e.x,e.y))){
                this.hit(m.owner,e,8,24);if(!e.dead)this.enemies.burn(e);
            }
            m.art.landed=true;
            this.squad.bus.emit('meteorImpact',{x:m.x,y:m.y});
        }
    }
    update(dt, units) {
        this.updateMeteors(dt,units);
        for (const u of units) {
            // A deployed cat under immediate pressure recovers its existing skill faster.
            // No transfer reset, free cast or off-screen farming: only local visible threats.
            const pressure=u.mode==='hold'&&this.holdThreats(u).length>0;
            const concert=this.concert, inConcert=concert?.left>0 && concert.owner===this.squad.leader && concert.owner.classId==='bard' && !concert.owner.dead && concert.eligible.has(u) && !u.dead && Math.hypot(u.x-concert.owner.x,u.y-concert.owner.y)<=100 && this.enemies.lineClear(u.x,u.y,concert.owner.x,concert.owner.y);
            // Trance stacks with the existing song/defense bonus, but never exceeds
            // 6.5 cooldown seconds per real second. Actual cast animation is unchanged.
            const tempo=inConcert?2.0:1;
            const recoveryRate=Math.min(6.5,(pressure?(u.classId==='bard'?2.7:['archer','priest'].includes(u.classId)?2.5:2.2):1.55)*tempo*this.squad.tranceTempo().skill);
            u.skillCd = Math.max(0, (u.skillCd ?? (.55 + ((Number(u.id)||0) % 4) * .35)) - dt*recoveryRate*(this.squad.loot?.enabled ? this.squad.loot.skillRecovery() : 1));
            u.skillRally = Math.max(0, (u.skillRally ?? 0) - dt);
            u.songCharge = Math.max(0,(u.songCharge??0)-dt);
            u.kindleTime = Math.max(0,(u.kindleTime??0)-dt);
            u.skillPose = Math.max(0, (u.skillPose ?? 0) - dt);
            u.skillProbe = Math.max(0, (u.skillProbe ?? 0) - dt);
            const kind=u.mode==='hold'?'skill_hold':'skill_move';
            const instantGuard=u.mode==='hold'&&u.classId==='bard';
            if(!LEGACY_COMBAT.classSkills){}
            else if(!instantGuard&&(pixelClip(u,kind)||basicCycles.get(u)?.type==='skill'))this.advanceAnimatedCast(u,dt,kind);
            else if (u.skillCd <= 0 && u.skillProbe <= 0 && !basicCycles.has(u)) {
                u.skillProbe = .25;
                this.cast(u);
            }
        }
        const leader = this.squad.leader;
        if(!units.includes(leader)) leader.skillRally = Math.max(0, (leader.skillRally ?? 0) - dt);
        for (const f of this.effects) f.life -= dt;
        this.effects = this.effects.filter(f => f.life > 0);
        for (const field of this.fields) {
            field.life -= dt; field.tick -= dt;
            const owner=this.fieldOwner(field);
            if(!owner){field.life=0;continue;}
            if(field.kind==='holy' && field.life>0) this.holyCrossings(field); 
            if (field.life <= 0 || field.tick > 0) continue;
            field.tick = field.kind==='trap' ? .10 : .5;
            this.castBoost=field.boost??1;
            if (field.kind === 'holy') this.healArea(field.x, field.y, field.r, PRIEST_HEAL.fieldTick*masteryMultiplier(owner,'healing'), owner);
            else if (field.kind === 'song') {
                for(const a of this.allies(field.x,field.y,field.r)) if(a!==owner && a.classId!=='bard' && !field.rewarded.has(a)) {
                    field.rewarded.add(a); if((a.songCharge??0)<=0){a.songCharge=4;a.songOwner=owner.id;a.songPower=masteryValue(owner,'song');}
                }
            } else if(field.kind==='trap') {
                for(const t of field.traps??[]) if(!t.spent) {
                    const e=this.targets(t.x,t.y,10,1)[0]; if(!e)continue;
                    t.spent=true;this.hit(owner,e,18,20);this.enemies.slow(e,.18,2*FORMATION_CC_MULT);for(const m of this.targets(t.x,t.y,25,5))if(m!==e&&this.enemies.lineClear(t.x,t.y,m.x,m.y))this.control(m,.45,1.1);this.fx(owner,'snare',t.x,t.y,25);
                }
            } else if(field.kind==='fire') for(const e of this.targets(field.x,field.y,field.r,10+masteryExtra(owner,'targets'))) {
                if(this.enemies.lineClear(field.x,field.y,e.x,e.y)){this.hit(owner,e,3,0);this.enemies.burn(e);}
            }
            this.castBoost=1;
        }
        this.fields = this.fields.filter(f => f.life > 0 && units.some(u => u.id === f.owner && u.mode === 'hold'));
    }
    fieldOwner(f) { return this.squad.groups.flatMap(g=>g.units).find(u=>u.id===f.owner && u.mode==='hold' && u.hp>0); }
    holyCrossings(f) {
        // Entry, not standing inside on creation; one reward per cat per field.
        for(const u of [this.squad.leader,...this.squad.chain]) {
            if(u.dead||u.hp<=0||u.unsettled||f.rewarded.has(u)) continue;
            const inside=Math.hypot(u.x-f.x,u.y-f.y)<=f.r && this.enemies.lineClear(u.x,u.y,f.x,f.y);
            if(inside && f.inside.get(u)===false) {
                f.rewarded.add(u); u.fieldShield=Math.max(u.fieldShield??0,8*masteryMultiplier(this.fieldOwner(f),'ward'));u.fieldShieldTime=Math.max(u.fieldShieldTime??0,4);
            }
            f.inside.set(u,inside);
        }
    }
    targets(x,y,r,n=8) { return this.combat.nearestEnemies(x,y,r,n); }
    allies(x,y,r) { return [this.squad.leader,...this.squad.aliveUnits()].filter(u => !u.dead && u.hp > 0 && Math.hypot(u.x-x,u.y-y) <= r && this.enemies.lineClear(x,y,u.x,u.y)); }
    healArea(x,y,r,amount,owner) {
        amount*=this.castBoost;
        for (const u of this.allies(x,y,r)) {
            if (u === this.squad.leader) this.squad.healLeader(amount,owner);
            else this.squad.healUnit(u,amount,owner);
        }
    }
    // Shared sustain: ordinary hits are the reliable trigger, not just rare class casts.
    restoreSustainHp(target, amount, source) {
        if(target.dead||target.hp<=0||target.mode==='down'||target.hp>=target.maxHp)return false;
        if(target===this.squad.leader)this.squad.healLeader(amount,source);
        else this.squad.healUnit(target,amount,source);
        return true;
    }
    meleeSustain(u, damage) {
        if(!LEGACY_COMBAT.sustain)return;
        if(HERO_CLASSES[u.classId]?.role!=='melee'||!(damage>0))return;
        this.restoreSustainHp(u,Math.min(4,Math.max(1,Math.round(damage*.10))),u);
    }
    lightSustain(u, amount = LIGHT_SUSTAIN_HP[u.classId]??0) {
        if(!LEGACY_COMBAT.sustain)return;
        if(!RANGED_CLASS_IDS.has(u.classId)||!amount||u.dead||u.hp<=0||u.mode==='down'||this.enemies.clock<(u.sustainReady??0))return;
        let healed=this.restoreSustainHp(u,amount,u);
        // Physical neighbours, not remote squad members. Self at full HP never prevents ally healing.
        const neighbours=this.allies(u.x,u.y,48).filter(a=>a!==u&&a.mode!=='down'&&a.hp<a.maxHp)
            .sort((a,b)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(b.x-u.x,b.y-u.y)||a.hp/a.maxHp-b.hp/b.maxHp).slice(0,2);
        for(const a of neighbours)healed=this.restoreSustainHp(a,amount,u)||healed;
        if(healed)u.sustainReady=this.enemies.clock+1.5;
    }
    rally(x,y,r,duration) { duration*=this.castBoost; for (const u of this.allies(x,y,r)) u.skillRally = Math.max(u.skillRally ?? 0,duration); }
    shield(u,amount) { u.shield = Math.max(u.shield ?? 0,amount*this.castBoost*masteryMultiplier(u,'ward')); }
    hit(u,e,damage,knockback=45) { const dealt=this.enemies.hurt(e,rollDamage(damage*formationStats(this.squad,u).damage*this.castBoost,this.squad,this.combat.rng,u),u.x,u.y,knockback,'classSkill',attackOrigin(u),LAST_DAMAGE_ROLL_CRIT);if(dealt>0&&this.castHits?.owner===u)this.castHits.targets.add(e.id); }
    fx(u,kind,x,y,r,tx=x,ty=y,life=.48) {
        if (this.effects.length >= 96) this.effects.shift();
        // These entries are presentation-only except meteor, whose damage clock remains untouched.
        const visualLife=({hawkCleave:.45,hawkWhirl:.5,hawkExcalCall:1.32,warriorSpin:.75,samuraiF:.65,volley:.55,inferno:1.2,flameJet:.75,holyPillar:1.1,bardBurst:.85,rifleHit:.55,cleave:.65,cross:.7,duel:.6,shadow:.65,shield:.55,guardArc:.55,impact:.7,fire:1.35,holy:1.2,song:.85,snare:.9,aegis:.8,quickdraw:.65})[kind]??0;
        life=Math.max(life,visualLife);
        const angle=Math.hypot(tx-x,ty-y)>1e-6?Math.atan2(ty-y,tx-x):(u.heading??0);
        this.effects.push({kind,cls:u.classId,x,y,r,tx,ty,angle,life,duration:life,color:HERO_CLASSES[u.classId].color});
    }
    field(u,kind,r,life) {
        this.fields = this.fields.filter(f => !(f.owner === u.id && f.kind === kind));
        const f={owner:u.id,kind,x:u.x,y:u.y,r:r*masteryMultiplier(u,'fieldRadius'),life:life+masteryValue(u,'fieldLife'),tick:0,rewarded:new Set,inside:new Map,color:HERO_CLASSES[u.classId].color,angle:0,traps:[],boost:this.castBoost};
        this.fields.push(f);return f;
    }
    // One directional shield can intercept one portion of a real enemy attack.
    intercept(u,damage,x,y) {
        if(!Number.isFinite(x)||!Number.isFinite(y)||damage<=0)return damage;
        for(const f of this.fields) {
            if(f.kind!=='bastion'||f.life<=0)continue;
            const k=this.fieldOwner(f); if(!k||k===u||(k.shield??0)<=0)continue;
            const dx=u.x-k.x,dy=u.y-k.y,ex=x-k.x,ey=y-k.y, nx=Math.cos(f.angle),ny=Math.sin(f.angle);
            if(Math.hypot(dx,dy)>f.r||dx*nx+dy*ny>2||(ex-dx)*nx+(ey-dy)*ny<-.5||Math.hypot(ex,ey)>f.r+16||Math.abs(ex*ny-ey*nx)>28)continue;
            if(!this.enemies.lineClear(k.x,k.y,u.x,u.y)||!this.enemies.lineClear(k.x,k.y,x,y))continue;
            const amount=Math.min(k.shield,damage*.55);k.shield-=amount;
            this.squad.bus.emit('blocked',{x:k.x,y:k.y,amount,kind:'bastion',unitId:k.id});this.fx(k,'guardArc',k.x,k.y,25,x,y,.25);
            return damage-amount;
        }return damage;
    }
    // Control budget: passive CC cannot indefinitely refresh another passive CC.
    control(e,mult,time,interrupt=false,kick=0,origin=null) {
        if(e.dead||this.enemies.clock<(e.roleControlReady??0))return false;
        e.roleControlReady=this.enemies.clock+1.5*FORMATION_CC_MULT;
        if(e.slowTime<=0||mult<=e.slowMult)this.enemies.slow(e,mult,time*FORMATION_CC_MULT);
        if(interrupt&&!ENEMY_DEFS[e.defId]?.bossTier&&(e.state==='windup'||e.state==='lunge')){e.state='chase';e.stateTime=0;e.hitCd=Math.max(e.hitCd,.65*FORMATION_CC_MULT);}
        if(kick&&origin){const dx=e.x-origin.x,dy=e.y-origin.y,d=Math.hypot(dx,dy)||1;const scale=ENEMY_DEFS[e.defId]?.knockResist??1;e.kx+=dx/d*kick*scale;e.ky+=dy/d*kick*scale;}
        return true;
    }
    // casterClass — клас того, хто дав щит; жрецький щит малюється світлим бар'єром (priestWardTime, лише презентація).
    ward(u,amount=6,casterClass=null) {
        if(u.dead||u.hp<=0||u.mode==='down')return false;
        if((u.fieldShield??0)>=amount && (u.fieldShieldTime??0)>1)return false;
        u.fieldShield=Math.max(u.fieldShield??0,amount);u.fieldShieldTime=Math.max(u.fieldShieldTime??0,2.5);u.priestWardTime=casterClass==='priest'?u.fieldShieldTime:0;return true;
    }
    // Innates trigger from a successful basic hit or actual basic healing, at most once per 3s.
    innate(u,e) {
        if(!LEGACY_COMBAT.classSkills)return false;
        if(!u||u.dead||u.hp<=0||u.mode==='down'||this.enemies.clock<(u.innateReady??0))return false;
        const art=ROLE_ARTS[u.classId]?.innate;if(!art)return false;
        let ok=false;
        if(art==='selfGuard')ok=this.ward(u,5*masteryMultiplier(u,'ward'));
        else if(art==='bless'&&e&&[this.squad.leader,...this.squad.aliveUnits()].includes(e))ok=this.ward(e,4*masteryMultiplier(u,'ward'),u.classId);
        else if(art==='tempo'){
            const ally=this.allies(u.x,u.y,48).find(a=>a!==u&&a.classId!=='bard'&&(a.skillRally??0)<1);if(ally){ally.skillRally=1.5;ok=true;}
        }else if(e&&!e.dead){
            if(art==='ignite'){this.enemies.burn(e);ok=true;}
            else if(art==='interrupt'&&(e.state==='windup'||e.state==='lunge'))ok=this.control(e,.65,.65,true);
            else if(art==='cripple'&&e.hp/e.maxHp<.6)ok=this.control(e,.55,.8);
            else if(art==='pin')ok=this.control(e,.68,.85);
            else if(art==='stagger')for(const t of this.targets(e.x,e.y,16,3))ok=this.control(t,.75,.65,false,22,u)||ok;
        }
        if(ok)u.innateReady=this.enemies.clock+3;
        return ok;
    }
    roleArt(u,role,target=null) {
        const art=ROLE_ARTS[u.classId]?.[role];if(!art||u.hp<=0||u.dead||u.mode==='down')return false;
        const h=this.squad.leader, ranged=RANGED_CLASS_IDS.has(u.classId), center=role==='guard'&&!ranged?h:u;
        // A guard cannot affect threats across a wall or while left behind.
        if(role==='guard'&&(Math.hypot(u.x-h.x,u.y-h.y)>48||!this.enemies.lineClear(u.x,u.y,h.x,h.y)))return false;
        const reach=ranged?CLASS_SKILLS[u.classId].range*formationStats(this.squad,u).range:role==='guard'?32:42;
        const nearby=this.targets(center.x,center.y,reach,12).filter(e=>this.enemies.lineClear(u.x,u.y,e.x,e.y));
        const allies=this.allies(center.x,center.y,48).filter(a=>this.enemies.lineClear(u.x,u.y,a.x,a.y));
        const first=target&&!target.dead&&nearby.includes(target)?target:nearby[0];
        let ok=false,fx='impact',end=first??center;
        const apply=(list,mult,time,interrupt=false,kick=0)=>{for(const e of list)ok=this.control(e,mult,Math.min(1.35,time*masteryMultiplier(u,'cc')),interrupt,kick,center)||ok;};
        const protect=(list,amount)=>{for(const a of list)ok=this.ward(a,amount*masteryMultiplier(u,'ward'),u.classId)||ok;};
        switch(art){
            case 'leaderGuard': if(nearby.length&&allies.includes(h)){protect([h],9);fx='guardArc';}break;
            case 'guardLine': if(nearby.length){protect(allies.filter(a=>a!==u).slice(0,2),6);fx='guardArc';}break;
            case 'cover': if(nearby.length){protect(allies.filter(a=>a!==u).slice(0,3),6);fx='holy';}break;
            case 'mend': {if(!nearby.length)break;const wounded=allies.filter(a=>a.hp<a.maxHp).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp).slice(0,2);for(const a of wounded){if(a===h)this.squad.healLeader(4,u);else this.squad.healUnit(a,4,u);ok=true;}fx='holy';break;}
            case 'shock': if(first){const angle=Math.atan2(first.y-center.y,first.x-center.x);apply(nearby.filter(e=>Math.abs(wrapAngle(Math.atan2(e.y-center.y,e.x-center.x)-angle))<1.2).slice(0,5),.48,.8,true,55);fx='cleave';}break;
            case 'repel': apply(nearby.slice(0,5),.55,.75,false,75);fx='guardArc';break;
            case 'intercept': apply(nearby.filter(e=>e.state==='windup'||e.state==='lunge').slice(0,3),.55,.8,true);fx='duel';break;
            case 'rupture': apply(nearby.filter(e=>e.hp/e.maxHp<.8).slice(0,4),.58,1);fx='cross';break;
            case 'cripple': apply(nearby.filter(e=>e.hp/e.maxHp<.6).slice(0,4),.45,1.1);fx='shadow';break;
            case 'smoke': apply(nearby.filter(e=>Math.hypot(e.x-center.x,e.y-center.y)<=26).slice(0,5),.45,1);fx='shadow';break;
            case 'rearWard': {if(this.combat.perks?.blocksRearWard(u))return false;const a=this.squad.leader.heading??0;const rear=nearby.filter(e=>(e.x-center.x)*Math.cos(a)+(e.y-center.y)*Math.sin(a)<0).slice(0,5);apply(rear,.5,1,false,20);if(rear.length)end=rear[0];fx='guardArc';if(ok)this.combat.perks?.afterRearWard(u);break;}
            case 'pinWave': if(first){apply(this.targets(first.x,first.y,22,5).filter(e=>nearby.includes(e)),.55,1.2);fx='snare';end=first;}break;
            case 'focus': if(first){this.combat.markTarget(u,first);ok=true;fx='arrow';}break;
            case 'embers': if(first){for(const e of this.targets(first.x,first.y,20,5).filter(e=>this.enemies.lineClear(u.x,u.y,e.x,e.y))){this.enemies.burn(e);ok=true;}fx='fire';end=first;}break;
            case 'kindle': if(nearby.length){for(const a of allies.filter(a=>a!==u&&['archer','gunner'].includes(a.classId)).slice(0,3)){if((a.kindleTime??0)<=0){a.kindleTime=3;ok=true;}}fx='fire';}break;
            case 'lineShock': if(first){const dx=first.x-center.x,dy=first.y-center.y,d=Math.hypot(dx,dy)||1;apply(nearby.filter(e=>{const x=e.x-center.x,y=e.y-center.y;return x*dx+y*dy>=0&&Math.abs(x*dy-y*dx)/d<=9;}).slice(0,6),.5,.9,false,28);fx='shot';}break;
            case 'tempo': case 'chorus': if(nearby.length){for(const a of allies.filter(a=>a!==u&&a.classId!=='bard').slice(0,art==='tempo'?2:4)){if((a.songCharge??0)<=0){a.songCharge=3;a.songOwner=u.id;a.songPower=masteryValue(u,'song');ok=true;}}fx='song';}break;
        }
        if(ok){if(fx==='guardArc'&&u.classId==='warrior')fx='hawkCleave';const atTarget=art==='embers'||art==='pinWave';this.fx(u,fx,atTarget?end.x:center.x,atTarget?end.y:center.y,atTarget?20:24,end.x,end.y,.26);this.squad.bus.emit('roleArt',{unitId:u.id,classId:u.classId,role,art});}
        return ok;
    }
    pickupArt(u) {
        if(!LEGACY_COMBAT.classSkills)return false;
        // Only an eligible real collection can trigger this, never a debug transfer or repeated pickup.
        if(!this.targets(u.x,u.y,RANGED_CLASS_IDS.has(u.classId)?CLASS_SKILLS[u.classId].range*formationStats(this.squad,u).range:45,1).length)return false;
        return this.roleArt(u,'pickup');
    }
    holdThreats(u) {
        if(u.mode!=='hold'||u.hp<=0||u.dead)return [];
        // Only threats the cat can actually reach/see, not distant focus targets.
        return this.targets(u.x,u.y,24,12).filter(e=>Math.hypot(e.x-u.x,e.y-u.y)<=24 && !(e.dropLeft>0));
    }
    // Skills use their own geometry rather than inheriting the basic attack's aim.
    skillEnemy(u,list,radius) {
        const first=list[0]; if(!first || list.length<2 || this.squad.tactical&&this.squad.focus)return first;
        const local=this.holdThreats(u); if(local.length)return local[0];
        const distance=e=>Math.hypot(e.x-u.x,e.y-u.y);
        if(distance(first)<=12)return first;
        const cls=u.classId;
        if(!['mage','archer','gunner'].includes(cls))return first;
        const score=e=>{
            if(cls==='gunner'){
                const d=distance(e)||1,nx=(e.x-u.x)/d,ny=(e.y-u.y)/d;
                return list.reduce((n,m)=>{const x=m.x-u.x,y=m.y-u.y;return n+(x*nx+y*ny>=0&&Math.abs(x*ny-y*nx)<=9?1:0);},0)-distance(e)/Math.max(1,radius)*.35;
            }
            const r=cls==='mage'?54:34;
            return this.targets(e.x,e.y,r,cls==='mage'?8:6).filter(m=>this.enemies.lineClear(u.x,u.y,m.x,m.y)).length-distance(e)/Math.max(1,radius)*.35;
        };
        let best=first,value=score(first);for(const e of list.slice(1)){const v=score(e);if(v>value+1e-6){best=e;value=v;}}return best;
    }
    holdSkillTarget(u,list,radius) {
        const target=this.skillEnemy(u,list,radius), near=target&&Math.hypot(target.x-u.x,target.y-u.y)<=19;
        const local=this.holdThreats(u), threatened=local.length>0;
        if(threatened)return local[0];
        if(u.classId==='priest')return this.allies(u.x,u.y,radius).filter(a=>a.hp<a.maxHp*.88).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]??target;
        if(u.classId==='bard')return this.allies(u.x,u.y,radius).find(a=>a!==u)??null;
        if(u.classId==='warrior'&&!near&&list.length<3)return null;
        if(u.classId==='swordsman')return list.find(e=>e.state==='windup'||e.state==='lunge'||e.slowTime>0&&e.slowMult<=.5)??(target&&Math.hypot(target.x-u.x,target.y-u.y)<=38?target:null);
        if(u.classId==='rogue')return list.find(e=>e.hp/e.maxHp<=.55||e.targetUnitId!==u.id&&Math.hypot(e.x-u.x,e.y-u.y)>12)??(near?target:null);
        return target;
    }
    reserveHoldCast(u) {
        if(u.mode!=='hold'||u.skillCd>0||u.skillProbe>0)return false;
        const d=CLASS_SKILLS[u.classId];if(!d)return false;
        const r=d.range*formationStats(this.squad,u).range;
        return !!this.holdSkillTarget(u,this.combat.selectTargets(u,r,24),r);
    }
    reserveCast(u) {
        if(!LEGACY_COMBAT.classSkills)return false;
        if(u.mode==='hold')return this.reserveHoldCast(u);
        if(u.hp<=0||u.dead||u.mode==='down'||u.skillCd>0||u.skillProbe>0)return false;
        const d=CLASS_SKILLS[u.classId];if(!d)return false;
        const r=d.range*formationStats(this.squad,u).range;
        return !!this.skillTarget(u,this.combat.selectTargets(u,r,24),r);
    }
    skillTarget(u,list,radius){
        if(u.mode==='hold')return this.holdSkillTarget(u,list,radius);
        if(u.classId==='priest')return this.allies(u.x,u.y,radius).filter(a=>a.hp<a.maxHp*.88).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]??null;
        if(u.classId==='bard'&&this.allies(u.x,u.y,radius).length<2)return null;
        return this.skillEnemy(u,list,radius)??null;
    }
    holdCast(u,p, enemies, allies, radius) {
        const local=u.classId==='gunner'?this.targets(u.x,u.y,48,12).filter(e=>this.enemies.lineClear(u.x,u.y,e.x,e.y)):this.holdThreats(u), pressure=local.length>0, surrounded=local.length>=3;
        const target=local[0]??enemies[0], near=target&&Math.hypot(target.x-u.x,target.y-u.y)<=19;
        // A deliberate defensive cast must not be swallowed by a passive slow's shared lock.
        // Separate bounded active-control window prevents several cats perma-stunning a mob.
        const repel=(mult,time,kick,cap=6)=>{for(const e of local.slice(0,cap)){
            if(e.dead||this.enemies.clock<(e.holdControlReady??0))continue;
            e.holdControlReady=this.enemies.clock+.85*FORMATION_CC_MULT;
            this.enemies.slow(e,mult,time*FORMATION_CC_MULT);
            const def=ENEMY_DEFS[e.defId];
            if(!def?.bossTier&&(e.state==='windup'||e.state==='lunge')){e.state='chase';e.stateTime=0;e.hitCd=Math.max(e.hitCd,.65);}
            const dx=e.x-u.x,dy=e.y-u.y,d=Math.hypot(dx,dy)||1,scale=def?.knockResist??1;
            e.kx+=dx/d*kick*scale;e.ky+=dy/d*kick*scale;
            const limit=def?.bossTier?35:420,k=Math.hypot(e.kx,e.ky);if(k>limit){e.kx*=limit/k;e.ky*=limit/k;}
        }};
        switch(u.classId){
            case 'knight': {
                if(!target)return false;
                const f=this.field(u,'bastion',48,5);f.angle=Math.atan2(target.y-u.y,target.x-u.x);
                this.shield(u,24);this.hit(u,target,10,260);this.enemies.slow(target,.2,.8*FORMATION_CC_MULT);
                for(const e of enemies.filter(e=>e!==target).slice(0,5))if(Math.abs(wrapAngle(Math.atan2(e.y-u.y,e.x-u.x)-f.angle))<.9)this.control(e,.25,1.2,true,220,u);
                if(pressure){this.control(target,.25,1,true,125,u);repel(.25,1.2,280); }
                this.fx(u,'guardArc',u.x,u.y,38,target.x,target.y,.55);return true;
            }
            case 'warrior': {
                if(!target||(!pressure&&!near&&enemies.length<3))return false;
                const a=Math.atan2(target.y-u.y,target.x-u.x),hits=surrounded?local:enemies.filter(e=>Math.abs(wrapAngle(Math.atan2(e.y-u.y,e.x-u.x)-a))<=1.25);
                if(!pressure&&!near&&hits.length<3)return false;
                for(const e of hits.slice(0,8+masteryExtra(u,'targets'))){this.hit(u,e,26,pressure?250:120);this.control(e,.55,pressure?1.1:.85,pressure);}
                if(pressure)this.shield(u,12);
                this.fx(u,'hawkCleave',u.x,u.y,radius,target.x,target.y,.45);return true;
            }
            case 'swordsman': {
                const e=(pressure?local.find(e=>e.state==='windup'||e.state==='lunge')??target:null)??enemies.find(e=>e.state==='windup'||e.state==='lunge'||e.slowTime>0&&e.slowMult<=.5)??(target&&Math.hypot(target.x-u.x,target.y-u.y)<=38?target:null);if(!e)return false;
                this.hit(u,e,27,45); if(!e.dead){if(!ENEMY_DEFS[e.defId]?.bossTier&&(e.state==='windup'||e.state==='lunge')){e.state='chase';e.stateTime=0;e.hitCd=Math.max(e.hitCd,.65*FORMATION_CC_MULT);}this.enemies.slow(e,.4,.8*FORMATION_CC_MULT);}
                for(const m of this.targets(e.x,e.y,32,6+masteryExtra(u,'targets')))if(m!==e&&this.enemies.lineClear(u.x,u.y,m.x,m.y)){this.hit(u,m,12,65);this.control(m,.55,.7,true);}
                if(pressure){for(const m of local.filter(m=>m!==e).slice(0,3))this.hit(u,m,12,90);repel(.45,1,100,5);this.shield(u,10);}
                u.holdAim=Math.atan2(e.y-u.y,e.x-u.x);this.fx(u,'cross',u.x,u.y,52,e.x,e.y,.65);return true;
            }
            case 'rogue': {
                const e=(pressure?target:null)??enemies.find(e=>e.hp/e.maxHp<=.55||e.targetUnitId!==u.id && Math.hypot(e.x-u.x,e.y-u.y)>12)??(near?target:null);if(!e)return false;
                const flank=e.targetUnitId!==u.id;this.hit(u,e,flank?32:20,18);
                for(const m of this.targets(e.x,e.y,24,5))if(m!==e&&this.enemies.lineClear(u.x,u.y,m.x,m.y)){this.control(m,.5,.9);this.fx(u,'shadow',u.x,u.y,20,m.x,m.y,.45);}
                if(pressure){for(const m of local.filter(m=>m!==e).slice(0,3))this.hit(u,m,10,45);repel(.35,1.3,110);this.shield(u,14);this.fx(u,'smoke',u.x,u.y,24);}
                u.holdAim=Math.atan2(e.y-u.y,e.x-u.x);this.fx(u,'shadow',u.x,u.y,24,e.x,e.y,.55);return true;
            }
            case 'archer': {
                if(!target)return false;
                const traps=[],a=Math.atan2(target.y-u.y,target.x-u.x),reach=Math.min(radius,Math.max(40,Math.hypot(target.x-u.x,target.y-u.y)));
                for(const offset of [0,-22,22,-44,44].slice(0,5+masteryExtra(u,'traps'))){
                    const x=u.x+Math.cos(a)*reach-Math.sin(a)*offset,y=u.y+Math.sin(a)*reach+Math.cos(a)*offset;
                    if(Math.hypot(x-u.x,y-u.y)<=radius&&x>=3&&y>=3&&x<=this.squad.world.width-3&&y<=this.squad.world.height-3&&this.enemies.lineClear(u.x,u.y,x,y)&&!solidContact(this.squad.world.solids,x,y,3))traps.push({x,y,spent:false});
                }
                if(!traps.length)return false; // No empty trap field or lost cooldown.
                this.combat.markTarget(u,target);
                const f=this.field(u,'trap',38,7);f.x=u.x+Math.cos(a)*reach;f.y=u.y+Math.sin(a)*reach;f.traps=traps;
                for(const t of traps)this.fx(u,'snare',t.x,t.y,26,t.x,t.y,.55);if(pressure){for(const e of local.slice(0,5)){this.hit(u,e,24,170);this.fx(u,'arrow',u.x,u.y,8,e.x,e.y,.35);}repel(.2,1.8,260);this.shield(u,32);this.fx(u,'volley',u.x,u.y,34,target.x,target.y,.6);}return true;
            }
            case 'mage': {
                if(!target)return false;const f=this.field(u,'fire',58,5);f.x=pressure?u.x:target.x;f.y=pressure?u.y:target.y;
                if(pressure){for(const e of local.slice(0,6)){this.hit(u,e,15,190);this.enemies.burn(e);}repel(.55,1,80);this.shield(u,12);}
                else {this.hit(u,target,15,22);this.enemies.burn(target);}this.fx(u,'fire',f.x,f.y,58);this.fx(u,'inferno',f.x,f.y,36);this.combat.perks?.afterMageCast(u,target,radius,true);return true;
            }
            case 'priest': {
                if(!allies.some(a=>a.hp<a.maxHp*.88)&&!target)return false;
                this.healArea(u.x,u.y,radius,PRIEST_HEAL.holdCast*p.healing,u);this.field(u,'holy',radius,5);this.fx(u,'holy',u.x,u.y,radius);for(const a of allies.filter(a=>a!==u&&a.hp<a.maxHp).slice(0,4))this.fx(u,'holyPillar',a.x,a.y,22);if(pressure){for(const e of local.slice(0,5))this.hit(u,e,16,70);repel(.4,1.3,155);this.shield(u,20);}return true;
            }
            case 'gunner': {
                if(!target)return false;
                const line=e=>{const dx=e.x-u.x,dy=e.y-u.y,d=Math.hypot(dx,dy)||1,nx=dx/d,ny=dy/d;return enemies.filter(m=>{const x=m.x-u.x,y=m.y-u.y;return x*nx+y*ny>=0&&Math.abs(x*ny-y*nx)<=9;});};
                let best=target,hits=line(target);for(const e of (this.squad.tactical&&(this.squad.focus||pressure)?[]:enemies)){const h=line(e);if(h.length>hits.length){best=e;hits=h;}}
                if(!hits.length)return false; // Even one distant target is a valid piercing shot.
                const a=Math.atan2(best.y-u.y,best.x-u.x);u.holdAim=a;for(const e of hits.slice(0,8+masteryExtra(u,'targets'))){this.hit(u,e,32,180);this.fx(u,'rifleHit',u.x,u.y,24,e.x,e.y,.5);}
                this.fx(u,'shot',u.x,u.y,8,u.x+Math.cos(a)*radius,u.y+Math.sin(a)*radius,.35);if(pressure){for(const e of local.filter(e=>!hits.includes(e)).slice(0,4)){this.hit(u,e,22,145);this.fx(u,'rifleHit',u.x,u.y,24,e.x,e.y,.5);}repel(.4,1.2,220);this.shield(u,18);}return true;
            }
            case 'bard': {
                if(!allies.some(a=>a!==u)&&!pressure)return false;
                this.field(u,'song',radius,6);this.fx(u,'song',u.x,u.y,radius,u.x,u.y,.45);if(pressure){for(const e of local.slice(0,6))this.hit(u,e,24,85);repel(.3,1.65,255);this.shield(u,48);this.rally(u.x,u.y,24,3);this.fx(u,'bardBurst',u.x,u.y,32,u.x,u.y,.65);}return true;
            }
        }return false;
    }
    // L5 adds a class-specific bounded follow-up; no additional casts, resets or recursive damage.
    capstone(u,target,radius) {
        if(masteryRank(u)<4)return false;
        const h=this.squad.leader, origin=target??u, near=(r,n)=>this.targets(origin.x,origin.y,r,n).filter(e=>this.enemies.lineClear(u.x,u.y,e.x,e.y));
        const protect=(units,amount)=>{let ok=false;for(const a of units)ok=this.ward(a,amount,u.classId)||ok;return ok;};
        const cc=(units,mult,time,interrupt=false,kick=0)=>{let ok=false;for(const e of units)ok=this.control(e,mult,time,interrupt,kick,u)||ok;return ok;};
        let ok=false,kind='impact',x=origin.x,y=origin.y,r=26;
        switch(u.classId){
            case 'knight':ok=protect(this.allies(u.x,u.y,40).filter(a=>a!==u).slice(0,3),7);kind='guardArc';x=u.x;y=u.y;break;
            case 'warrior':ok=cc(this.targets(u.x,u.y,Math.max(44,radius),12).filter(e=>e.roleControlReady<=this.enemies.clock||e.roleControlReady===undefined).slice(0,5),.65,.7,false,80);kind='cleave';x=u.x;y=u.y;break;
            case 'swordsman':ok=cc(near(26,12).filter(e=>e.state==='windup'||e.state==='lunge').slice(0,4),.55,.8,true);kind='cross';break;
            case 'rogue':ok=cc(near(29,8).slice(0,5),.5,.9);kind='smoke';break;
            case 'archer':if(target&&!target.dead){this.combat.markTarget(u,target);ok=cc(near(28,8).slice(0,5),.45,1.1);}kind='snare';break;
            case 'mage':for(const e of near(30,6)){this.enemies.burn(e);ok=true;}
                if(ok&&target&&u.mastery?.branch==='a'&&this.meteors.length<12){
                    // Meteor impact starts at source frame 6 of 25, so 0.30s of its 1.25s clip.
                    this.fx(u,'meteor',target.x,target.y,30,target.x,target.y,1.25);
                    this.meteors.push({owner:u,x:target.x,y:target.y,left:.30,art:this.effects.at(-1)});
                }kind='fire';break;
            case 'priest':ok=protect(this.allies(u.x,u.y,radius).filter(a=>a!==u).slice(0,4),8);kind='aegis';x=u.x;y=u.y;break;
            case 'gunner':if(target){const dx=target.x-u.x,dy=target.y-u.y,d=Math.hypot(dx,dy)||1;ok=cc(this.targets(u.x,u.y,radius,24).filter(e=>{const px=e.x-u.x,py=e.y-u.y;return px*dx+py*dy>0&&Math.abs(px*dy-py*dx)/d<=13;}).slice(0,6),.55,.85,true);kind='shot';x=u.x;y=u.y;}break;
            case 'bard':ok=protect(this.allies(u.x,u.y,radius).filter(a=>a!==u&&(a.songCharge??0)>0).slice(0,4),6);kind='song';x=u.x;y=u.y;break;
        }
        if(ok){this.fx(u,kind,x,y,r,origin.x,origin.y,.3);this.squad.bus.emit('masteryArt',{unitId:u.id,classId:u.classId});}return ok;
    }
    // Available class casts share the ordinary attack timeline; never overlay two full-body clips.
    advanceAnimatedCast(u,dt,kind) {
        const active=basicCycles.get(u);
        if(active?.type==='basic'||(!active&&u.skillProbe>0))return;
        const d=CLASS_SKILLS[u.classId];if(!d)return;
        const stats=formationStats(this.squad,u),radius=d.range*stats.range;
        const findTarget=()=>{
            if(!pixelClip(u,kind))return null;
            const list=this.combat.selectTargets(u,radius,24),target=this.skillTarget(u,list,radius);if(!target){u.skillProbe=.25;return null;}
            return target;
        };
        // skillCd was already decremented by update(). Cast itself owns the cooldown and all effects.
        u.skillCd=Math.max(0,advanceBasicCycle(u,u.skillCd+dt,dt,d.cd,findTarget,()=>{u.skillCd=0;u.skillProbe=.25;return this.cast(u)?u.skillCd:0;},'skill'));
    }
    cast(u) {
        if(!LEGACY_COMBAT.classSkills)return false;
        if (u.hp <= 0 || u.mode === 'down' || (u.skillCd ?? 0) > 0) return false;
        const d = CLASS_SKILLS[u.classId]; if (!d) return false;
        const p = formationStats(this.squad,u), held = p.detached, radius = d.range*p.range;
        const ranked=this.combat.selectTargets(u,radius,24), target=(held?this.holdThreats(u)[0]:null)??this.skillEnemy(u,ranked,radius);
        const enemies=target?[target,...ranked.filter(e=>e!==target)]:ranked;
        const allies = this.allies(u.x,u.y,radius);
        const wounded = allies.some(a => a.hp < a.maxHp * .88);
        if (!held && (u.classId === 'priest' ? !wounded : !target)) return false;
        if (u.classId === 'bard' && allies.length < 2 && !held) return false;
        if(target)contactAim(u,Math.atan2(target.y-u.y,target.x-u.x));
        const concert=this.concert;
        const boosted=concert && concert.left>0 && concert.owner===this.squad.leader && concert.owner.classId==='bard' && !concert.owner.dead && concert.eligible.has(u) && !concert.used.has(u);
        const song=(u.songCharge??0)>0;
        if(boosted||song)this.castBoost=boosted?1.3+masteryValue(concert.owner,'song'):1.22+(u.songPower??0);
        const postControl=[];
        this.castHits={owner:u,targets:new Set()};
        if(held){
            const ok=this.holdCast(u,p,enemies,allies,radius);
            if(!ok){this.castBoost=1;this.castHits=null;return false;}
        } else {
        const max = 4+masteryExtra(u,'targets');
        switch (u.classId) {
            case 'knight': {
                // Shield bash: no second leader slash. Front/guard specialises in protection.
                for (const e of enemies.slice(0,max)) { this.hit(u,e,12,285); this.control(e,.25,1.15,true,100,u); }
                this.shield(u,12);
                if (p.guard || p.preferred) this.shield(this.squad.leader,(p.guard?24:12)*masteryMultiplier(u,'ward'));
                this.fx(u,'shield',u.x,u.y,radius,target.x,target.y); break;
            }
            case 'warrior':
                for (const e of enemies.slice(0,Math.max(max,6+masteryExtra(u,'targets')))) {this.hit(u,e,23,205);postControl.push([e,.65,.65]);}
                this.rally(u.x,u.y,58,3);
                this.fx(u,'hawkWhirl',u.x,u.y,radius,target.x,target.y,.7); break;
            case 'swordsman':
                for (const e of enemies.slice(0,5+masteryExtra(u,'targets'))) { this.hit(u,e,11,12); if(!e.dead){this.hit(u,e,11,95);postControl.push([e,.55,.6]);} }
                this.fx(u,'cross',u.x,u.y,radius,target.x,target.y,.55); break;
            case 'rogue': {
                const hits = enemies.slice(0,3);
                let from=u;
                for (const e of hits) { if (!this.enemies.lineClear(from.x,from.y,e.x,e.y)) continue; this.hit(u,e,p.guard?19:25,25); this.fx(u,'shadow',from.x,from.y,22,e.x,e.y); from=e; }
                if (p.guard) this.rally(u.x,u.y,72,3);
                break;
            }
            case 'archer': {
                this.combat.markTarget(u,target);
                for (const e of this.targets(target.x,target.y,34,6).filter(e=>this.enemies.lineClear(u.x,u.y,e.x,e.y))) { this.hit(u,e,12,65); this.enemies.slow(e,.28,2*FORMATION_CC_MULT); this.fx(u,'volley',u.x,u.y,26,e.x,e.y,.55);this.fx(u,'arrow',u.x,u.y,8,e.x,e.y); }
                this.fx(u,'snare',target.x,target.y,34);
                break;
            }
            case 'mage': {
                const r = 54;
                for (const e of this.targets(target.x,target.y,r,8+masteryExtra(u,'targets')).filter(e=>this.enemies.lineClear(u.x,u.y,e.x,e.y))) {this.hit(u,e,24,125);this.enemies.burn(e);}
                this.fx(u,'fire',target.x,target.y,r);this.fx(u,'inferno',target.x,target.y,34);this.fx(u,'flameJet',u.x,u.y,34,target.x,target.y,.75);this.combat.perks?.afterMageCast(u,target,radius,false);
                // Nearby detached hunter traps can also be ignited, only once per trap.
                for (const f of this.fields) if (f.kind==='trap' && !f.ignited && Math.hypot(f.x-target.x,f.y-target.y)<r+f.r && this.enemies.lineClear(target.x,target.y,f.x,f.y)) {
                    f.ignited=true; for(const t of f.traps??[]) if(!t.spent){t.spent=true;for(const e of this.targets(t.x,t.y,12,3))this.hit(u,e,12,30);this.fx(u,'fire',t.x,t.y,12);}
                }
                break;
            }
            case 'priest':
                {const patients=allies.filter(a=>a.hp<a.maxHp*.88).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp);this.healArea(u.x,u.y,radius,PRIEST_HEAL.chainCast*p.healing,u);
                for(const a of patients.slice(0,6)){this.ward(a,6,u.classId);this.fx(u,'holyPillar',a.x,a.y,22);}this.fx(u,'holy',u.x,u.y,radius);break;}
            case 'gunner': {
                const dx=target.x-u.x,dy=target.y-u.y,len=Math.hypot(dx,dy)||1, nx=dx/len,ny=dy/len;
                const end={x:u.x+nx*radius,y:u.y+ny*radius};
                for (const e of enemies.filter(e=>{const x=e.x-u.x,y=e.y-u.y;return x*nx+y*ny>=0&&Math.abs(x*ny-y*nx)<=9;}).slice(0,6+masteryExtra(u,'targets'))) {this.hit(u,e,p.slow?32:27,225);this.fx(u,'rifleHit',u.x,u.y,24,e.x,e.y,.5);}
                this.fx(u,'shot',u.x,u.y,8,end.x,end.y); break;
            }
            case 'bard':
                this.rally(u.x,u.y,radius,4);
                for (const e of enemies.slice(0,4)) this.enemies.slow(e,.72,1.5*FORMATION_CC_MULT);
                this.fx(u,'song',u.x,u.y,radius);for(const a of allies.filter(a=>a!==u).slice(0,8))this.fx(u,'bardBurst',a.x,a.y,18);break;
        }
        }
        this.castBoost=1;
        this.lightSustain(u);
        if(!held)this.roleArt(u,tacticalRole(this.squad,u),target);
        for(const [e,mult,time] of postControl)if(!e.dead)this.control(e,mult,time,true);
        if(masteryRank(u)>=4)this.capstone(u,target,radius);
        if(boosted)concert.used.add(u);
        if(song){u.songCharge=0;this.squad.bus.emit('songUsed',{unitId:u.songOwner});u.songOwner=null;u.songPower=0;}
        if(boosted||song)this.fx(u,'song',u.x,u.y,16,u.x,u.y,.25);
        u.skillCd = d.cd * Math.max(.7,(p.preferred ? .88 : 1)*(1-masteryValue(u,'skillCd')));
        if(held)deployedCastArt.add(u);else deployedCastArt.delete(u);
        u.skillPose = .36;
        u.skillAim = u.holdAim??(target ? Math.atan2(target.y-u.y,target.x-u.x) : u.heading);u.holdAim=undefined;contactAim(u,u.skillAim);
        if(u.classId==='gunner'){u.recoilLeft=.11;u.recoilAim=u.skillAim;}
        const hits=this.castHits.targets.size;this.castHits=null;
        this.squad.bus.emit('classSkill',{unitId:u.id,classId:u.classId,x:u.x,y:u.y,zone:p.zone,hits});
        return true;
    }
};
