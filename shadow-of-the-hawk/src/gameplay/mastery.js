// RC37: finite, per-character in-run mastery. No XP from debug clears or damage.
// Values are per acquired rank (L2..5), not per frame. Additive upgrades have explicit caps.
var MASTERY_DEFS = Object.freeze({
 knight:{a:['Paladin','Паладин',{ward:.18,leaderCd:.045,guardArc:.08}],b:['Bastion','Бастион',{fieldRadius:.07,fieldLife:.5,ward:.12,cc:.08}]},
 warrior:{a:['Berserker','Берсерк',{damage:.09,pathTime:.25,leaderCd:.045}],b:['Breaker','Разрушитель',{range:.06,cc:.10,skillCd:.045,targets:.5}]},
 swordsman:{a:['Iai','Иай',{damage:.07,pathTime:.25,pathRadius:.06,leaderCd:.04}],b:['Duelist','Дуэлянт',{range:.07,cc:.10,skillCd:.045,targets:.5}]},
 rogue:{a:['Assassin','Ассасин',{damage:.11,rate:.04,skillCd:.04}],b:['Phantom','Фантом',{cc:.10,range:.05,decoys:.75,commandTime:.25}]},
 archer:{a:['Pathfinder','Следопыт',{damage:.06,markTime:.5,rate:.05,skillCd:.035}],b:['Trapper','Ловчий',{traps:.5,fieldLife:.5,cc:.08,pathTime:.25}]},
 mage:{a:['Pyromancer','Пиромант',{damage:.11,pathRadius:.07,pathTime:.25}],b:['Spellweaver','Заклинатель',{fieldRadius:.08,fieldLife:.5,skillCd:.045,targets:.5}]},
 priest:{a:['Healer','Целитель',{healing:.13,skillCd:.045,rescueHeal:.12}],b:['Keeper','Хранитель',{ward:.18,fieldRadius:.08,fieldLife:.5,commandTime:.25}]},
 gunner:{a:['Sharpshooter','Снайпер',{damage:.12,rate:.035,leaderCd:.045}],b:['Cannoneer','Канонир',{targets:.75,range:.06,skillCd:.04,cc:.08}]},
 bard:{a:['Maestro','Маэстро',{fieldRadius:.08,fieldLife:.5,commandTime:.25,skillCd:.04}],b:['War singer','Военный певец',{song:.06,range:.06,cc:.08,leaderCd:.04}]}
});
var MASTERY_CAPSTONES=Object.freeze({
 knight:['Shield relay: shields up to 3 nearby allies on a successful cast.','Эстафета щитов: после каста защищает до 3 союзников рядом.'],
 warrior:['Rupture wave: displaces up to 5 additional nearby enemies.','Ударная волна: отталкивает до 5 дополнительных врагов рядом.'],
 swordsman:['Flash of steel: interrupts up to 4 attacking enemies near the target.','Вспышка стали: прерывает до 4 атакующих врагов рядом с целью.'],
 rogue:['Smoke screen: slows up to 5 enemies around the cast target.','Дымовая завеса: замедляет до 5 врагов вокруг цели каста.'],
 archer:['Hunting net: slows up to 5 enemies around the marked target.','Охотничья сеть: замедляет до 5 врагов вокруг метки.'],
 mage:['Ember burst: ignites up to 6 enemies. Pyromancer: meteor lands after 0.30s (8 base damage, up to 4 targets).','Вспышка углей: поджигает до 6 врагов. Пиромант: метеор падает через 0,30 с (8 базового урона, до 4 целей).'],
 priest:['Aegis: gives a temporary shield to up to 4 allies near the cast.','Эгида: временный щит до 4 союзникам рядом с кастом.'],
 gunner:['Suppressive fire: suppresses up to 6 enemies in the firing corridor.','Огонь на подавление: контроль до 6 врагов в коридоре выстрела.'],
 bard:['Encore: wards up to 4 allies who have a song charge.','На бис: защищает до 4 союзников с зарядом гимна.']
});
function masteryRank(u){return Math.max(0,Math.min(4,(u?.mastery?.level??1)-1));}
// Старі гілки a/b більше не видаються; бонуси тепер дають картки (perks.js).
function masteryValue(u,key){return (MASTERY_DEFS[u?.classId]?.[u?.mastery?.branch]?.[2]?.[key]??0)*masteryRank(u)+perkMasteryBonus(u,key);}
function masteryMultiplier(u,key){return 1+masteryValue(u,key);}
function masteryExtra(u,key){return Math.floor(masteryValue(u,key)+1e-7);}
// RC37.90: номінали кульок EXP (як у EFB RC37.81), від більшого до меншого.
var XP_ORB_TIERS=Object.freeze([50,10,5,2,1]);
function xpOrbValue(e,time,roll){
    const d=ENEMY_DEFS[e.defId];
    if(d?.bossTier>=2)return 50;if(d?.bossTier===1)return 10;if(e.elite)return 5;
    if(['wildBoar','gnollRaider','gnollSkirmisher','koboldSpear','direWolf','huskGuard','graveHusk'].includes(e.defId))return 2;
    return time>=240&&roll<Math.min(.25,(time-240)/1440)?2:1;
}
// VS early progression: total XP at levels 5, 10, 15, 20 = 80, 405, 980, 1805.
// Compress those milestones into four whole-squad purchases. Later catch-up (debug roster additions) retains the final price.
var SQUAD_XP_COSTS=Object.freeze([80,325,575,825]);
// Рівні котів і картки. Шкала XP загону наповнюється сферами; повна шкала — рівень для одного кота
// (гравець обирає, кому), і цей кіт обирає 1 з 3 карток свого пулу. Вибір можна відкласти до сейф-зони.
function perkState(u){return u.perk??={level:1,style:null,ranks:{},banished:[],pity:0,offer:null};}
function perkPool(u,forKey=false){
    const p=perkState(u),cls=u.classId,full=PERK_FULL_CLASSES.has(cls),style=perkStyle(u);
    return PERK_DEFS.filter(d=>{
        if(d.cls!==cls&&!(d.cls==='*'&&!full))return false;
        if(d.disabled)return false;                                  // картка поки без ефекту в грі (напр. «Зачарування»: артефактів ще нема)
        if(p.banished.includes(d.id)||perkRank(u,d.id)>=d.max)return false;
        if(d.notLeader&&u.isSquadLeader)return false;              // картка не для лідера (напр. «Я їх затримаю»)
        if(d.leaderOnly&&!u.isSquadLeader)return false;            // картка лише для лідера (напр. «Злива стріл» мисливця)
        if(d.requires&&!perkHas(u,d.requires))return false;          // відкривається іншою карткою («Вибуховий арсенал» після «Бомби»)
        if(d.requiresGroup&&!Object.keys(p.ranks).some(id=>PERK_BY_ID[id]?.group===d.requiresGroup))return false;   // відкривається будь-якою карткою групи
        if(d.followOnly)return false;                                // лише в обов'язковому виборі одразу після батьківської картки (Аугменти «Військового арсеналу»)
        if(d.followUp&&perkRank(u,d.id)>0&&!perkFollowChosen(u,d))return false;   // ранги «Військового арсеналу» — лише після вибору Аугменту
        if(d.group&&Object.keys(p.ranks).some(id=>id!==d.id&&PERK_BY_ID[id]?.group===d.group))return false;   // лише одна картка з групи
        if(d.kind==='key')return forKey;
        if(forKey)return false;
        if(d.kind==='style')return !p.style||p.style===d.style;
        if(d.kind==='aa')return d.style===style;
        return true;
    });
}
// М'який ухил до білда: спільні теги з уже взятими картками підвищують вагу; стиль — рідкісний, але з pity.
function perkWeight(u,d){
    const p=perkState(u);let w=d.kind==='style'?PERK_RULES.styleWeight+PERK_RULES.stylePity*p.pity:1;
    const owned=new Set(Object.keys(p.ranks).flatMap(id=>PERK_BY_ID[id]?.tags??[]));
    return w*(1+PERK_RULES.tagWeight*d.tags.filter(t=>owned.has(t)).length);
}
function perkPickWeighted(list,u,rng){
    const total=list.reduce((s,d)=>s+perkWeight(u,d),0);if(!list.length||total<=0)return null;
    let x=rng.next()*total;for(const d of list){x-=perkWeight(u,d);if(x<=0)return d;}return list.at(-1);
}
function perkMakeOffer(u,rng,exclude=[]){
    const p=perkState(u),next=p.level+1,cards=[];
    const take=(pool)=>{const d=perkPickWeighted(pool.filter(d=>!cards.includes(d.id)&&!exclude.includes(d.id)),u,rng);if(d)cards.push(d.id);return !!d;};
    if(PERK_RULES.keyLevels.includes(next))take(perkPool(u,true));
    while(cards.length<PERK_RULES.offerSize&&take(perkPool(u)));
    // Pity: кожна видача без картки стилю підвищує її вагу наступного разу.
    if(!p.style&&perkPool(u).some(d=>d.kind==='style')&&!cards.some(id=>PERK_BY_ID[id].kind==='style'))p.pity++;
    p.offer=cards;return cards;
}
// Картка з followUp (напр. «Військовий арсенал»): одразу після неї — обов'язковий безкоштовний вибір 1 з карток групи (Аугменти).
function perkFollowChosen(u,d){const p=perkState(u);return Object.keys(p.ranks).some(id=>PERK_BY_ID[id]?.group===d.followUp);}
function perkFollowOffer(u,d){return PERK_DEFS.filter(x=>x.group===d.followUp&&x.cls===u.classId&&!x.disabled).map(x=>x.id);}
function perkApply(u,id){
    const p=perkState(u),d=PERK_BY_ID[id];if(!d)return false;
    p.ranks[id]=(p.ranks[id]??0)+1;
    if(d.kind==='style'){p.style=d.style;p.pity=0;}
    p.level++;p.offer=null;return true;
}
// Ціна наступного рівня кота росте з його рівнем: 30, 45, 68, 101, 152, 228, 342, 513 …
function perkLevelCost(u){return Math.round(PERK_RULES.levelCost*PERK_RULES.levelGrowth**(((u?.perk?.level)??1)-1));}
var RunMastery = class {
    enabled=false; xp=0; spent=0; pending=null; fullNotified=false;
    safeRerolls=0; safeBanishes=0; bonusRerolls=0; safeZoneId=null; freeAnywhere=false;
    orbs = [];
    constructor(sim){this.sim=sim;this.rng=new SeededRandom(((sim.arena?.seed??1)*7919+13)>>>0);sim.bus.on('enemyDied',e=>this.drop(e.x,e.y,e));}
    drop(x,y,e=null) {
        if(!this.enabled||this.sim.gameOver||!Number.isFinite(x)||!Number.isFinite(y)||!this.eligible().length)return;
        // Лут увімкнено: кульки номіналом 1/2/5/10/50 (еліта 5, мінібос 10, бос 50); сусідні зливаються без втрат.
        if(this.sim.loot?.enabled&&e){
            let value=xpOrbValue(e,this.sim.time,this.rng.next());
            for(let i=this.orbs.length-1;i>=0;i--){const o=this.orbs[i];if((o.x-x)**2+(o.y-y)**2>25||!this.sim.enemies.lineClear(o.x,o.y,x,y))continue;value+=o.value;this.orbs.splice(i,1);}
            for(const v of XP_ORB_TIERS)while(value>=v){this.orbs.push({x,y,value:v,phase:this.rng.next()});value-=v;}
            return;
        }
        // Merge only close, unobstructed drops to limit clutter, preserving all XP.
        const nearby=this.orbs.find(o=>(o.x-x)**2+(o.y-y)**2<=25&&this.sim.enemies.lineClear(o.x,o.y,x,y));
        if(nearby)nearby.value++;
        else this.orbs.push({x,y,value:1});
    }
    updatePickups(dt) {
        this.updateSafeZone();
        if(!this.enabled||this.pending||this.sim.gameOver||!this.orbs.length)return;
        if(!this.eligible().length){this.orbs.length=0;return;}
        const q=this.sim.squad;
        const collectors=[q.leader,...q.aliveUnits()].filter(u=>!u.dead&&u.hp>0&&u.mode!=='down');
        let earned=0, write=0;
        for(const orb of this.orbs){
            let target=null, best=(this.sim.loot?.enabled?this.sim.loot.pickupRadius(26):26)**2;
            for(const u of collectors){
                const d=(u.x-orb.x)**2+(u.y-orb.y)**2;
                if(d<=best&&this.sim.enemies.lineClear(orb.x,orb.y,u.x,u.y)){target=u;best=d;}
            }
            if(target){
                const distance=Math.sqrt(best), reach=(target===q.leader?q.cfg.leaderRadius:q.cfg.unitRadius)+3;
                const step=Math.min(distance,145*dt);
                if(distance<=reach+step){
                    earned+=orb.value;
                    this.sim.bus.emit('xpCollected',{x:orb.x,y:orb.y,unitId:target.id,amount:orb.value});
                    continue;
                }
                orb.x+=(target.x-orb.x)*step/distance;
                orb.y+=(target.y-orb.y)*step/distance;
            }
            this.orbs[write++]=orb;
        }
        this.orbs.length=write;
        if(earned)this.earn(earned);
    }
    heroes(){return [this.sim.squad.leader,...this.sim.squad.aliveUnits()].filter(u=>u.classId&&HERO_CLASSES[u.classId]&&!u.dead&&u.hp>0&&u.mode!=='down');}
    // Рівень «загону» для складності ворогів (як старі 4 покупки, макс. 5).
    get level(){return Math.min(5,1+Math.floor(this.spent/3));}
    eligible(){return this.heroes().filter(u=>u.perk?.follow||perkPool(u).length>0||perkPool(u,true).length>0);}
    costFor(u){return perkLevelCost(u);}
    // Дев-лаба: perk.free — безкоштовні рівні кота (вибір картки без витрати EXP).
    affordable(u){return !!u?.perk?.follow||(u?.perk?.free??0)>0||this.xp>=this.costFor(u);}
    grantFreeLevels(units,n){let any=false;for(const u of units){if(!this.eligible().includes(u))continue;const p=perkState(u);p.free=(p.free??0)+n;any=true;}return any;}
    // Рівень назад на 1 (картки лишаються), EXP і лічильник покупок — з нуля.
    resetLevels(units){for(const u of units){const p=perkState(u);p.level=1;p.free=0;p.offer=null;}this.xp=0;this.spent=0;this.fullNotified=false;this.pending=null;}
    // Усі картки геть: стан бафів, рівень 1, стан класових систем бафів (u.sf/u.mf/u.kp/u.rf) з нуля.
    resetPerks(units){for(const u of units){u.perk=null;perkState(u);delete u.sf;delete u.mf;delete u.kp;delete u.rf;}this.pending=null;}
    // Місткість шкали: на старті ≈3 рівні, у лейті — ледве 1 рівень найдорожчого кота.
    get cap(){
        const most=Math.max(0,...this.eligible().map(u=>this.costFor(u)));
        return Math.max(PERK_RULES.capBase+PERK_RULES.capPerLevel*this.spent,Math.ceil(most*PERK_RULES.capOverCost));
    }
    // Сумісність: ціна найдешевшого доступного рівня.
    get cost(){const list=this.eligible();return list.length?Math.min(...list.map(u=>this.costFor(u))):this.cap;}
    earn(amount){
        if(!this.enabled||this.sim.gameOver||!Number.isFinite(amount)||amount<=0||!this.eligible().length)return;
        this.xp=Math.min(this.cap,this.xp+Math.floor(amount*(this.sim.loot?.xpMult?.()??1)+1e-9));
        // Шкала заповнилась — меню відкривається саме (один раз, поки її не витратять).
        if(this.xp>=this.cap&&!this.fullNotified){this.fullNotified=true;this.open();}
    }
    // Меню прокачки: кнопкою/клавішею L або само при повній шкалі. Бій на паузі, поки воно відкрите.
    open(){
        if(!this.enabled||this.pending||this.sim.gameOver||!this.eligible().length)return false;
        const units=this.eligible();
        this.pending={units,unit:units.find(u=>this.affordable(u))??units[0]};
        this.select(this.pending.unit);return true;
    }
    close(){if(!this.pending)return false;this.pending=null;if(this.xp<this.cap)this.fullNotified=false;return true;}
    select(unit){const p=this.pending;if(!p||!p.units.includes(unit))return false;p.unit=unit;if(!perkState(unit).offer)perkMakeOffer(unit,this.rng);return true;}
    choose(unit,id){
        const p=this.pending;if(!p||this.sim.gameOver||p.unit!==unit||!perkState(unit).offer?.includes(id))return false;
        const fs=perkState(unit);
        // Обов'язковий вибір після батьківської картки: безкоштовно й без рівня.
        if(fs.follow&&PERK_BY_ID[id]?.group===fs.follow){
            fs.ranks[id]=1;fs.follow=null;fs.offer=null;
            this.sim.bus.emit('masteryUp',{unitId:unit.id,classId:unit.classId,level:unit.perk.level,perk:id});this.sim.perks?.onPicked(unit,id);
            p.units=this.eligible();if(!p.units.includes(unit)){p.unit=p.units[0]??null;}
            if(p.unit&&!perkState(p.unit).offer)perkMakeOffer(p.unit,this.rng);
            return true;
        }
        if(!this.affordable(unit))return false;
        const s=perkState(unit);if((s.free??0)>0)s.free--;else this.xp-=this.costFor(unit);this.spent++;
        perkApply(unit,id);
        const def=PERK_BY_ID[id];
        if(def?.followUp&&!perkFollowChosen(unit,def)){const s2=perkState(unit);s2.follow=def.followUp;s2.offer=perkFollowOffer(unit,def);}
        if(this.xp<this.cap)this.fullNotified=false;
        this.sim.bus.emit('masteryUp',{unitId:unit.id,classId:unit.classId,level:unit.perk.level,perk:id});
        this.sim.perks?.onPicked(unit,id);
        // Меню лишається відкритим: можна купити ще, поки вистачає EXP.
        p.units=this.eligible();if(!p.units.includes(unit)){p.unit=p.units[0]??null;}
        if(p.unit&&!perkState(p.unit).offer)perkMakeOffer(p.unit,this.rng);
        return true;
    }
    get safe(){const h=this.sim.squad.leader;return this.freeAnywhere||!!this.sim.enemies.expeditionSafe?.(h.x,h.y);}
    // Реролли з благословення ельфа (bonusRerolls) працюють будь-де; у сейф-зоні спершу витрачаються безкоштовні.
    canReroll(){return (this.safe&&(this.freeAnywhere||this.safeRerolls>0))||(this.bonusRerolls??0)>0;}
    canBanish(){return this.safe&&(this.freeAnywhere||this.safeBanishes>0);}
    reroll(unit){const p=this.pending;if(!p||p.unit!==unit||!this.canReroll()||perkState(unit).follow)return false;const old=perkState(unit).offer??[];perkMakeOffer(unit,this.rng,old.length<perkPool(unit).length?old:[]);if(this.freeAnywhere&&this.safe)return true;if(this.safe&&this.safeRerolls>0)this.safeRerolls--;else this.bonusRerolls--;return true;}
    banish(unit,id){
        const p=this.pending,s=perkState(unit);if(!p||p.unit!==unit||!s.offer?.includes(id)||!this.canBanish()||s.follow)return false;
        s.banished.push(id);s.offer=s.offer.filter(x=>x!==id);
        const d=perkPickWeighted((PERK_BY_ID[id].kind==='key'?perkPool(unit,true):perkPool(unit)).filter(d=>!s.offer.includes(d.id)),unit,this.rng);if(d)s.offer.push(d.id);
        // Усі стилі вигнано — pity більше не росте.
        if(!perkPool(unit).some(d=>d.kind==='style'))s.pity=0;
        if(!this.freeAnywhere)this.safeBanishes--;return true;
    }
    // Кожен новий візит у дружню зону поповнює reroll/banish і відкриває меню, якщо є що купити.
    updateSafeZone(){
        const h=this.sim.squad.leader,z=(this.sim.arena?.zones??[]).find(z=>z.kind==='friendly'&&Math.hypot(z.x-h.x,z.y-h.y)<z.r);
        const id=z?.id??null;
        if(id&&id!==this.safeZoneId){this.safeRerolls=PERK_RULES.safeRerolls;this.safeBanishes=PERK_RULES.safeBanishes;if(this.enabled&&!this.pending&&this.eligible().some(u=>this.affordable(u)))this.open();}
        this.safeZoneId=id;
    }
    refresh(){const p=this.pending;if(!p)return;
        if(this.sim.gameOver){this.pending=null;return;}
        const valid=this.eligible();p.units=p.units.filter(u=>valid.includes(u));
        if(p.unit&&!valid.includes(p.unit))p.unit=p.units[0]??null;
        if(!p.units.length)this.pending=null;
    }
};
