function attackOrigin(u) { return {id:u.id ?? `leader`,x:u.x,y:u.y,detached:u.mode===`hold`,attached:(u.mode===`chain`||u.mode==null)&&!u.unsettled,classId:u.classId}; }
var CombatSystem = class {
    squad;
    enemies;
    world;
    bus;
    rng;
    projectiles = [];
    /** @type {any} бафи котів (gameplay/perks.js) */
    perks = null;
    /** @type {any} пасивки класів */
    passives = null;
    warrior = null;
    skills;
    marks = new Map;
    constructor(squad, enemies, world, eventBus, random) {
        this.squad = squad;
        this.enemies = enemies;
        this.world = world;
        this.bus = eventBus;
        this.rng = random;
        this.skills = new FormationSkills(this);
        this.catalysts = new CatalystSystem(this);
        this.enemies.onCatalystHit = (e,a,source)=>this.catalysts.hit(e,a,source);
        this.bus.on('bossImpact',e=>{
            const stomp=e.kind==='stomp',wall=e.kind==='wall', cls=stomp||wall?'knight':'warrior';
            this.skills.fx({classId:cls},stomp?'bossStomp':wall?'bossWall':'cleave',e.x,e.y,stomp?e.range:wall?e.range:Math.min(88,e.range),e.x+e.dirx*e.range,e.y+e.diry*e.range,.75);
        });
        this.bus.on('dominoImpact',e=>{
            // Reuse original pack artwork at contact, never a debug circle or whole-body tint.
            this.skills.fx({classId:e.burning?'mage':e.classId},e.burning?'fire':'impact',e.x,e.y,e.burning?13:12);
        });
    }
    clear() {
        this.projectiles = [];
        for (const u of [this.squad.leader,...this.squad.aliveUnits()]) {clearBasicCycle(u);u.recoilLeft=0;}
        this.skills.clear();
        this.catalysts.clear();
        for(const e of this.marks.values()) e.markUntil=0;
        this.marks.clear();
    }
    update(dt) {
        const units = this.squad.aliveUnits();
        if (this.squad.leader.classId && !this.squad.leader.dead) units.unshift(this.squad.leader);
        for (const u of units) {
            advanceHeroGait(this.squad,u,dt);
            u.recoilLeft=Math.max(0,(u.recoilLeft??0)-dt);
            const pose=heroAttackArt.get(u);
            if(pose) {pose.remaining-=dt;if(pose.remaining<=0)heroAttackArt.delete(u);}
        }
        for (const [id, e] of this.marks) if (e.dead || e.markUntil <= this.enemies.clock || !units.some(u => u.id === id)) {
            if (e.markOwner === id) e.markUntil = 0;
            this.marks.delete(id);
        }
        this.skills.update(dt, units);
        for (let t of units)
            if(t!==this.squad.leader || t.classId!==`warrior`) this.updateAnimatedUnit(t, dt);
        this.updateProjectiles(dt);
    }
    actionSnapshot(unit) {
        const p=basicCycles.get(unit),g=heroGaits.get(unit),pose=scheduledBasicPose(unit,g?.moving??(unit.mode==='travel'||(unit.speed??0)>5));
        return {phase:p?.phase??null,type:p?.type??null,kind:p?.kind??null,frame:pose?.frame??null,art:pose?.art??null,walkFrame:g?Math.floor(g.phase):null,moving:g?.moving??false};
    }
    updateAnimatedUnit(unit,dt) {
        const attack=HERO_CLASSES[unit.classId]?.attack;
        // Лідерська здібність, що забирає АА (самурай, підготовка пострілу мушкетерки).
        if(this.warrior?.arts?.suppressBasic(unit)||this.passives?.suppressBasic(unit)){if(basicCycles.get(unit)?.type==='basic')clearBasicCycle(unit);return;}
        // Стилі без звичайної АА (жарова корона, відплата) не запускають базовий цикл.
        if(this.perks?.suppressBasic(unit)){if(basicCycles.get(unit)?.type==='basic')clearBasicCycle(unit);this.updateUnit(unit,dt);return;}
        // A ready held cast owns the next animation slot. Finish current basic recovery,
        // but never start another basic before an eligible defensive cast.
        const reserve=this.skills.reserveCast(unit);
        if((basicCycles.get(unit)?.type==='skill')||((unit.skillPose??0)>0&&!basicCycles.has(unit)))return;
        if(reserve&&!basicCycles.has(unit))return;
        // Priest and missing held clips keep the established immediate fallback.
        if(!attack||attack.kind==='heal'||attack.kind==='none'||(!pixelClip(unit,'basic_move')&&!pixelClip(unit,'basic_hold'))){if(basicCycles.get(unit)?.type==='basic')clearBasicCycle(unit);this.updateUnit(unit,dt);return;}
        const stats=formationStats(this.squad,unit),interval=attack.interval/stats.rate;
        unit.atkCd=advanceBasicCycle(unit,(unit.atkCd??0)-dt*(this.squad.tranceTempo().basic-1),dt,interval,
            lead=>reserve?null:this.preparationTarget(unit,attack.range*stats.range,lead,attack.kind==='melee'),
            ()=>{unit.atkCd=0;this.updateUnit(unit,0);return unit.atkCd;});
    }
    preparationTarget(unit,range,lead,approach=false) {
        const current=this.selectTargets(unit,range,1)[0];if(current||!approach)return current;
        const gait=heroGaits.get(unit);if(!gait?.moving)return undefined;
        const travel=Math.min(30,gait.speed*lead),x=unit.x+Math.cos(unit.heading)*travel,y=unit.y+Math.sin(unit.heading)*travel;
        if(!this.enemies.lineClear(unit.x,unit.y,x,y))return undefined;
        return this.nearestEnemies(unit.x,unit.y,range+travel,12).find(e=>Math.hypot(e.x-x,e.y-y)<=range+ENEMY_DEFS[e.defId].radius&&this.enemies.lineClear(x,y,e.x,e.y));
    }
    // Immediate contact primitive, also used by isolated combat diagnostics.
    updateUnit(unit, dt) {
        let definition = HERO_CLASSES[unit.classId];
        if (!definition)
            return;
        let attack = definition.attack;
        unit.atkCd = (unit.atkCd??0) - dt*this.squad.tranceTempo().basic;
        if(unit.atkCd>0){
            if((unit.classId==='warrior' && unit.atkCd<=.26)||(unit.classId==='knight' && unit.atkCd<=.36)){
                const range=attack.range*formationStats(this.squad,unit).range;
                heroWarriorWindup(unit,unit.atkCd,this.selectTargets(unit,range,1)[0]);
            }
            return;
        }
        if(attack.kind===`none`)return;
        const stats = formationStats(this.squad, unit);
        // Хвиля воїна (пасивка) — перед будь-якою іншою АА.
        if (this.passives?.basicAttack(unit, attack, stats)) return;
        // Стиль АА з бафа: стак пасивки — лише за справжній постріл (perkSwing), а не за очікування.
        // Не за перезарядкою: у серії мага (швидкість ×6) вона коротка, і серія не закінчувалась.
        if (this.perks?.basicAttack(unit, attack, stats)) {if(unit.perkSwing){unit.perkSwing=false;this.passives?.afterBasic(unit);}return;}
        if (attack.kind === `heal`) {
            // Лікування АА: 50% атаки жриці + 1% макс. ХП цілі (hero-classes: healAttack, healMaxHp).
            if (this.tryHeal(unit, attack.range * stats.range, target => basicHealAmount(unit, attack, target) * stats.healing)) {
                unit.atkCd = attack.interval / stats.rate;
                return;
            }
            if (!definition.offense)
                return;
            attack = definition.offense;
        }
        let targets = this.selectTargets(unit, attack.range * stats.range, attack.kind === `melee` && unit.classId !== `warrior` ? attack.maxTargets ?? 1 : 1);
        if (targets.length !== 0) {
            playHeroAttackArt(unit,Math.atan2(targets[0].y-unit.y,targets[0].x-unit.x));
            if (attack.kind === `melee`) {
                const contactX=targets[0].x, contactY=targets[0].y, pm=this.perks?.basicMult(unit,targets[0])??{m:1,kick:1};
                let damageDealt=0;
                for (let t of targets) {
                    const meleeDamage=rollDamage(attack.damage * stats.damage * pm.m, this.squad, this.rng, unit);
                    damageDealt+=this.enemies.hurt(t, meleeDamage, unit.x, unit.y, 140 * pm.kick, `melee`, attackOrigin(unit), LAST_DAMAGE_ROLL_CRIT)??0;
                    this.skills.innate(unit,t);
                    this.perks?.onBasicHit(unit,t);
                }
                this.skills.meleeSustain(unit,damageDealt);
                this.bus.emit(`attack`, {
                    kind: `melee`, classId:unit.classId, x: unit.x, y: unit.y, tx: contactX, ty: contactY, unitId:unit.id, color: 16777215
                });
            }
            else {
                let t = targets[0], n = t.x - unit.x, a = t.y - unit.y, o = Math.hypot(n, a) || 1, s = attack.projectileSpeed ?? 200;
                this.projectiles.push({
                    x: unit.x, y: unit.y, vx: n / o * s, vy: a / o * s, damage: rollDamage(attack.damage * stats.damage, this.squad, this.rng, unit), life: attack.range * stats.range * 1.4 / s, radius: 2, pierceLeft: attack.pierce ?? 0, color: attack.color ?? 16777215, visual: attack.visual ?? `fire`, infused: (unit.kindleTime??0)>0 && ['archer','gunner'].includes(unit.classId), sourceUnit: unit, sourceClass: unit.classId, origin: attackOrigin(unit), hit: new Set, dead: false, sustainSpent:false
                });
                unit.kindleTime=0;
                this.perks?.onProjectile(this.projectiles.at(-1),unit);
                if(unit.classId==='gunner'){unit.recoilLeft=.11;unit.recoilAim=Math.atan2(a,n);}
                this.bus.emit(`attack`, {
                    kind: `projectile`, classId:unit.classId, x: unit.x, y: unit.y, tx: t.x, ty: t.y, unitId:unit.id, moving:heroGaits.get(unit)?.moving??false, color: attack.color ?? 16777215
                });
            }
            unit.atkCd = attack.interval / stats.rate;
            this.passives?.afterBasic(unit);
        }
    }
    nearestEnemies(x, y, range, maxTargets) {
        let candidates = [], enemyList = this.enemies.list;
        return this.enemies.grid.query(x, y, range + Math.max(12,...Object.values(ENEMY_DEFS).map(d=>d.radius)), r => {
            let o = enemyList[r];
            if (!o || o.dead)
                return;
            let s = Math.hypot(o.x - x, o.y - y);
            s <= range + ENEMY_DEFS[o.defId].radius && this.enemies.lineClear(x, y, o.x, o.y) && candidates.push({ e: o, d: s });
        }), candidates.sort((e, t) => e.d - t.d), candidates.slice(0, maxTargets).map(e => e.e);
    }
    // All choices are local, deterministic and wall-safe. No chase or free attack.
    selectTargets(unit, range, maxTargets) {
        if(this.squad.tactical && (this.squad.focus || (unit.mode==='hold' && this.nearestEnemies(unit.x,unit.y,24,12).some(e=>Math.hypot(e.x-unit.x,e.y-unit.y)<=24&&!(e.dropLeft>0))))){
            const list=this.nearestEnemies(unit.x,unit.y,range,Infinity);
            if(unit.mode==='hold'){
                const local=list.filter(e=>Math.hypot(e.x-unit.x,e.y-unit.y)<=24&&!(e.dropLeft>0));
                if(local.length)return [...local,...this.squad.commandTargets(unit,list.filter(e=>!local.includes(e)),maxTargets)].slice(0,maxTargets);
            }
            return this.squad.commandTargets(unit,list,maxTargets);
        }
        const candidates = this.nearestEnemies(unit.x, unit.y, range, 24);
        if (candidates.length < 2) return candidates.slice(0, maxTargets);
        const dist = e => Math.hypot(e.x-unit.x,e.y-unit.y);
        const nearest = candidates[0];
        // Preserve self-defence for everyone, including fragile ranged classes.
        if (dist(nearest) <= 18 && (nearest.state === 'lunge' || dist(nearest) <= 12))
            return candidates.slice(0,maxTargets);
        const allies = [this.squad.leader,...this.squad.aliveUnits()].filter(a=>a!==unit && !a.dead && a.hp>0 && a.mode!=='down' && Math.hypot(a.x-unit.x,a.y-unit.y)<=range+24);
        const crowd = e => candidates.reduce((n,b)=>n+(Math.hypot(b.x-e.x,b.y-e.y)<=24?1:0),0);
        const threat = (e,a) => Math.hypot(e.x-a.x,e.y-a.y)<=26 || (e.state==='windup' && (e.targetUnitId===a.id || a===this.squad.leader && e.targetUnitId===null));
        const lineCount = e => {const d=dist(e)||1, nx=(e.x-unit.x)/d,ny=(e.y-unit.y)/d;return candidates.reduce((n,b)=>{const x=b.x-unit.x,y=b.y-unit.y;return n+(x*nx+y*ny>=0 && Math.abs(x*ny-y*nx)<=9?1:0);},0);};
        const score = e => {
            const d=dist(e), marked=(e.markUntil??0)>this.enemies.clock;
            let bonus=marked ? .42 : 0;
            const attacking=e.state==='windup'||e.state==='lunge', controlled=e.slowTime>0&&e.slowMult<=.5;
            switch(unit.classId){
                case 'knight': bonus+=allies.some(a=>threat(e,a))?.65:0; bonus+=attacking?.2:0;break;
                case 'warrior': case 'mage': bonus+=Math.min(5,crowd(e)-1)*.13;break;
                case 'swordsman': bonus+=attacking?.5:controlled?.35:0;break;
                case 'rogue': bonus+=(1-e.hp/e.maxHp)*.65+(controlled?.32:0);break;
                case 'archer': bonus+=attacking?.55:e.defId==='wolf'?.25:0;break;
                case 'gunner': bonus+=Math.min(5,lineCount(e)-1)*.22;break;
                case 'bard': bonus+=allies.some(a=>(a.skillCd??1)<=.5&&threat(e,a))?.45:0;break;
            }
            if(this.catalysts.pick(e,{id:unit.id,classId:unit.classId}) && this.enemies.clock >= (e.comboReady??0)) bonus+=.24;
            return bonus-d/Math.max(1,range);
        };
        return candidates.map(e=>({e,score:score(e)})).sort((a,b)=>b.score-a.score||dist(a.e)-dist(b.e)||a.e.id-b.e.id).slice(0,maxTargets).map(a=>a.e);
    }
    markTarget(unit,e) {
        if(e.dead) return;
        const old=this.marks.get(unit.id);
        if(old && old!==e && old.markOwner===unit.id) old.markUntil=0;
        e.markOwner=unit.id; e.markUntil=this.enemies.clock+4+masteryValue(unit,'markTime');
        this.marks.set(unit.id,e);
    }
    // Projectile has at most one infusion; all secondary damage is terminal.
    infuse(p,x,y) {
        this.perks?.deploy?.infuse(p,x,y);   // Вогнище мага (Deploy-скіл): снаряд крізь нього — запальний
        if(p.infused || p.infusionSpent || !['archer','gunner'].includes(p.sourceClass)) return;
        for(const f of this.skills.fields) {
            if(f.kind!=='fire'||f.life<=0||!this.skills.fieldOwner(f)) continue;
            const dx=p.x-x,dy=p.y-y,k=clamp(((f.x-x)*dx+(f.y-y)*dy)/(dx*dx+dy*dy||1),0,1);
            const px=x+k*dx,py=y+k*dy;
            if(Math.hypot(px-f.x,py-f.y)<=f.r && this.enemies.lineClear(px,py,f.x,f.y)) {p.infused=true;break;}
        }
    }
    finishInfusion(p,e) {
        if(!p.infused) return;
        p.infused=false; p.infusionSpent=true;
        if(p.sourceClass==='archer') {
            if(!e.dead) this.enemies.burn(e);
        } else if(p.sourceClass==='gunner') {
            for(const other of this.nearestEnemies(e.x,e.y,24,7).filter(m=>m!==e).slice(0,6)) this.enemies.hurt(other,6,e.x,e.y,0,'fieldCombo');
            this.skills.fx({classId:'mage'},'fire',e.x,e.y,24,e.x,e.y,.28);
        }
    }
    // amount — число або функція від цілі (лікування залежить від її макс. ХП).
    tryHeal(healer, range, amount) {
        const amountFor = t => typeof amount === 'function' ? amount(t) : amount;
        let target = null, lowestHealthRatio = 1;
        const urgency = u => u.hp/u.maxHp - (u.hp<u.maxHp && this.nearestEnemies(u.x,u.y,22,1).length ? .15 : 0);
        for (let n of this.squad.aliveUnits()) {
            if (n.hp <= 0 || n.mode === `down` || Math.hypot(n.x - healer.x, n.y - healer.y) > range || !this.enemies.lineClear(healer.x, healer.y, n.x, n.y))
                continue;
            if(n.hp>=n.maxHp) continue;
            let a = urgency(n);
            a < lowestHealthRatio && (lowestHealthRatio = a, target = n);
        }
        let leader = this.squad.leader, leaderHealthRatio = urgency(leader);
        return !leader.dead && leader.hp > 0 && leader.hp<leader.maxHp && Math.hypot(leader.x - healer.x, leader.y - healer.y) <= range && leaderHealthRatio < lowestHealthRatio && this.enemies.lineClear(healer.x, healer.y, leader.x, leader.y) ? (playHeroAttackArt(healer,Math.atan2(leader.y-healer.y,leader.x-healer.x)), this.squad.healLeader(amountFor(leader), healer), this.skills.innate(healer,leader), this.bus.emit(`attack`, {
            kind: `heal`, classId:healer.classId, unitId:healer.id, x: healer.x, y: healer.y, tx: leader.x, ty: leader.y, color: 8257456
        }), true) : target ? (playHeroAttackArt(healer,Math.atan2(target.y-healer.y,target.x-healer.x)), this.squad.healUnit(target, amountFor(target), healer), this.skills.innate(healer,target), this.bus.emit(`attack`, {
            kind: `heal`, classId:healer.classId, unitId:healer.id, x: healer.x, y: healer.y, tx: target.x, ty: target.y, color: 8257456
        }), true) : false;
    }
    updateProjectiles(dt) {
        if (!Number.isFinite(dt) || dt <= 0)
            return;
        const list = this.enemies.list;
        for (const p of this.projectiles) {
            if (p.dead)
                continue;
            const elapsed = Math.min(dt, p.life);
            if (elapsed <= 0) {
                p.dead = true;
                continue;
            }
            const steps = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vy) * elapsed / Math.max(.5, p.radius * .5)));
            for (let j = 0; j < steps && !p.dead; j++) {
                const ox = p.x, oy = p.y;
                p.x += p.vx * elapsed / steps;
                p.y += p.vy * elapsed / steps;
                if (solidContact(this.world.solids, p.x, p.y, p.radius)) {
                    this.bus.emit('projectileImpact',{x:ox,y:oy,visual:p.visual,infused:p.infused,angle:Math.atan2(p.vy,p.vx),classId:p.sourceClass,wall:true});
                    p.dead = true;
                    break;
                }
                this.infuse(p,ox,oy);
                this.enemies.grid.query(p.x, p.y, p.radius + Math.max(12,...Object.values(ENEMY_DEFS).map(d=>d.radius)), k => {
                    if (p.dead)
                        return;
                    const m = list[k];
                    if (!m || m.dead || p.hit.has(m.id) || Math.hypot(m.x - p.x, m.y - p.y) >= p.radius + ENEMY_DEFS[m.defId].radius || !this.enemies.lineClear(p.x, p.y, m.x, m.y))
                        return;
                    p.hit.add(m.id);
                    this.bus.emit('projectileImpact',{x:p.x,y:p.y,visual:p.visual,infused:p.infused,angle:Math.atan2(p.vy,p.vx),classId:p.sourceClass,wall:false});
                    const damageDealt=this.enemies.hurt(m, p.damage, ox, oy, p.kick ?? 90, `ranged`, p.origin, !!p.crit)??0;
                    this.finishInfusion(p,m);
                    this.perks?.onProjectileHit(p,m);
                    p.onHit?.(m);
                    if(p.sourceUnit&&p.sourceUnit.classId===p.sourceClass&&[this.squad.leader,...this.squad.aliveUnits()].includes(p.sourceUnit)) {
                        if(damageDealt>0&&!p.sustainSpent){p.sustainSpent=true;this.skills.lightSustain(p.sourceUnit,2);}
                        this.skills.innate(p.sourceUnit,m);
                    }
                    if (p.pierceLeft-- <= 0)
                        p.dead = true;
                });
            }
            p.life -= dt;
            if (p.life <= 0)
                p.dead = true;
        }
        this.projectiles = this.projectiles.filter(p => !p.dead);
    }
};
