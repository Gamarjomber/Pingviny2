// Рантайм бафів і стилів АА (дані — gameplay/perks-data.js, видача — gameplay/mastery.js).
// Системи гри викликають короткі хуки sim.perks.*; без карток усі хуки нейтральні.
// Маг — gameplay/mage-perks.js, паладин — gameplay/knight-perks.js, самурай — gameplay/samurai-perks.js, розбійниця — gameplay/rogue-perks.js,
// жриця — gameplay/priest-perks.js, мушкетерка — gameplay/gunner-perks.js, воїн — gameplay/warrior-perks.js, мисливець — gameplay/hunter-perks.js, скальд — gameplay/skald-perks.js.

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
            if(u.classId==='gunner')v+=DEPLOY_SKILLS.gunner.damage*deployStacks(u);   // Приціл (Deploy-скіл мушкетерки)
            if(u.classId==='warrior'){v+=warriorBerserk(u);if((u.bannerLeft??0)>0)v+=u.bannerDamage??0;}   // Берсерк, Під знаменом (воїн)
            if(u.classId==='archer')v+=hunterFreshBlood(u);          // Свіжа кров (мисливець)
            if(u.classId==='bard')v+=skaldGrief(u,'damage');          // Плач (скальд): Скорбота
            break;
        case 'rate':
            if(isDeployed(u))v+=perkN(u,'mage.storm')/100;        // Вогняний штурм: у Deployment
            if(perkStyle(u)==='smash')v+=1/1.15-1;                  // Удар з усієї сили: швидкість атаки −15%
            if((u.wrathLeft??0)>0)v+=u.wrathRate??0;                // Праведний гнів
            if((u.protectLeft??0)>0)v+=u.protectRate??0;            // «Я захищу!»
            if((u.windLeft??0)>0)v+=u.windRate??0;                  // Наче вітер (самурай)
            if(perkStyle(u)==='wedge')v+=ROGUE_PERKS.wedge.rate;      // Клин (розбійниця): +20% швидкості атаки
            v+=perkN(u,'rogue.agility',undefined,'r')/100;          // Спритність (розбійниця)
            if((u.gf?.volley??0)>0)v+=GUNNER_PERKS.volley.rate;       // Розстріл (мушкетерка): +100% на 5 АА
            if(u.gf?.stealth)v+=GUNNER_PERKS.sniper.rate;             // Снайпер (мушкетерка): +25% у стелсі
            v-=perkN(u,'gunner.allin')/100;                         // Ва-банк (мушкетерка): −швидкість атаки
            if(u.classId==='warrior'){
                if(perkStyle(u)==='rupture')v+=1/(1+WARRIOR_PERKS.rupture.rate)-1;   // Розлом: швидкість атаки −20%
                v+=warriorFrenzyRate(u)+warriorBerserk(u);   // Шаленство, Берсерк
            }
            v+=hunterThrillRate(u);                                 // Мисливський азарт (мисливець)
            if((u.herbsLeft??0)>0)v+=HUNTER_PERKS.herbs.rate;         // Польові трави (мисливець)
            if((u.hornLeft??0)>0)v+=HUNTER_PERKS.horn.rate;           // Мисливський ріг (мисливець)
            v+=PERKS_LIVE?PERKS_LIVE.skald.sagaRate():0;              // Сага (скальд): +ША загону за строфу
            if(u.classId==='bard')v+=skaldGrief(u,'rate');             // Плач (скальд): Скорбота
            break;
        case 'range':
            if(MELEE_REACH_CLASSES.has(u.classId))v+=meleeReach(u)-1;  // Віщування норн (скальд): дальність мілі
            break;
    }
    return v;
}
// ─────────── перезарядки бафів ───────────
// Де кожен баф із перезарядкою тримає свій відлік (секунди до наступної активації): st — об'єкт стану на коті, key — поле,
// sub — вкладений словник (маг: casts[id]). auto — чистий автокаст «раз на N с» без власної умови (для Щитової стіни скальда);
// баф з умовою (вороги поруч, Deployment, ХП) — auto:false. Перезарядки-мітки часу (…Ready) сюди не входять.
var PERK_TIMERS = Object.freeze([
    {id:'mage.ritual', st:'mf', sub:'casts', key:'mage.ritual', auto:true}, {id:'mage.vortex', st:'mf', sub:'casts', key:'mage.vortex', auto:true},
    {id:'mage.meteor', st:'mf', sub:'casts', key:'mage.meteor', auto:true}, {id:'mage.salamander', st:'mf', sub:'casts', key:'mage.salamander', auto:true},
    {id:'mage.livefire', st:'mf', sub:'casts', key:'mage.livefire', auto:true},
    {id:'knight.bulwark', st:'kp', key:'bulwark', auto:true},
    {id:'swordsman.yokogiri', st:'sf', key:'yoko', auto:true},
    {id:'rogue.fan', st:'rf', key:'fan', auto:true}, {id:'rogue.bomb', st:'rf', key:'bomb', auto:true}, {id:'rogue.hunt', st:'rf', key:'huntCd', auto:false},
    {id:'priest.paths', st:'pf', key:'paths', auto:true}, {id:'priest.retribution', st:'pf', key:'retri', auto:true}, {id:'priest.blessed', st:'pf', key:'blessed', auto:true},
    {id:'gunner.volley', st:'gf', key:'volleyCd', auto:true}, {id:'gunner.deadshot', st:'gf', key:'deadshot', auto:true},
    {id:'gunner.arsenal', st:'gf', key:'arsenal', auto:true}, {id:'gunner.bomb', st:'gf', key:'bomb', auto:true},
    {id:'warrior.axe', st:'wf', key:'axe', auto:true}, {id:'warrior.warcry', st:'wf', key:'warcry', auto:false}, {id:'warrior.leap', st:'wf', key:'leap', auto:false},
    {id:'warrior.slam', st:'wf', key:'slam', auto:false}, {id:'warrior.guardian', st:'wf', key:'guardian', auto:false},
    {id:'archer.share', st:'hf', key:'share', auto:true}, {id:'archer.herbs', st:'hf', key:'herbs', auto:true}, {id:'archer.net', st:'hf', key:'net', auto:true},
    {id:'archer.trap', st:'hf', key:'trap', auto:true}, {id:'archer.hawk', st:'hf', key:'hawk', auto:true},
    {id:'bard.nithstang', st:'sf', key:'nith', auto:true}, {id:'bard.oath', st:'sf', key:'oath', auto:false}
]);
// Відлік бафа починає новий цикл, коли зростає більше ніж на стільки секунд (повтори спроби — .2–.5 с — не рахуються).
var PERK_CAST_JUMP=1;
function perkTimerHost(u,t){const s=u?.[t.st];if(!s)return null;return t.sub?s[t.sub]??null:s;}
function perkTimerList(u){return u?.classId?PERK_TIMERS.filter(t=>t.id.startsWith(u.classId+'.')&&perkHas(u,t.id)):[];}
// Змінює всі поточні перезарядки бафів кота: f(секунди) → нові секунди. Готові (≤0) не чіпає.
function cutPerkTimers(u,f){
    for(const t of perkTimerList(u)){const h=perkTimerHost(u,t);if(!h||!(h[t.key]>0))continue;h[t.key]=Math.max(0,f(h[t.key]));if(u.perkTimerSeen)u.perkTimerSeen[t.id]=h[t.key];}
}
// Скальд «Віщування норн»: мілі-коти загону отримують більший розмір і дальність АА, бафів і їхніх ефектів.
var MELEE_REACH_CLASSES=new Set(['knight','warrior','swordsman','rogue']);
function meleeReach(u){
    if(!MELEE_REACH_CLASSES.has(u?.classId))return 1;
    return 1+(PERKS_LIVE?PERKS_LIVE.best('bard.norns')/100:0);
}
// Остання створена система бафів (одна на симуляцію) — для meleeReach і Саги, які кличуть без доступу до sim.
var PERKS_LIVE=null;
var PERK_GROUND_TICK=.25;
var PerkSystem = class {
    constructor(sim){
        this.sim=sim;this.squad=sim.squad;this.enemies=sim.enemies;this.combat=sim.combat;this.skills=sim.combat.skills;this.bus=sim.bus;
        this.grounds=[];this.pillars=[];this.waves=[];this.aggroTick=0;
        this.squad.perks=this;this.enemies.perks=this;this.combat.perks=this;PERKS_LIVE=this;
        this.squad.leader.isSquadLeader=true;                    // картки з notLeader лідеру не пропонуються
        this.mage=new MagePerks(this);
        this.knight=new KnightPerks(this);
        this.samurai=new SamuraiPerks(this);
        this.rogue=new RoguePerks(this);
        this.priest=new PriestPerks(this);
        this.gunner=new GunnerPerks(this);
        this.warrior=new WarriorPerks(this);
        this.hunter=new HunterPerks(this);
        this.skald=new SkaldPerks(this);
        this.deploy=new DeploySkills(this);                     // Deploy-скіли всіх класів (gameplay/deploy-skills.js)
        this.bus.on('damage',e=>{if(e.kind==='enemy'&&e.lethal)this.onKill(e);});
    }
    get units(){return [this.squad.leader,...this.squad.aliveUnits()].filter(u=>u.classId&&!u.dead&&u.hp>0&&u.mode!=='down');}
    with(id){return this.units.filter(u=>perkHas(u,id));}
    best(id){let b=0;for(const u of this.with(id))b=Math.max(b,perkN(u,id));return b;}
    aa(u){return (HERO_CLASSES[u.classId]?.attack?.damage??0)*formationStats(this.squad,u).damage;}
    hit(owner,e,amount,kick=0,source='perk'){if(!e||e.dead||!(amount>0))return 0;return this.enemies.hurt(e,rollDamage(amount,this.squad,this.sim.rng,owner),owner?.x??e.x,owner?.y??e.y,kick,source,owner?attackOrigin(owner):null,LAST_DAMAGE_ROLL_CRIT)??0;}
    near(x,y,r,n=24){return this.combat.nearestEnemies(x,y,r,n);}
    fx(u,kind,x,y,r,tx=x,ty=y,life=.5){this.skills.fx(u,kind,x,y,r,tx,ty,life);}
    clear(){this.grounds.length=0;this.pillars.length=0;this.waves.length=0;this.mage.clear();this.knight.clear();this.samurai.clear();this.rogue.clear();this.priest.clear();this.gunner.clear();this.warrior.clear();this.hunter.clear();this.skald.clear();this.deploy.clear();}
    onPicked(u,id){this.fx(u,'perkLevel',u.x,u.y,18,u.x,u.y,.8);}
    // ─────────── стилі АА ───────────
    // Без базового циклу анімації: маг під даром фенікса.
    // Стилі, що самі ведуть удари (АА лише «чекає» з atkCd .1): без цього цикл анімації АА запускався б кожні 0.1 с
    // і кіт безперервно махав зброєю — Клинок мандрівника самурая, Клин і Нічне полювання розбійниці.
    suppressBasic(u){
        if(u.mf?.phoenix)return true;
        if(u.classId==='swordsman'&&perkStyle(u)==='wanderer')return true;
        if(u.classId==='rogue'&&(perkStyle(u)==='wedge'||!!u.rf?.hunt))return true;
        if(u.classId==='gunner'&&this.gunner.busy(u))return true;
        return false;
    }
    // Повертає true, якщо АА повністю оброблена тут.
    basicAttack(u,attack,stats){
        if(u.classId==='mage')return this.mage.basicAttack(u,attack,stats);
        if(u.classId==='knight')return this.knight.basicAttack(u,attack,stats);
        if(u.classId==='swordsman')return this.samurai.basicAttack(u,attack,stats);
        if(u.classId==='rogue')return this.rogue.basicAttack(u,attack,stats);
        if(u.classId==='priest')return this.priest.basicAttack(u,attack,stats);
        if(u.classId==='gunner')return this.gunner.basicAttack(u,attack,stats);
        if(u.classId==='warrior')return this.warrior.basicAttack(u,attack,stats);
        if(u.classId==='archer')return this.hunter.basicAttack(u,attack,stats);
        if(u.classId==='bard')return this.skald.basicAttack(u,attack,stats);
        return false;
    }
    // Множник шкоди й відкидання звичайної АА (булава, куля) — зараз без змін.
    basicMult(u,target){return {m:1,kick:1};}
    onBasicHit(u,e){if(u.classId==='mage')this.mage.onAAHit(u,e);if(u.classId==='knight')this.knight.onAAHit(u,e);}
    stun(e,t){if(e.dead)return;this.enemies.slow(e,.05,t);if(!ENEMY_DEFS[e.defId]?.bossTier&&(e.state==='windup'||e.state==='lunge')){e.state='chase';e.stateTime=0;e.hitCd=Math.max(e.hitCd,t);}}
    // ─────────── шкода по ворогах ───────────
    enemyDamageMult(e,attacker,source){return this.mage.enemyDamageMult(e,attacker)*this.knight.enemyDamageMult(e)*this.samurai.enemyDamageMult(attacker,source)*this.deploy.enemyDamageMult(e,attacker)*this.warrior.enemyDamageMult(e,attacker,source)*this.hunter.enemyDamageMult(e,attacker,source)*this.skald.enemyDamageMult(e,attacker,source);}
    // ─────────── снаряди, вбивства ───────────
    onProjectile(p,u){}
    onProjectileHit(p,e){const u=p.sourceUnit;if(u?.classId==='mage')this.mage.onAAHit(u,e);if(u?.classId==='knight'&&p.visual==='hammer')this.knight.onHammerHit(u,e);this.warrior.onProjectileHit(p,e);this.deploy.onProjectileHit(p,e);if(p.sourceClass==='archer'&&p.sourceUnit)this.hunter.onArrowHit(p.sourceUnit,e,p);if(p.sourceClass==='bard'&&p.sourceUnit)this.skald.onNoteHit(p.sourceUnit,e,p);}
    onEnemyKilled(e){this.mage.onEnemyKilled(e);this.rogue.onEnemyKilled(e);this.hunter.onEnemyKilled(e);}
    onKill(e){this.mage.onKill(e);this.samurai.onKill(e);this.rogue.onKill(e);this.gunner.onKill(e);}
    onCrit(u){this.mage.onCrit(u);}
    // Старий автокаст мага (LEGACY_COMBAT) кличе цей хук — нові бафи його не використовують.
    afterMageCast(){}
    // ─────────── шкода по котах ───────────
    // Повертає змінену шкоду (до щитів).
    incoming(u,damage,ax,ay,source){
        let d=this.mage.incoming(u,damage);if(d<=0)return 0;
        d=this.knight.incoming(u,d,source);if(d<=0)return 0;
        d=this.samurai.incoming(u,d);if(d<=0)return 0;
        d=this.warrior.incoming(u,d);if(d<=0)return 0;
        d=this.skald.incoming(u,d,ax,ay,source);if(d<=0)return 0;
        return d;
    }
    // Множник вхідної шкоди від карток (без побічних дій) — для показу стату Defence у досьє.
    incomingMult(u){return this.warrior.hardenMult(u)*this.skald.incomingMult(u);}
    afterDamaged(u,dealt,ax,ay,source){if(dealt>0){this.skald.afterDamaged(u,dealt,ax,ay,source);this.knight.afterDamaged(u,dealt);this.samurai.afterDamaged(u,dealt);this.deploy.afterDamaged(u);}}
    // Де малювати кота замість його позиції (Блискавичний удар самурая із загону).
    viewOverride(u){return this.samurai.viewOverride(u)??this.rogue.viewOverride(u)??this.gunner.viewOverride(u);}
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
        this.updateGrounds(dt);this.mage.update(dt);this.knight.update(dt);this.samurai.update(dt);this.rogue.update(dt);this.priest.update(dt);this.gunner.update(dt);this.warrior.update(dt);this.hunter.update(dt);this.skald.update(dt);this.deploy.update(dt);
        this.scanPerkCasts();
    }
    // Хто з котів щойно активував баф із перезарядкою: відлік стрибнув угору → подія perkCast (Щитова стіна й Сага скальда).
    scanPerkCasts(){
        for(const u of this.units){
            const seen=u.perkTimerSeen??={};
            for(const t of perkTimerList(u)){
                const h=perkTimerHost(u,t);if(!h||!Number.isFinite(h[t.key]))continue;
                const was=seen[t.id];seen[t.id]=h[t.key];
                if(was!==undefined&&h[t.key]-was>PERK_CAST_JUMP)this.bus.emit('perkCast',{unitId:u.id,classId:u.classId,id:t.id,auto:t.auto,x:u.x,y:u.y});
            }
        }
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
