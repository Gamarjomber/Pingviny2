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
function masteryValue(u,key){return (MASTERY_DEFS[u?.classId]?.[u?.mastery?.branch]?.[2]?.[key]??0)*masteryRank(u);}
function masteryMultiplier(u,key){return 1+masteryValue(u,key);}
function masteryExtra(u,key){return Math.floor(masteryValue(u,key)+1e-7);}
// VS early progression: total XP at levels 5, 10, 15, 20 = 80, 405, 980, 1805.
// Compress those milestones into four whole-squad purchases. Later catch-up (debug roster additions) retains the final price.
var SQUAD_XP_COSTS=Object.freeze([80,325,575,825]);
// One XP payment buys a full squad level-up. Choices are staged until all eligible heroes are assigned.
var RunMastery = class {
    enabled=false; xp=0; spent=0; pending=null;
    orbs = [];
    constructor(sim){this.sim=sim;sim.bus.on('enemyDied',e=>this.drop(e.x,e.y));}
    drop(x,y) {
        if(!this.enabled||this.sim.gameOver||!Number.isFinite(x)||!Number.isFinite(y)||!this.eligible().length)return;
        // Merge only close, unobstructed drops to limit clutter, preserving all XP.
        const nearby=this.orbs.find(o=>(o.x-x)**2+(o.y-y)**2<=25&&this.sim.enemies.lineClear(o.x,o.y,x,y));
        if(nearby)nearby.value++;
        else this.orbs.push({x,y,value:1});
    }
    updatePickups(dt) {
        if(!this.enabled||this.pending||this.sim.gameOver||!this.orbs.length)return;
        if(!this.eligible().length){this.orbs.length=0;return;}
        const q=this.sim.squad;
        const collectors=[q.leader,...q.aliveUnits()].filter(u=>!u.dead&&u.hp>0&&u.mode!=='down');
        let earned=0, write=0;
        for(const orb of this.orbs){
            let target=null, best=26*26;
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
    heroes(){return [this.sim.squad.leader,...this.sim.squad.aliveUnits()].filter(u=>u.classId&&MASTERY_DEFS[u.classId]&&!u.dead&&u.hp>0);}
    get level(){return 1+this.spent;}
    get cost(){return SQUAD_XP_COSTS[Math.min(this.spent,SQUAD_XP_COSTS.length-1)];}
    eligible(){return this.heroes().filter(u=>masteryRank(u)<4);}
    earn(amount){if(!this.enabled||this.sim.gameOver||!Number.isFinite(amount)||amount<=0||!this.eligible().length)return;this.xp+=Math.floor(amount);this.offer();}
    offer(){if(!this.enabled||this.pending||this.sim.gameOver||this.xp<this.cost)return false;
        const units=this.eligible();if(!units.length)return false;
        this.pending={cost:this.cost,units,choices:new Map()};
        for(const u of units)if(u.mastery?.branch)this.pending.choices.set(u,u.mastery.branch);
        return true;
    }
    refresh(){const p=this.pending;if(!p)return;
        if(this.sim.gameOver){this.pending=null;return;}
        const valid=this.eligible();const units=p.units.filter(u=>valid.includes(u));
        if(units.length===p.units.length)return;
        if(!units.length){this.pending=null;this.offer();return;}
        this.pending={cost:p.cost,units,choices:new Map(units.filter(u=>p.choices.has(u)).map(u=>[u,p.choices.get(u)]))};
    }
    choose(unit,branch){const p=this.pending;if(!p||this.sim.gameOver||!p.units.includes(unit)||!this.eligible().includes(unit))return false;
        if(!['a','b'].includes(branch)||(unit.mastery?.branch&&unit.mastery.branch!==branch))return false;
        p.choices.set(unit,branch);return true;
    }
    get ready(){return !!this.pending&&this.pending.units.length>0&&this.pending.units.every(u=>this.pending.choices.has(u));}
    commit(){this.refresh();const p=this.pending;if(!p||this.sim.gameOver||!this.ready||this.xp<p.cost)return false;
        // Commit once, after every choice is present; no per-hero XP charge.
        const upgrades=p.units.map(u=>({u,branch:p.choices.get(u),level:Math.min(5,(u.mastery?.level??1)+1)}));
        this.xp-=p.cost;this.spent++;this.pending=null;
        for(const {u,branch,level} of upgrades)u.mastery={level,branch};
        for(const {u,branch,level} of upgrades)this.sim.bus.emit('masteryUp',{unitId:u.id,classId:u.classId,level,branch});
        this.offer();return true;
    }
};
