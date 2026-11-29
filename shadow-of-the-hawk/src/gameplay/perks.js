// Рантайм бафів і стилів АА (дані — gameplay/perks-data.js, видача — gameplay/mastery.js).
// Системи гри викликають короткі хуки sim.perks.*; без карток усі хуки нейтральні.

// Бонуси, що йдуть через masteryValue(u,key) → formationStats / поля / F. Лише від самого кота.
function perkMasteryBonus(u,key){
    if(!u?.perk)return 0;
    const r=id=>perkRank(u,id);let v=0;
    switch(key){
        case 'damage':
            v+=perkN(u,'generic.damage')/100;
            v+=perkN(u,'mage.lord')/100;                            // Володар вогню: АА й автокасти мага
            if(r('knight.key.steel'))v+=.80;
            if(r('knight.key.martyr'))v-=.50;
            if((u.vengeanceLeft??0)>0)v+=.40;
            break;
        case 'rate':
            if(r('knight.key.steel'))v+=.30;
            if(u.mode==='hold')v+=perkN(u,'mage.storm')/100;        // Вогняний штурм: у Deployment
            if(perkStyle(u)==='mace'&&r('knight.aa.heavy'))v-=.13;   // АА на 15% повільніші
            break;
        case 'fieldRadius': v+=.25*r('knight.fortress');break;
        case 'guardArc': v+=.04*r('knight.front');break;              // 75° → до 90° (конус до 180°)
        case 'ward': if(r('knight.key.plate'))v+=.5;break;
    }
    return v;
}
// Позиційні бафи й бажана зона (для formationStats).
function perkPreferredZone(u){return null;}
function perkPositional(u,zone){
    let damage=1,range=1;
    return {damage,range};
}
var PERK_GROUND_TICK=.25;
var PerkSystem = class {
    constructor(sim){
        this.sim=sim;this.squad=sim.squad;this.enemies=sim.enemies;this.combat=sim.combat;this.skills=sim.combat.skills;this.bus=sim.bus;
        this.grounds=[];this.pillars=[];this.waves=[];this.aggroTick=0;this.fBlocked=0;
        this.squad.perks=this;this.enemies.perks=this;this.combat.perks=this;
        this.mage=new MagePerks(this);
        this.squad.ringBonus={duration:()=>this.ringDurationBonus()};
        const bus=this.bus;
        bus.on('damage',e=>{if(e.kind==='enemy'&&e.lethal)this.onKill(e);});
        bus.on('unitDown',e=>this.onAllyFell(e));
        bus.on('unitDied',e=>this.onAllyFell(e,true));
        bus.on('abilityStart',e=>{if(e.classId==='knight')this.fBlocked=0;});
        bus.on('abilityEnd',e=>{if(e.classId==='knight')this.releaseOath();});
    }
    get units(){return [this.squad.leader,...this.squad.aliveUnits()].filter(u=>u.classId&&!u.dead&&u.hp>0&&u.mode!=='down');}
    with(id){return this.units.filter(u=>perkHas(u,id));}
    best(id){let b=0;for(const u of this.with(id))b=Math.max(b,perkN(u,id));return b;}
    aa(u){return (HERO_CLASSES[u.classId]?.attack?.damage??0)*formationStats(this.squad,u).damage;}
    hit(owner,e,amount,kick=0,source='perk'){if(!e||e.dead||!(amount>0))return 0;return this.enemies.hurt(e,rollDamage(amount,this.squad,this.sim.rng,owner),owner?.x??e.x,owner?.y??e.y,kick,source,owner?attackOrigin(owner):null)??0;}
    near(x,y,r,n=24){return this.combat.nearestEnemies(x,y,r,n);}
    fx(u,kind,x,y,r,tx=x,ty=y,life=.5){this.skills.fx(u,kind,x,y,r,tx,ty,life);}
    clear(){this.grounds.length=0;this.pillars.length=0;this.waves.length=0;this.mage.clear();}
    onPicked(u,id){this.fx(u,'perkLevel',u.x,u.y,18,u.x,u.y,.8);}
    // ─────────── стилі АА ───────────
    // Стилі без звичайної атаки не запускають базовий цикл анімації.
    suppressBasic(u){const s=perkStyle(u);return s==='retaliate';}
    // Повертає true, якщо АА повністю оброблена тут.
    basicAttack(u,attack,stats){
        const s=perkStyle(u);
        if(u.classId==='mage')return this.mage.basicAttack(u,attack,stats);
        if(u.classId==='knight'){
            if(s==='retaliate'){u.atkCd=.25;return true;}
            if(s==='ram')return this.ramAttack(u,attack,stats);
        }
        return false;
    }
    // Множник шкоди звичайної АА (булава/куля) і відкидання.
    basicMult(u,target){
        let m=1,kick=1;
        if(u.classId==='knight'){
            if(perkStyle(u)==='mace'&&perkHas(u,'knight.aa.heavy')){u.heavyToggle=!u.heavyToggle;if(!u.heavyToggle)m*=1+perkN(u,'knight.aa.heavy')/100;}
            if(perkHas(u,'knight.ram')&&(u.ramReady??true)&&this.squad.leader.speed>this.squad.cfg.leaderSpeed*.8){m*=1+perkN(u,'knight.ram')/100;kick*=2;u.ramReady=false;}
            u.lastSwing=this.enemies.clock;
        }
        return {m,kick};
    }
    ramAttack(u,attack,stats){
        const ranks=perkStyleRanks(u),wide=perkRank(u,'knight.aa.wide'),cone=(wide?perkN(u,'knight.aa.wide'):90)*Math.PI/180;
        const max=[3,4,5,6,8][Math.min(4,ranks)]+wide,range=22*stats.range+8;
        const first=this.combat.selectTargets(u,range,1)[0];if(!first)return true;
        const a=Math.atan2(first.y-u.y,first.x-u.x);playHeroAttackArt(u,a);
        const hits=this.near(u.x,u.y,range,24).filter(e=>Math.abs(wrapAngle(Math.atan2(e.y-u.y,e.x-u.x)-a))<=cone/2).slice(0,max);
        const {m,kick}=this.basicMult(u,first),dmg=attack.damage*stats.damage*.7*m;
        const neighbours=this.neighbours(u),shield=2+perkN(u,'knight.aa.edge');
        for(const e of hits){
            this.hit(u,e,dmg,160*kick,'melee');if(!e.dead)this.enemies.slow(e,.88,.8);
            this.onKnightHit(u,e);this.gainShield(u,2);for(const a of neighbours)this.gainShield(a,shield);
            if(perkHas(u,'knight.aa.backhand'))for(const b of this.near(e.x,e.y,16,6))if(b!==e&&!hits.includes(b)&&((b.x-e.x)*Math.cos(a)+(b.y-e.y)*Math.sin(a))>0)this.hit(u,b,this.aa(u)*perkN(u,'knight.aa.backhand')/100,90);
        }
        this.fx(u,'shield',u.x,u.y,range,first.x,first.y,.45);
        this.bus.emit('attack',{kind:'melee',classId:'knight',x:u.x,y:u.y,tx:first.x,ty:first.y,unitId:u.id,color:0xffffff});
        u.atkCd=attack.interval/stats.rate;u.perkSwing=true;return true;
    }
    // ─────────── влучання звичайної АА ───────────
    onBasicHit(u,e){if(u.classId==='mage')this.mage.onAAHit(u,e);if(u.classId==='knight')this.onKnightHit(u,e);}
    onKnightHit(u,e){
        if(perkStyle(u)==='mace'&&perkHas(u,'knight.aa.sunder')&&!e.dead){e.sunderUntil=this.enemies.clock+4;e.sunderMult=Math.max(e.sunderUntil>this.enemies.clock?(e.sunderMult??0):0,perkN(u,'knight.aa.sunder')/100);this.fx(u,'perkExposed',e.x,e.y,10,e.x,e.y,.5);}
        if(perkHas(u,'knight.bell')&&!e.dead&&((u.shield??0)+(u.fieldShield??0))>0&&this.enemies.clock>=(e.bellReady??0)){
            e.bellReady=this.enemies.clock+2;this.stun(e,perkN(u,'knight.bell'));this.fx(u,'perkStun',e.x,e.y-6,10,e.x,e.y,.6);
        }
        if(perkHas(u,'knight.forge')&&(u.forgeCount=(u.forgeCount??0)+1)%5===0){
            for(const m of this.near(e.x,e.y,20,10))this.hit(u,m,this.aa(u)*perkN(u,'knight.forge')/100,90);
            this.fx(u,'perkFracture',e.x,e.y,20,e.x,e.y,.6);
        }
    }
    stun(e,t){if(e.dead)return;this.enemies.slow(e,.05,t);if(!ENEMY_DEFS[e.defId]?.bossTier&&(e.state==='windup'||e.state==='lunge')){e.state='chase';e.stateTime=0;e.hitCd=Math.max(e.hitCd,t);}}
    // ─────────── шкода по ворогах ───────────
    enemyDamageMult(e,attacker,source){
        let m=1;const now=this.enemies.clock;
        m*=this.mage.enemyDamageMult(e,attacker);
        if((e.sunderUntil??0)>now)m*=1+(e.sunderMult??0);
        if(attacker?.classId==='knight'){const k=this.units.find(u=>u.id===attacker.id);if(k&&perkHas(k,'knight.key.vow')&&this.isSoleTarget(e))m*=2;}
        return m;
    }
    isSoleTarget(e){const f=this.squad.focus;return f?.target===e||(e.markUntil??0)>this.enemies.clock;}
    // ─────────── снаряди, вбивства (маг — gameplay/mage-perks.js) ───────────
    onProjectile(p,u){}
    onProjectileHit(p,e){const u=p.sourceUnit;if(u?.classId==='mage')this.mage.onAAHit(u,e);}
    onEnemyKilled(e){this.mage.onEnemyKilled(e);}
    onKill(e){this.mage.onKill(e);}
    onCrit(u){this.mage.onCrit(u);}
    // Старий автокаст мага (LEGACY_COMBAT) кличе цей хук — нові бафи його не використовують.
    afterMageCast(){}
    // ─────────── шкода по котах ───────────
    // Повертає змінену шкоду (до щитів). Тут же — перерозподіл (щитова стіна) і обмеження.
    incoming(u,damage,ax,ay,source){
        let d=damage;
        d=this.mage.incoming(u,d);if(d<=0)return 0;
        if(perkHas(u,'knight.key.plate'))d*=.7;
        if(perkHas(u,'knight.key.steel')&&u.hp<u.maxHp*.5)d*=1.5;
        const ring=this.squad.ringGroup?.();
        if(ring&&ring.age<5&&(u===this.squad.leader||ring.units.includes(u))&&this.with('knight.roundshield').length)d*=.5;
        if(u.mode==='hold'){
            for(const k of this.units)if(k!==u&&k.mode==='hold'&&perkHas(k,'knight.fortress')&&Math.hypot(k.x-u.x,k.y-u.y)<=60){d*=1-perkN(k,'knight.fortress')/100;break;}
        }
        // Щитова стіна: лицар бере частку шкоди сусідів по хвосту.
        if(source!=='shieldwall'&&source!=='guard-share'&&u!==this.squad.leader){
            const i=this.squad.chain.indexOf(u);
            for(const k of [this.squad.chain[i-1],this.squad.chain[i+1]])if(i>=0&&k&&k.classId==='knight'&&perkHas(k,'knight.wall')){
                const part=d*perkN(k,'knight.wall')/100;if(this.squad.damageUnit(k,part,'shieldwall',ax,ay)){d-=part;break;}
            }
        }
        return d;
    }
    afterDamaged(u,dealt,ax,ay,source){
        if(!(dealt>0))return;
        const thornsOf=k=>perkN(k,'knight.thorns')/100*(this.squad.ringGroup?.()?.age<5&&this.with('knight.roundshield').length?2:1);
        if(u.classId==='knight'){
            if(perkHas(u,'knight.thorns'))for(const e of this.near(u.x,u.y,15,6))this.hit(u,e,dealt*thornsOf(u),60);
            if(perkHas(u,'knight.laststand')&&u.mode==='hold')for(const e of this.near(u.x,u.y,18,4))this.hit(u,e,dealt*.4,60);
            if(perkHas(u,'knight.key.martyr'))for(const a of this.units.filter(a=>a!==u).sort((a,b)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(b.x-u.x,b.y-u.y)).slice(0,3)){if(a===this.squad.leader)this.squad.healLeader(dealt*.3,u);else this.squad.healUnit(a,dealt*.3,u);}
            if(source==='guard-share'&&perkHas(u,'knight.oath'))this.squad.healUnit(u,dealt*.2,u);
        }
        // Відплата: лицар б'є нападника.
        for(const k of this.units){
            if(k.classId!=='knight'||perkStyle(k)!=='retaliate'||perkHas(k,'knight.key.vow')||this.enemies.clock<(k.retalReady??0))continue;
            const radius=perkHas(k,'knight.aa.trap')?perkN(k,'knight.aa.trap'):40,self=u===k;
            if(!self&&Math.hypot(u.x-k.x,u.y-k.y)>radius)continue;
            const attacker=Number.isFinite(ax)?this.near(ax,ay,10,3).sort((a,b)=>Math.hypot(a.x-ax,a.y-ay)-Math.hypot(b.x-ax,b.y-ay))[0]:null;
            if(!attacker||Math.hypot(attacker.x-k.x,attacker.y-k.y)>90)continue;
            const counted=dealt*(self?1:(perkHas(k,'knight.aa.pain')?perkN(k,'knight.aa.pain')/100:.5));
            const pct=[80,110,150,200,260][Math.min(4,perkStyleRanks(k))]/100;
            const now=this.enemies.clock;k.retalStacks=now-(k.retalLast??-9)<=2?Math.min(5,(k.retalStacks??0)+1):0;k.retalLast=now;
            const stack=1+(perkHas(k,'knight.aa.momentum')?k.retalStacks*perkN(k,'knight.aa.momentum')/100:0);
            k.retalReady=now+.4;playHeroAttackArt(k,Math.atan2(attacker.y-k.y,attacker.x-k.x));
            this.hit(k,attacker,counted*pct*stack*formationStats(this.squad,k).damage,140,'melee');this.onKnightHit(k,attacker);
            this.fx(k,'guardArc',k.x,k.y,26,attacker.x,attacker.y,.4);
        }
    }
    // Частка шкоди лідера, яку бере охоронець (chain[0]).
    guardShare(b){return b?.classId==='knight'&&perkHas(b,'knight.oath')?Math.max(this.squad.cfg.veloGuardShare,perkN(b,'knight.oath')/100):this.squad.cfg.veloGuardShare;}
    onFrontBlock(amount,ax,ay){
        const h=this.squad.leader;if(h.classId&&h.classId!=='knight')return;
        if(perkHas(h,'knight.weight'))this.fBlocked+=amount;
        if(perkHas(h,'knight.front')&&Number.isFinite(ax)){const e=this.near(ax,ay,10,2)[0];if(e)this.hit(h,e,amount*perkN(h,'knight.front')/100,80);}
    }
    releaseOath(){
        const h=this.squad.leader;if(!perkHas(h,'knight.weight')||this.fBlocked<=0){this.fBlocked=0;return;}
        const dmg=Math.min(this.fBlocked,this.aa(h)*5);this.fBlocked=0;
        for(const e of this.near(h.x,h.y,64,16))if(Math.abs(wrapAngle(Math.atan2(e.y-h.y,e.x-h.x)-h.heading))<.9)this.hit(h,e,dmg,220);
        this.fx(h,'cleave',h.x,h.y,48,h.x+Math.cos(h.heading)*40,h.y+Math.sin(h.heading)*40,.6);
    }
    // F «Паладин»: тривалість, КД, баф шкоди загону.
    fDuration(base){const h=this.squad.leader;let t=base;if(perkHas(h,'knight.crown'))t*=1.6;t+=perkRank(h,'knight.warcry');return t;}
    fCooldownMult(){return perkHas(this.squad.leader,'knight.crown')?1.6:1;}
    fTeamDamage(base){const h=this.squad.leader;return perkHas(h,'knight.warcry')?Math.max(base,1+perkN(h,'knight.warcry')/100):base;}
    ringDurationBonus(){const k=[this.squad.leader,this.squad.chain[0]].find(k=>k?.classId==='knight'&&perkHas(k,'knight.ironring'));return k?2:0;}
    afterRearWard(u){if(!perkHas(u,'knight.backtoback'))return;for(const a of this.neighbours(u))this.gainShield(a,perkN(u,'knight.backtoback'));}
    blocksRearWard(u){return perkHas(u,'knight.key.vow');}
    neighbours(u){const c=this.squad.chain,i=c.indexOf(u);if(i<0)return [];return [i===0?this.squad.leader:c[i-1],c[i+1]].filter(Boolean);}
    gainShield(a,amount){if(!a||a.dead||a.hp<=0||a.mode==='down'||perkHas(a,'knight.key.steel'))return;a.fieldShield=Math.min((a.fieldShield??0)+amount,Math.max(12,a.maxHp*.5));a.fieldShieldTime=Math.max(a.fieldShieldTime??0,3);}
    // Наземний вогонь мага.
    ground(u,x,y,r,life,dps,extra={}){
        if(this.grounds.length>=64)this.grounds.shift();
        this.grounds.push({owner:u,x,y,r,life,max:life,dps,tick:0,inside:new Set,...extra});
    }
    // ─────────── агро ───────────
    taunt(u,r,chance){
        if(u===this.squad.leader)return;
        for(const e of this.near(u.x,u.y,r,24))if(!ENEMY_DEFS[e.defId]?.bossTier&&e.targetUnitId!==u.id&&this.sim.rng.next()<chance)e.targetUnitId=u.id;
    }
    onAllyFell(e,died=false){
        const u=this.squad.fallen.find(f=>f.id===e.unitId)??{x:e.x,y:e.y,id:e.unitId};
        for(const k of this.units)if(k.classId==='knight'&&perkHas(k,'knight.vengeance')&&k.id!==e.unitId&&Math.hypot(k.x-e.x,k.y-e.y)<=50){k.vengeanceLeft=6;this.taunt(k,60,.6);this.fx(k,'perkRage',k.x,k.y-8,14,k.x,k.y,.7);}
    }
    // ─────────── щокадрове оновлення ───────────
    update(dt){
        const now=this.enemies.clock,q=this.squad;
        for(const u of this.units){
            u.vengeanceLeft=Math.max(0,(u.vengeanceLeft??0)-dt);
            if(u.classId==='knight'&&now-(u.lastSwing??-9)>1.5)u.ramReady=true;
            if(perkHas(u,'knight.key.steel')){u.shield=0;u.fieldShield=0;}
            if(perkHas(u,'knight.laststand')&&u.mode==='hold'){u.fieldShieldTime=Math.max(u.fieldShieldTime??0,1);}
        }
        // Вага лат: податок на швидкість лідера, поки лицар із ключем живий.
        if(this.with('knight.key.plate').length)q.modifiers.set('perkPlate','speed',.92);else q.modifiers.clear('perkPlate');
        this.updateGrounds(dt);this.updatePulses(dt);this.mage.update(dt);
        // Агро раз на 0.5 с.
        this.aggroTick-=dt;
        if(this.aggroTick<=0){
            this.aggroTick=.5;
            for(const u of this.units){
                if(perkHas(u,'knight.voice'))this.taunt(u,perkN(u,'knight.voice'),.15+.05*perkRank(u,'knight.voice'));
                if((u.vengeanceLeft??0)>0)this.taunt(u,60,.3);
                if(perkHas(u,'knight.laststand')&&u.mode==='hold')this.taunt(u,60,.5);
            }
        }
    }
    updateGrounds(dt){
        const allies=this.units;
        for(const g of this.grounds){
            g.life-=dt;g.tick-=dt;
            if(g.slow)for(const e of this.near(g.x,g.y,g.r,16))this.enemies.slow(e,.8,.3);
            if(g.tick>0)continue;g.tick=PERK_GROUND_TICK;
            for(const e of this.near(g.x,g.y,g.r,16))this.hit(null,e,g.dps*PERK_GROUND_TICK,0,'fieldCombo');
        }
        this.grounds=this.grounds.filter(g=>g.life>0);
    }
    // Пульси раз на секунду: остання іскра, ореол, круглий щит.
    updatePulses(dt){
        const ring=this.squad.ringGroup?.();
        for(const u of this.units){
            u.pulseTick=(u.pulseTick??1)-dt;if(u.pulseTick>0)continue;u.pulseTick=1;
            if(ring&&ring.age<5&&u.classId==='knight'&&perkHas(u,'knight.roundshield')&&(ring.units.includes(u)||u===this.squad.leader)){
                const r=this.squad.groupRadius(ring)+14;for(const e of this.near(ring.cx,ring.cy,r,24))this.hit(u,e,this.aa(u)*perkN(u,'knight.roundshield')/100,240);this.fx(u,'perkWave',ring.cx,ring.cy,r,ring.cx,ring.cy,.6);
            }
        }
    }
};
