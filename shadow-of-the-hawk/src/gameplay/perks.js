// Рантайм бафів і стилів АА (дані — gameplay/perks-data.js, видача — gameplay/mastery.js).
// Системи гри викликають короткі хуки sim.perks.*; без карток усі хуки нейтральні.
// Маг — gameplay/mage-perks.js, паладин — gameplay/knight-perks.js, самурай — gameplay/samurai-perks.js, розбійниця — gameplay/rogue-perks.js,
// жриця — gameplay/priest-perks.js.

// Бонуси, що йдуть через masteryValue(u,key) → formationStats. Тимчасові бафи (гнів, «Я захищу!») — і без карток у самого кота.
function perkMasteryBonus(u,key){
    if(!u)return 0;
    let v=0;
    switch(key){
        case 'damage':
            v+=perkN(u,'generic.damage')/100;
            v+=perkN(u,'mage.lord')/100;                            // Володар вогню: АА й автокасти мага
            v+=perkN(u,'knight.holy')/100;                          // Освячена зброя: уся шкода паладина
            if((u.wrathLeft??0)>0)v+=KNIGHT_PERKS.wrath.damage;     // Праведний гнів
            if((u.lastStandLeft??0)>0)v+=u.lastStandBonus??0;       // Останній бій (самурай)
            // Жриця: плоска Атака (Надхнення + Благословенна земля) як частка базової Атаки класу — діє на всю шкоду кота.
            if((u.priestAtk??0)>0)v+=u.priestAtk/Math.max(1,unitStats(u).attack);
            break;
        case 'rate':
            if(u.mode==='hold')v+=perkN(u,'mage.storm')/100;        // Вогняний штурм: у Deployment
            if(perkStyle(u)==='smash')v+=1/1.15-1;                  // Удар з усієї сили: швидкість атаки −15%
            if((u.wrathLeft??0)>0)v+=u.wrathRate??0;                // Праведний гнів
            if((u.protectLeft??0)>0)v+=u.protectRate??0;            // «Я захищу!»
            if((u.windLeft??0)>0)v+=u.windRate??0;                  // Наче вітер (самурай)
            if(perkStyle(u)==='wedge')v+=ROGUE_PERKS.wedge.rate;      // Клин (розбійниця): +20% швидкості атаки
            v+=perkN(u,'rogue.agility',undefined,'r')/100;          // Спритність (розбійниця)
            break;
    }
    return v;
}
var PERK_GROUND_TICK=.25;
var PerkSystem = class {
    constructor(sim){
        this.sim=sim;this.squad=sim.squad;this.enemies=sim.enemies;this.combat=sim.combat;this.skills=sim.combat.skills;this.bus=sim.bus;
        this.grounds=[];this.pillars=[];this.waves=[];this.aggroTick=0;
        this.squad.perks=this;this.enemies.perks=this;this.combat.perks=this;
        this.squad.leader.isSquadLeader=true;                    // картки з notLeader лідеру не пропонуються
        this.mage=new MagePerks(this);
        this.knight=new KnightPerks(this);
        this.samurai=new SamuraiPerks(this);
        this.rogue=new RoguePerks(this);
        this.priest=new PriestPerks(this);
        this.bus.on('damage',e=>{if(e.kind==='enemy'&&e.lethal)this.onKill(e);});
    }
    get units(){return [this.squad.leader,...this.squad.aliveUnits()].filter(u=>u.classId&&!u.dead&&u.hp>0&&u.mode!=='down');}
    with(id){return this.units.filter(u=>perkHas(u,id));}
    best(id){let b=0;for(const u of this.with(id))b=Math.max(b,perkN(u,id));return b;}
    aa(u){return (HERO_CLASSES[u.classId]?.attack?.damage??0)*formationStats(this.squad,u).damage;}
    hit(owner,e,amount,kick=0,source='perk'){if(!e||e.dead||!(amount>0))return 0;return this.enemies.hurt(e,rollDamage(amount,this.squad,this.sim.rng,owner),owner?.x??e.x,owner?.y??e.y,kick,source,owner?attackOrigin(owner):null)??0;}
    near(x,y,r,n=24){return this.combat.nearestEnemies(x,y,r,n);}
    fx(u,kind,x,y,r,tx=x,ty=y,life=.5){this.skills.fx(u,kind,x,y,r,tx,ty,life);}
    clear(){this.grounds.length=0;this.pillars.length=0;this.waves.length=0;this.mage.clear();this.knight.clear();this.samurai.clear();this.rogue.clear();this.priest.clear();}
    onPicked(u,id){this.fx(u,'perkLevel',u.x,u.y,18,u.x,u.y,.8);}
    // ─────────── стилі АА ───────────
    // Без базового циклу анімації: маг під даром фенікса.
    // Стилі, що самі ведуть удари (АА лише «чекає» з atkCd .1): без цього цикл анімації АА запускався б кожні 0.1 с
    // і кіт безперервно махав зброєю — Клинок мандрівника самурая, Клин і Нічне полювання розбійниці.
    suppressBasic(u){
        if(u.mf?.phoenix)return true;
        if(u.classId==='swordsman'&&perkStyle(u)==='wanderer')return true;
        if(u.classId==='rogue'&&(perkStyle(u)==='wedge'||!!u.rf?.hunt))return true;
        return false;
    }
    // Повертає true, якщо АА повністю оброблена тут.
    basicAttack(u,attack,stats){
        if(u.classId==='mage')return this.mage.basicAttack(u,attack,stats);
        if(u.classId==='knight')return this.knight.basicAttack(u,attack,stats);
        if(u.classId==='swordsman')return this.samurai.basicAttack(u,attack,stats);
        if(u.classId==='rogue')return this.rogue.basicAttack(u,attack,stats);
        if(u.classId==='priest')return this.priest.basicAttack(u,attack,stats);
        return false;
    }
    // Множник шкоди й відкидання звичайної АА (булава, куля) — зараз без змін.
    basicMult(u,target){return {m:1,kick:1};}
    onBasicHit(u,e){if(u.classId==='mage')this.mage.onAAHit(u,e);if(u.classId==='knight')this.knight.onAAHit(u,e);}
    stun(e,t){if(e.dead)return;this.enemies.slow(e,.05,t);if(!ENEMY_DEFS[e.defId]?.bossTier&&(e.state==='windup'||e.state==='lunge')){e.state='chase';e.stateTime=0;e.hitCd=Math.max(e.hitCd,t);}}
    // ─────────── шкода по ворогах ───────────
    enemyDamageMult(e,attacker,source){return this.mage.enemyDamageMult(e,attacker)*this.knight.enemyDamageMult(e)*this.samurai.enemyDamageMult(attacker,source);}
    // ─────────── снаряди, вбивства ───────────
    onProjectile(p,u){}
    onProjectileHit(p,e){const u=p.sourceUnit;if(u?.classId==='mage')this.mage.onAAHit(u,e);if(u?.classId==='knight'&&p.visual==='hammer')this.knight.onHammerHit(u,e);}
    onEnemyKilled(e){this.mage.onEnemyKilled(e);this.rogue.onEnemyKilled(e);}
    onKill(e){this.mage.onKill(e);this.samurai.onKill(e);this.rogue.onKill(e);}
    onCrit(u){this.mage.onCrit(u);}
    // Старий автокаст мага (LEGACY_COMBAT) кличе цей хук — нові бафи його не використовують.
    afterMageCast(){}
    // ─────────── шкода по котах ───────────
    // Повертає змінену шкоду (до щитів).
    incoming(u,damage,ax,ay,source){
        let d=this.mage.incoming(u,damage);if(d<=0)return 0;
        d=this.knight.incoming(u,d,source);if(d<=0)return 0;
        d=this.samurai.incoming(u,d);if(d<=0)return 0;
        return d;
    }
    // Множник вхідної шкоди від карток (без побічних дій) — для показу стату Defence у досьє.
    incomingMult(u){return 1;}
    afterDamaged(u,dealt,ax,ay,source){if(dealt>0){this.knight.afterDamaged(u,dealt);this.samurai.afterDamaged(u,dealt);}}
    // Де малювати кота замість його позиції (Блискавичний удар самурая із загону).
    viewOverride(u){return this.samurai.viewOverride(u)??this.rogue.viewOverride(u);}
    // Частка шкоди лідера, яку бере охоронець (chain[0]) — за замовчуванням 0.
    guardShare(b){return this.squad.cfg.veloGuardShare;}
    // F паладина: картки його не змінюють (хуки лишились для warrior-system).
    onFrontBlock(amount,ax,ay){}
    fDuration(base){return base;}
    fCooldownMult(){return 1;}
    fTeamDamage(base){return base;}
    afterRearWard(u){}
    blocksRearWard(u){return false;}
    gainShield(a,amount){if(!a||a.dead||a.hp<=0||a.mode==='down')return;a.fieldShield=Math.min((a.fieldShield??0)+amount,Math.max(12,a.maxHp*.5));a.fieldShieldTime=Math.max(a.fieldShieldTime??0,3);}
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
    // ─────────── щокадрове оновлення ───────────
    update(dt){
        this.updateGrounds(dt);this.mage.update(dt);this.knight.update(dt);this.samurai.update(dt);this.rogue.update(dt);this.priest.update(dt);
    }
    updateGrounds(dt){
        for(const g of this.grounds){
            g.life-=dt;g.tick-=dt;
            if(g.slow)for(const e of this.near(g.x,g.y,g.r,16))this.enemies.slow(e,.8,.3);
            if(g.tick>0)continue;g.tick=PERK_GROUND_TICK;
            for(const e of this.near(g.x,g.y,g.r,16))this.hit(null,e,g.dps*PERK_GROUND_TICK,0,'fieldCombo');
        }
        this.grounds=this.grounds.filter(g=>g.life>0);
    }
};
