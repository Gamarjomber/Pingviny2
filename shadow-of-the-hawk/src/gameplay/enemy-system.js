// RC37.60: impact strength is independent of HP, damage and attack cadence.
// Impulse in world units/s; visual hold in seconds. Heavy targets retain their resistances.
var IMPACT_PROFILES = {
    knight:{kick:320,hold:.070,tilt:14}, warrior:{kick:250,hold:.055,tilt:12},
    swordsman:{kick:82,hold:.040,tilt:7}, rogue:{kick:36,hold:.020,tilt:4},
    archer:{kick:112,hold:.025,tilt:6}, gunner:{kick:330,hold:.065,tilt:15},
    // Маг: АА без відкидання (лише вогонь).
    mage:{kick:0,hold:.050,tilt:12}, priest:{kick:60,hold:.025,tilt:5},
    bard:{kick:45,hold:.015,tilt:4}
};
// Множник усього відкидання мушкетерки.
var GUNNER_KNOCKBACK_MULT = .5;
// Множник усього відкидання мілі-класів (АА, бафи, навички, F) — власник: удвічі слабше.
var MELEE_KNOCKBACK_MULT = .5;
var MELEE_KNOCKBACK_CLASSES = new Set([`knight`, `warrior`, `swordsman`, `rogue`]);
// Bosses commit to one readable attack and expose a punish window afterwards.
var BOSS_PATTERNS = {
    direWolf:{sequence:['charge'],windup:.53,recover:1.05},
    gnollCleaver:{sequence:['sweep','sweep','charge'],range:62,arc:1.35,windup:.72,recover:1.0},
    graveKnight:{sequence:['sweep','charge'],range:54,arc:.95,windup:.8,recover:1.15},
    forestSerpent:{sequence:['charge','sweep','charge'],range:100,arc:1.5,windup:.76,recover:1.25},
    guardianBeast:{sequence:['stomp','charge','stomp'],range:100,arc:Math.PI,windup:1.0,recover:1.4}
};
function impactPresentation(m,clock){
    const hit=m.impact;
    if(!hit)return {angle:0,sx:1,sy:1,freeze:false};
    const age=Math.max(0,clock-hit.at);
    return {angle:0,sx:1,sy:1,freeze:hit.strong!==false&&age<hit.hold};
}
var EnemySystem = class {
    squad;
    world;
    bus;
    rng;
    list = [];
    /** @type {any} бафи котів (gameplay/perks.js) */
    perks = null;
    /** @type {any} множник шкоди від луту */
    lootMult = null;
    /** @type {any} пасивки класів */
    passives = null;
    missiles = [];
    corpses = [];
    grid = new SpatialGrid(32);
    nextId = 1;
    alive = [];
    clock = 0;
    routeDistance = 0;
    recordLeaderMotion(dx,dy,dt){
        const distance=Math.hypot(dx,dy);
        // Only actual fixed-step travel; teleport/reset and wall corrections do not earn a flank.
        if(dt>0&&Number.isFinite(distance)&&distance<=Math.max(300,(this.squad.cfg.leaderSpeed??63)*8)*dt+1e-6 && !this.squad.leader.dead && !(this.squad.stunLeft>0)) this.routeDistance+=distance;
    }
    detached = [];
    onCatalystHit = null;
    constructor(squad, world, eventBus, random) {
        this.squad = squad;
        this.world = world;
        this.bus = eventBus;
        this.rng = random;
    }
    spawn(defId, x, y, placement = {}) {
        let definition = ENEMY_DEFS[defId];
        if (!definition)
            return null;
        let enemy = {
            id: this.nextId++, defId: defId, x: x, y: y, kx: 0, ky: 0, hp: definition.maxHp, maxHp: definition.maxHp, state: `chase`, stateTime: 0, mode: this.rng.next() < definition.headBias ? `head` : `rear`, targetUnitId: null, retarget: this.rng.range(0, .4), hitCd: 0, dirx: 1, diry: 0, flash: 0, slowTime: 0, slowMult: 1, faceX: 1, anim: this.rng.next() * 10, dead: false
        };
        Object.assign(enemy,placement);
        enemy.aggroRoll = (enemy.id * 0.6180339887498949) % 1;
        this.list.push(enemy);
        this.pickTarget(enemy);
        this.bus.emit(`enemySpawned`, {defId, enemy});
        return enemy;
    }
    clear() {
        this.list = [];
        this.missiles = [];
        this.corpses = [];
        this.routeDistance=0;
        this.grid.clear();
    }
    slow(enemy, multiplier, duration) {
        if(ENEMY_DEFS[enemy.defId]?.bossTier){multiplier=Math.max(.65,multiplier);duration*=.65;}
        (enemy.slowTime <= 0 || multiplier < enemy.slowMult) && (enemy.slowMult = multiplier);
        enemy.slowTime = Math.max(enemy.slowTime, duration);
    }
    // Горіння (DOT): 1% макс. ХП кожні 0.5 с протягом 3 с. strong — Посилене горіння: 2% і −30% швидкості (MAGE_FIRE.burn).
    burn(enemy, strong = false) {
        if (enemy.dead) return;
        const b = MAGE_FIRE.burn;
        enemy.burnUntil = Math.max(enemy.burnUntil ?? 0, this.clock + b.duration);
        if (strong) { enemy.burnStrongUntil = Math.max(enemy.burnStrongUntil ?? 0, this.clock + b.duration); this.slow(enemy, 1 - b.strongSlow, b.duration * 2); }   // сповільнення — контроль: удвічі довше за горіння (6 с)
        enemy.burnNext = enemy.burnNext > this.clock ? enemy.burnNext : this.clock + b.tick;
    }
    burnPct(enemy) { const b = MAGE_FIRE.burn; return (enemy.burnStrongUntil ?? 0) >= this.clock ? b.strongPct : b.pct; }
    // crit — удар критував (лише ближній бій передає його): вигляд грає анімацію crit і червоні цифри.
    hurt(enemy, damage, sourceX, sourceY, knockback, source = `other`, attacker = null, crit = false) {
        if (enemy.dead || enemy.dropLeft>0 || !Number.isFinite(damage) || damage <= 0)
            return;
        const crossfireKind = this.crossfire(enemy, attacker);
        const crossfire = !!crossfireKind;
        if (crossfire) damage *= 1.2;
        if (this.perks) damage *= this.perks.enemyDamageMult(enemy, attacker, source);
        // Хвилі скальда: +30% вхідної шкоди.
        if ((enemy.leaderVulnUntil ?? 0) > this.clock) damage *= enemy.leaderVuln ?? 1;
        // Лут: пасивки предметів і артефакти (по еліті/босах, добивання).
        if (this.lootMult) damage *= this.lootMult(enemy, attacker, source);
        const def=ENEMY_DEFS[enemy.defId];
        if(def.frontArmor && !crossfire && enemy.state!==`recover` && Number.isFinite(sourceX) && Number.isFinite(sourceY)){
            const dx=sourceX-enemy.x,dy=sourceY-enemy.y,d=Math.hypot(dx,dy);
            if(d>1 && (dx*enemy.dirx+dy*enemy.diry)/d>.5) damage*=def.frontArmor;
        }
        // Reward attacking a committed boss from behind during its recovery, not passive DoT.
        if(def.bossTier && enemy.state==='recover' && attacker?.classId && ['melee','ranged','classSkill','sweep','leaderArt'].includes(source)){
            const dx=attacker.x-enemy.x,dy=attacker.y-enemy.y,d=Math.hypot(dx,dy);
            if(d>1&&(dx*enemy.dirx+dy*enemy.diry)/d<-.5)damage*=1.25;
        }
        const profile=IMPACT_PROFILES[attacker?.classId];
        const basic=source===`melee`||source===`ranged`;
        // Preserve zero-impulse periodic effects and authored skill control.
        if(profile && knockback>0 && basic)knockback=profile.kick;
        if(profile && knockback>0 && source===`sweep`)knockback=Math.max(knockback,profile.kick*1.25);
        // Мушкетерка: усе її відкидання (АА, бафи, навичка, F) — удвічі слабше.
        if(attacker?.classId===`gunner`)knockback*=GUNNER_KNOCKBACK_MULT;
        // Мілі (паладин, воїн, самурай, розбійниця): усе відкидання удвічі слабше.
        if(MELEE_KNOCKBACK_CLASSES.has(attacker?.classId))knockback*=MELEE_KNOCKBACK_MULT;
        knockback*=def.knockResist??1;
        damage = Math.min(enemy.hp, damage);
        enemy.hp -= damage;
        enemy.flash = profile ? .045 : .055;
        let offsetX = enemy.x - sourceX, offsetY = enemy.y - sourceY;
        if(!Number.isFinite(offsetX)||!Number.isFinite(offsetY)){offsetX=0;offsetY=0;}
        let distance = Math.hypot(offsetX, offsetY);
        if(distance<1e-6&&knockback>0){offsetX=-(enemy.faceX||1);offsetY=0;distance=1;}
        const dx=offsetX/(distance||1),dy=offsetY/(distance||1);
        enemy.kx += dx * knockback;
        enemy.ky += dy * knockback;
        if(profile&&knockback>0){
            const cap=def.bossTier?35:420,k=Math.hypot(enemy.kx,enemy.ky);
            if(k>cap){enemy.kx*=cap/k;enemy.ky*=cap/k;}
            // Cosmetic only: never pause AI, hit timers, input or the global step.
            const mass=def.bossTier?.35:1;
            const recent=enemy.impact&&this.clock-enemy.impact.at<.12;
            const strong=crit||profile.hold>=.05||source==='leaderArt';
            const hold=recent?0:Math.min(.065,profile.hold*mass);
            enemy.impact={at:this.clock,hold,strong,tilt:profile.tilt*mass,dx,dy,anim:enemy.anim,state:enemy.state,stateTime:enemy.stateTime};
        }
        // Only a genuine heavy weapon hit can start a domino. Secondary damage never starts one.
        if(attacker?.classId && ['melee','ranged','classSkill','sweep','leaderArt'].includes(source) && knockback>=95 && !def.bossTier && enemy.hp>0){
            enemy.domino={token:{remaining:3,visited:new Set([enemy.id]),until:this.clock+.62,classId:attacker.classId},depth:0};
        }
        this.bus.emit(`damage`, {
            x: enemy.x, y: enemy.y, amount: damage, kind: `enemy`, impactX:dx, impactY:dy, enemyDefId:enemy.defId, source, crossfire, movingCrossfire:crossfireKind==='moving', enemyId: enemy.id, lethal: enemy.hp<=0, attackerId: attacker?.id, leaderHit: !!attacker && attacker === this.squad.leader, classId: attacker?.classId, detached: !!attacker?.detached, crit: !!crit
        });
        if(enemy.hp<=0){
            enemy.dead=true;
            const duration=def.bossTier?.8:.58;
            // Independent presentation record; never insert into targeting grid.
            this.corpses.push({id:enemy.id,defId:enemy.defId,x:enemy.x,y:enemy.y,kx:enemy.kx*.55,ky:enemy.ky*.55,anim:enemy.anim,faceX:enemy.faceX,state:enemy.state,stateTime:enemy.stateTime,age:0,duration,fallDir:Math.sign(dx)||enemy.faceX||1});
            if(this.corpses.length>256)this.corpses.shift();
            this.bus.emit(`enemyDied`, { x: enemy.x, y: enemy.y, defId: enemy.defId, id: enemy.id, elite: !!enemy.elite, guardOf: enemy.guardOf ?? null, bossZone: enemy.forestBoss ? enemy.homeZone ?? null : null, killerId: attacker ? (attacker === this.squad.leader ? `leader` : attacker.id) : null });
            this.perks?.onEnemyKilled(enemy);
        }
        this.onCatalystHit?.(enemy,attacker,source);
        this.passives?.afterEnemyHurt(enemy,source);
        return damage;
    }
    // RC37.69: momentum transfers only across actual contact, never proximity alone.
    // A shared three-impact budget, two hops and a short lifetime bound each root hit.
    dominoContact(a,b,nx,ny){
        if(a.dead||b.dead||a.dropLeft>0||b.dropLeft>0)return false;
        const d=a.domino,t=d?.token;
        if(!t||t.until<=this.clock||t.remaining<=0||d.depth>=2||t.visited.has(b.id)||ENEMY_DEFS[b.defId].bossTier)return false;
        const speed=a.kx*nx+a.ky*ny;
        if(speed<85||(a.kx-b.kx)*nx+(a.ky-b.ky)*ny<65||!this.lineClear(a.x,a.y,b.x,b.y)||this.expeditionSafe(b.x,b.y))return false;
        t.remaining--;t.visited.add(b.id);
        const burning=(a.burnUntil??0)>this.clock;
        const damage=Math.min(14,Math.max(5,Math.round(speed*.065)));
        this.hurt(b,damage,a.x,a.y,Math.min(215,speed*.82),'domino');
        if(!b.dead){
            if(burning)this.burn(b);
            this.dominoStagger(b);
            if(!b.domino||b.domino.token.until<=this.clock||b.domino.token.remaining<=0)b.domino={token:t,depth:d.depth+1};
        }
        // Transfer momentum rather than cloning it. Preserve the tangential component.
        a.kx-=nx*speed*.45;a.ky-=ny*speed*.45;
        this.bus.emit('dominoImpact',{kind:'body',x:b.x,y:b.y,classId:t.classId,burning,fromId:a.id,targetId:b.id,depth:d.depth+1,damage});
        return true;
    }
    dominoStagger(e){
        if(e.dead||ENEMY_DEFS[e.defId].bossTier||this.clock<(e.dominoStaggerReady??0))return;
        e.dominoStaggerReady=this.clock+.9;
        if(e.state==='windup'||e.state==='lunge'){e.state='recover';e.stateTime=0;e.hitCd=Math.max(e.hitCd,.35);}
    }
    dominoWall(m,nx,ny,speed){
        const t=m.domino?.token;
        if(m.dead||!t||t.until<=this.clock||t.remaining<=0||speed<95||m.domino.wallSpent||this.expeditionSafe(m.x,m.y))return;
        m.domino.wallSpent=true;t.remaining--;
        const damage=Math.min(16,Math.max(6,Math.round(speed*.075)));
        this.hurt(m,damage,m.x+nx,m.y+ny,0,'domino');this.dominoStagger(m);
        this.bus.emit('dominoImpact',{kind:'wall',x:m.x,y:m.y,classId:t.classId,burning:false,fromId:m.id,targetId:m.id,depth:m.domino.depth,damage});
    }
    // Distinct attackers, wide angle: a deployed crossfire OR a genuine moving-chain flank.
    // A projectile records its launch position, not the final contact point.
    crossfire(enemy, a) {
        if (!LEGACY_COMBAT.crossfire) return false;
        if (!a || a.id == null || !Number.isFinite(a.x) || !Number.isFinite(a.y)) return false;
        const marks = enemy.crossfireMarks ??= [];
        const now = this.clock;
        /** @type {false|'moving'|'deployed'} */
        let bonus = false;
        const dx = a.x - enemy.x, dy = a.y - enemy.y, len = Math.hypot(dx,dy);
        for (let i=marks.length-1;i>=0;i--) {
            const b=marks[i];
            if (now-b.time>1.4 || b.id===a.id) {marks.splice(i,1);continue;}
            if (bonus || now < (enemy.crossfireReady ?? 0)) continue;
            const deployed=a.detached||b.detached;
            const moving=a.attached&&b.attached&&this.routeDistance-(b.route??this.routeDistance)>=28;
            if(!deployed&&!moving)continue;
            const bx=b.x-enemy.x, by=b.y-enemy.y, bl=Math.hypot(bx,by);
            if (len<5 || bl<5 || Math.hypot(a.x-b.x,a.y-b.y)<48) continue;
            if ((dx*bx+dy*by)/(len*bl)<=Math.cos(100*Math.PI/180)) bonus=deployed?'deployed':'moving';
        }
        marks.push({...a,time:now,route:this.routeDistance});
        if(marks.length>10) marks.shift();
        if(bonus) enemy.crossfireReady=now+.65;
        return bonus;
    }
    rebuildGrid() {
        this.grid.clear();
        for (let i = 0; i < this.list.length; i++) {
            const m = this.list[i];
            if (!m.dead && !(m.dropLeft>0))
                this.grid.insert(i, m.x, m.y);
        }
    }
    update(dt) {
        if (this.list.some(m => m.dead))
            this.list = this.list.filter(m => !m.dead);
        this.clock += dt;
        this.updateCorpses(dt);
        this.updateMissiles(dt);
        this.updateHexFields(dt);
        this.alive = this.squad.aliveUnits();
        const detached = this.alive.filter(u=>(u.mode===`hold`||u.mode===`travel`) && u.hp>0);
        const changed=detached.length!==this.detached.length || detached.some((u,i)=>u!==this.detached[i]);
        this.detached=detached;
        if(changed) for(const enemy of this.list) this.pickTarget(enemy);
        this.rebuildGrid();
        for (let i = 0; i < this.list.length; i++)
            this.step(i, dt);
        // contacts() rebuilds the grid before its first separation pass.
        this.contacts();
        this.rebuildGrid();
    }
    updateCorpses(dt){
        for(const c of this.corpses){
            c.age+=dt;
            if(c.age>=c.duration)continue;
            const r=ENEMY_DEFS[c.defId].radius;
            const steps=Math.max(1,Math.ceil(Math.hypot(c.kx,c.ky)*dt/Math.max(1,r*.4)));
            for(let i=0;i<steps;i++){c.x+=c.kx*dt/steps;c.y+=c.ky*dt/steps;this.wallResolve(c,r);}
            const decay=Math.exp(-12*dt);c.kx*=decay;c.ky*=decay;
        }
        this.corpses=this.corpses.filter(c=>c.age<c.duration);
    }
    expeditionSafe(x,y,pad=0){return this.world.procedural&&(this.world.zones??[]).some(z=>z.kind===`friendly`&&Math.hypot(z.x-x,z.y-y)<z.r+pad);}
    updateMissiles(dt){
        for(const m of this.missiles){
            m.life-=dt;if(m.life<=0)continue;
            m.x+=m.vx*dt;m.y+=m.vy*dt;
            if(solidContact(this.world.solids,m.x,m.y,1)|| (this.world.decor===`forest`&&(this.world.zones??[]).some(z=>z.kind===`friendly`&&Math.hypot(z.x-m.x,z.y-m.y)<z.r))){m.life=0;continue;}
            const h=this.squad.leader;
            for(const u of [h,...this.squad.aliveUnits()]){
                if(u.hp<=0||u.dead||this.expeditionSafe(u.x,u.y)||Math.hypot(u.x-m.x,u.y-m.y)>(u===h?this.squad.cfg.leaderRadius:this.squad.cfg.unitRadius)+1.5)continue;
                if(u===h)this.squad.damageLeader(m.damage,m.x,m.y,`enemy:${m.id}`);else this.squad.damageUnit(u,m.damage,`enemy:${m.id}`,m.x,m.y);
                m.life=0;break;
            }
        }
        this.missiles=this.missiles.filter(m=>m.life>0);
    }
    // Приманки, на які теж агряться: ілюзії мага і тіні розбійниці (живі).
    decoys() {
        const clones = this.perks?.sim?.warrior?.arts?.clones ?? [], shadows = this.perks?.rogue?.doubles ?? [];
        return [...clones.filter(c => !c.dead && c.hp > 0), ...shadows.filter(d => d.left > 0)];
    }
    decoyAlive(d) { return d.rogueShadow ? d.left > 0 : !d.dead && d.hp > 0; }
    // Ціль — найближчий: лідер, кіт загону (і в Deployment), ілюзія мага чи тінь розбійниці.
    // targetUnitId: null — лідер, id кота, id приманки (від'ємний; сама приманка — targetDecoy).
    pickTarget(enemy) {
        enemy.targetUnitId = null; enemy.targetDecoy = null;
        const h = this.squad.leader, dist = t => Math.hypot(t.x - enemy.x, t.y - enemy.y);
        let best = h.dead ? null : h, bd = best ? dist(h) : Infinity;
        // Снайпер (мушкетерка в стелсі) невидима для ворогів далі за 50.
        for (const u of this.alive ?? this.squad.aliveUnits()) if (u.hp > 0 && u.mode !== `down` && dist(u) < bd && !this.perks?.gunner?.hiddenFrom(u, enemy.x, enemy.y)) { best = u; bd = dist(u); }
        for (const d of this.decoys()) if (dist(d) < bd) { best = d; bd = dist(d); }
        if (!best || best === h) return;
        enemy.targetUnitId = best.id;
        if (best.artClone || best.rogueShadow) enemy.targetDecoy = best;
    }
    targetPos(enemy) {
        const d=enemy.decoy;
        if(d && d.left>0 && d.owner===this.squad.leader && d.owner.classId==='rogue' && !d.owner.dead && enemy.state==='chase' && enemy.targetUnitId===null && Math.hypot(enemy.x-d.x,enemy.y-d.y)<=145 && this.lineClear(enemy.x,enemy.y,d.x,d.y))return d;
        const decoy = enemy.targetDecoy;
        if (decoy) { if (this.decoyAlive(decoy)) return decoy; this.pickTarget(enemy); if (enemy.targetDecoy) return enemy.targetDecoy; }
        if (enemy.targetUnitId !== null) {
            let t = this.alive.find(t => t.id === enemy.targetUnitId);
            if (t && t.hp > 0 && t.mode !== `down` && !this.perks?.gunner?.hiddenFrom(t, enemy.x, enemy.y))
                return t;
            if (this.pickTarget(enemy), enemy.targetUnitId !== null) {
                let t = this.alive.find(t => t.id === enemy.targetUnitId);
                if (t)
                    return t;
            }
        }
        const cloak=this.squad.concealment;if(cloak?.left>0&&cloak.owner===this.squad.leader&&!ENEMY_DEFS[enemy.defId]?.bossTier&&enemy.state==='chase'&&Math.hypot(enemy.x-cloak.lastSeen.x,enemy.y-cloak.lastSeen.y)<=145)return cloak.lastSeen;
        return this.squad.leader;
    }
    chaseSpeed(enemy,definition){
        const cruise=Math.max(1,this.squad.cfg.leaderSpeed*(this.squad.leader.speedMult??1));
        return (enemy.speedMult??1)*Math.min(definition.speed,cruise*(definition.bossTier?.84:definition.lunge?.68:.58));
    }
    step(enemyIndex, dt) {
        let enemy = this.list[enemyIndex];
        if (enemy.dead) return;
        if(enemy.dropLeft>0){enemy.dropLeft=Math.max(0,enemy.dropLeft-dt);return;}
        if(this.world.decor===`forest`){
            const safe=(this.world.zones??[]).find(z=>z.kind===`friendly`&&Math.hypot(enemy.x-z.x,enemy.y-z.y)<z.r+ENEMY_DEFS[enemy.defId].radius);
            if(safe&&!enemy.forestBoss){enemy.dead=true;return;}
        }
        // Тік за розкладом burnNext, поки він не пізніше кінця горіння: 3 с / 0.5 с = рівно 6 тіків.
        if((enemy.burnNext??Infinity)<=this.clock && enemy.burnNext<=(enemy.burnUntil??0)+1e-6){
            enemy.burnNext+=MAGE_FIRE.burn.tick; this.hurt(enemy,(enemy.maxHp??enemy.hp)*this.burnPct(enemy),enemy.x,enemy.y,0,'fieldCombo');
            if(enemy.dead) return;
        }
        let definition = ENEMY_DEFS[enemy.defId];
        enemy.hitCd = Math.max(0, enemy.hitCd - dt);
        enemy.flash = Math.max(0, enemy.flash - dt);
        enemy.slowTime = Math.max(0, enemy.slowTime - dt);
        let slowMultiplier = enemy.slowTime > 0 ? enemy.slowMult : 1;
        enemy.anim += dt;
        enemy.retarget -= dt;
        enemy.retarget <= 0 && (enemy.retarget = enemyBehavior.retargetMin + this.rng.next() * enemyBehavior.retargetSpread, this.pickTarget(enemy));
        let target = this.targetPos(enemy), directionX = target.x - enemy.x, directionY = target.y - enemy.y, distance = Math.hypot(directionX, directionY) || 1;
        directionX /= distance;
        directionY /= distance;
        // Normal pursuit never exceeds the party's unboosted cruise, even with
        // user-defined enemy speeds. Lunges are a separate telegraphed attack.
        const chaseSpeed = this.chaseSpeed(enemy,definition);
        if(enemy.forestBoss && (Math.hypot(enemy.x-enemy.homeX,enemy.y-enemy.homeY)>420 || Math.hypot(target.x-enemy.homeX,target.y-enemy.homeY)>470)){
            enemy.state=`chase`;enemy.stateTime=0;enemy.bossSweep=false;enemy.bossAttack=null;enemy.hitCd=Math.max(enemy.hitCd,.8);
            target={x:enemy.homeX,y:enemy.homeY};directionX=target.x-enemy.x;directionY=target.y-enemy.y;distance=Math.hypot(directionX,directionY)||1;directionX/=distance;directionY/=distance;
        }
        if(enemy.directedEncounter){
            const reach=enemy.territoryLeash, homeDistance=Math.hypot(enemy.x-enemy.homeX,enemy.y-enemy.homeY);
            const targetDistance=Math.hypot(target.x-enemy.homeX,target.y-enemy.homeY);
            enemy.returningHome=targetDistance>reach||homeDistance>reach+35;
        }
        if(definition.bossTier){const k=Math.hypot(enemy.kx,enemy.ky);if(k>35){enemy.kx*=35/k;enemy.ky*=35/k;}}
        let velocityX = 0, velocityY = 0, finishLunge = false;
        if(enemy.returningHome){
            enemy.state='chase';enemy.stateTime=0;
            const home={x:enemy.homeX,y:enemy.homeY};
            if(Math.hypot(enemy.x-home.x,enemy.y-home.y)>15){
                const next=this.chaseWaypoint(enemy,home,definition.radius,dt);
                const dx=next.x-enemy.x,dy=next.y-enemy.y,d=Math.hypot(dx,dy)||1;
                velocityX=dx/d*chaseSpeed;velocityY=dy/d*chaseSpeed;
            }
        }else if (definition.edgeCaster) {
            enemy.stateTime += dt;
            const v = this.edgeCasterStep(enemy, definition, target, chaseSpeed, dt);
            velocityX = v.x;
            velocityY = v.y;
        }
        else switch ((enemy.stateTime += dt, enemy.state)) {
            case `chase`: {
                const waypoint = this.chaseWaypoint(enemy, target, definition.radius, dt);
                const wx = waypoint.x - enemy.x, wy = waypoint.y - enemy.y, wd = Math.hypot(wx, wy) || 1;
                velocityX = wx / wd * chaseSpeed;
                velocityY = wy / wd * chaseSpeed;
                enemy.faceX = directionX >= 0 ? 1 : -1;
                if(definition.bossTier){enemy.dirx=directionX;enemy.diry=directionY;}
                const chargeRange = definition.ranged ? definition.lunge.triggerRange : definition.lunge ? Math.min(definition.lunge.triggerRange, chaseSpeed * definition.lunge.speedMult * definition.lunge.duration + 8) : 0;
                const pattern=definition.bossTier?BOSS_PATTERNS[enemy.defId]:null, range=Math.max(chargeRange,pattern?.range??0);
                if (!target.concealed && target!==enemy.decoy && definition.lunge && enemy.hitCd <= 0 && distance <= range && this.lineClear(enemy.x, enemy.y, target.x, target.y)) {
                    if(definition.bossTier && BOSS_PATTERNS[enemy.defId]){
                        const p=BOSS_PATTERNS[enemy.defId],planned=p.sequence[(enemy.attackIndex??0)%p.sequence.length];
                        const kind=distance<=p.range&&(planned!=='charge'||distance>chargeRange)?(p.sequence.includes('stomp')?'stomp':'sweep'):'charge';
                        enemy.bossAttack={kind,range:p.range??0,arc:p.arc??0,windup:kind==='charge'?definition.lunge.windup:p.windup,recover:p.recover,speed:chaseSpeed*definition.lunge.speedMult,duration:definition.lunge.duration};
                        enemy.bossSweep=enemy.bossAttack.kind!=='charge';
                    }else enemy.bossSweep=false;
                    enemy.attackIndex=(enemy.attackIndex??0)+1;
                    enemy.state = `windup`;
                    enemy.stateTime = 0;
                    enemy.dirx = directionX;
                    enemy.diry = directionY;
                    velocityX = 0;
                    velocityY = 0;
                }
                break;
            }
            case `windup`:
                velocityX = -enemy.dirx * chaseSpeed * (enemy.bossAttack?0:definition.lunge.windupRetreat);
                velocityY = -enemy.diry * chaseSpeed * (enemy.bossAttack?0:definition.lunge.windupRetreat);
                enemy.faceX = enemy.dirx >= 0 ? 1 : -1;
                if (enemy.stateTime >= (enemy.bossAttack?.windup??definition.lunge.windup)) {
                    enemy.state = `lunge`;
                    enemy.stateTime = 0;
                    if(enemy.bossSweep){this.resolveBossSweep(enemy,definition);enemy.state=`recover`;enemy.hitCd=definition.hitInterval;}
                    if(definition.ranged){this.missiles.push({x:enemy.x,y:enemy.y,vx:enemy.dirx*definition.ranged.speed,vy:enemy.diry*definition.ranged.speed,life:1.0,damage:definition.contactDamage*(enemy.dmgMult??1),id:enemy.id,spear:enemy.defId===`gnollSkirmisher`});enemy.hitCd=definition.hitInterval;}
                    velocityX = 0;
                    velocityY = 0;
                }
                break;
            case `lunge`:
                velocityX = definition.ranged ? 0 : enemy.dirx * (enemy.bossAttack?.speed??chaseSpeed * definition.lunge.speedMult);
                velocityY = definition.ranged ? 0 : enemy.diry * (enemy.bossAttack?.speed??chaseSpeed * definition.lunge.speedMult);
                finishLunge = enemy.stateTime >= (enemy.bossAttack?.duration??definition.lunge.duration);
                break;
            case `recoil`:
                if (enemy.stateTime >= enemy.recoilDuration) {
                    enemy.state = `chase`;
                    enemy.stateTime = 0;
                }
                break;
            case `recover`: if(enemy.stateTime >= (enemy.bossAttack?.recover??definition.lunge?.recover??.5)){enemy.state=`chase`;enemy.stateTime=0;enemy.bossAttack=null;}
        }
        let d = 0, f = 0;
        this.grid.query(enemy.x, enemy.y, definition.radius * 2, t => {
            if (t === enemyIndex)
                return;
            let i = this.list[t], a = enemy.x - i.x, o = enemy.y - i.y, s = a * a + o * o, c = definition.radius * enemyBehavior.separationDistMult;
            if (s > 0 && s < c * c) {
                let e = Math.sqrt(s);
                d += a / e * (c - e);
                f += o / e * (c - e);
            }
        });
        // Crowd avoidance may steer pursuit but cannot act as a forward speed boost.
        // Keep the dash direction fixed after its telegraph.
        const isLunge = enemy.state === `lunge`;
        let sx = velocityX * slowMultiplier + (isLunge ? 0 : d * enemyBehavior.separationPush), sy = velocityY * slowMultiplier + (isLunge ? 0 : f * enemyBehavior.separationPush);
        const cap = isLunge ? Math.hypot(velocityX, velocityY) * slowMultiplier : enemy.state === `chase` ? chaseSpeed * slowMultiplier : Math.max(Math.hypot(velocityX, velocityY) * slowMultiplier, chaseSpeed * .18);
        const motion = Math.hypot(sx, sy);
        if (motion > cap && motion > 0) {
            sx *= cap / motion;
            sy *= cap / motion;
        }
        const vx = sx + enemy.kx, vy = sy + enemy.ky;
        const steps = Math.max(1, Math.ceil(Math.hypot(vx, vy) * dt / Math.max(1, definition.radius * .4)));
        for (let j = 0; j < steps; j++) {
            enemy.x += vx * dt / steps;
            enemy.y += vy * dt / steps;
            const chargeBlocked=definition.bossTier&&enemy.state==='lunge'&&enemy.bossAttack?.kind==='charge'&&solidContact(this.world.solids,enemy.x,enemy.y,definition.radius);
            this.wallResolve(enemy, definition.radius);
            if(enemy.dead)return;
            if(chargeBlocked){enemy.state='recover';enemy.stateTime=0;enemy.hitCd=Math.max(enemy.hitCd,definition.hitInterval);enemy.kx=0;enemy.ky=0;this.bus.emit('bossImpact',{x:enemy.x,y:enemy.y,defId:enemy.defId,kind:'wall',dirx:enemy.dirx,diry:enemy.diry,range:definition.radius});break;}
            if(!enemy.forestBoss&&this.expeditionSafe(enemy.x,enemy.y,definition.radius)){enemy.dead=true;return;}
            const oldState = enemy.state;
            this.heroContacts(enemy, (velocityX * velocityX + velocityY * velocityY) > 1e-6, { x: velocityX, y: velocityY });
            if (oldState !== `recoil` && enemy.state === `recoil`)
                break;
        }
        if (finishLunge && enemy.state === `lunge`) {
            enemy.state = `recover`;
            enemy.stateTime = 0;
        }
        let p = Math.exp(-(enemy.state === `recoil` ? 6 : enemyBehavior.knockbackDecay) * dt);
        enemy.kx *= p;
        enemy.ky *= p;
    }
    /** Видимий прямокутник камери (світові одиниці); без сцени — запасний 480x270 навколо лідера. */
    casterView() {
        const v = this.squad.commandViewport, h = this.squad.leader;
        return v && v.w > 20 && v.h > 20 ? v : { x: h.x - 240, y: h.y - 135, w: 480, h: 270 };
    }
    /**
     * Чаклун біля краю екрана. Рух лише всередину: ціль — найближча точка «внутрішнього» прямокутника
     * (видимий екран, звужений на половину смуги edgeBand). Хто вже глибше всередині — стоїть і кастує, назад до краю не йде.
     * Хто опинився за екраном (гравець утік) — повертається всередину до смуги. Каст лише коли видно на екрані.
     * Повертає швидкість {x, y}.
     */
    edgeCasterStep(enemy, def, target, speed, dt) {
        const c = def.edgeCaster, v = this.casterView();
        if (enemy.state === `recoil`) {
            if (enemy.stateTime >= (enemy.recoilDuration ?? .3)) { enemy.state = `chase`; enemy.stateTime = 0; }
            return { x: 0, y: 0 };
        }
        if (enemy.state === `recover`) {
            if (enemy.stateTime >= .5) { enemy.state = `chase`; enemy.stateTime = 0; }
            return { x: 0, y: 0 };
        }
        if (enemy.state === `cast`) {
            enemy.faceX = target.x >= enemy.x ? 1 : -1;
            if (enemy.stateTime >= c.castTime) {
                const t = this.targetPos(enemy);
                if (!t.concealed && t !== enemy.decoy) {
                    this.fields ??= [];
                    this.fields.push({ x: t.x, y: t.y, r: c.fieldRadius, delay: c.damageDelay, t: 0, damage: c.damage * (enemy.dmgMult ?? 1), id: enemy.id });
                    this.bus.emit(`hexCast`, { x: enemy.x, y: enemy.y, tx: t.x, ty: t.y, id: enemy.id });
                }
                enemy.state = `chase`;
                enemy.stateTime = 0;
                enemy.hitCd = c.cooldown;
            }
            return { x: 0, y: 0 };
        }
        // chase: рух до найближчої точки внутрішнього прямокутника (опуклий, тому крок завжди всередину екрана).
        enemy.state = `chase`;
        const ix = v.w * c.edgeBand * .5, iy = v.h * c.edgeBand * .5;
        const gx = clamp(enemy.x, v.x + ix, v.x + v.w - ix), gy = clamp(enemy.y, v.y + iy, v.y + v.h - iy);
        const gd = Math.hypot(gx - enemy.x, gy - enemy.y);
        let vx = 0, vy = 0;
        enemy.moving = gd > 1.5;
        if (gd > 1.5) {
            const w = this.chaseWaypoint(enemy, { x: gx, y: gy }, def.radius, dt), wx = w.x - enemy.x, wy = w.y - enemy.y, wd = Math.hypot(wx, wy) || 1;
            vx = wx / wd * speed;
            vy = wy / wd * speed;
            enemy.faceX = vx >= 0 ? 1 : -1;
        }
        else enemy.faceX = target.x >= enemy.x ? 1 : -1;
        const visible = enemy.x > v.x + def.radius && enemy.x < v.x + v.w - def.radius && enemy.y > v.y + def.radius && enemy.y < v.y + v.h - def.radius;
        const dist = Math.hypot(target.x - enemy.x, target.y - enemy.y);
        if (visible && enemy.hitCd <= 0 && !target.concealed && target !== enemy.decoy && dist <= c.castRange) {
            enemy.state = `cast`;
            enemy.stateTime = 0;
            return { x: 0, y: 0 };
        }
        return { x: vx, y: vy };
    }
    /** Поля чаклунів: після затримки б'ють усіх живих котів у радіусі (крім дружніх зон), потім зникають. */
    updateHexFields(dt) {
        if (!this.fields?.length) return;
        const h = this.squad.leader;
        for (const f of this.fields) {
            f.t += dt;
            if (f.t < f.delay || f.done) continue;
            f.done = true;
            this.bus.emit(`hexBurst`, { x: f.x, y: f.y, r: f.r });
            for (const u of [h, ...this.squad.aliveUnits()]) {
                if (u.dead || u.hp <= 0 || u.mode === `down`) continue;
                if (Math.hypot(u.x - f.x, u.y - f.y) > f.r + (u === h ? this.squad.cfg.leaderRadius : this.squad.cfg.unitRadius) * .5) continue;
                if ((this.world.zones ?? []).some(z => z.kind === `friendly` && Math.hypot(z.x - u.x, z.y - u.y) < z.r)) continue;
                if (u === h) this.squad.damageLeader(f.damage, f.x, f.y, `enemy:${f.id}`);
                else this.squad.damageUnit(u, f.damage, `enemy:${f.id}`, f.x, f.y);
            }
        }
        // Спалах після удару видно ще 0.3 с.
        this.fields = this.fields.filter(f => f.t < f.delay + .3);
    }
    resolveBossSweep(enemy,def){
        const h=this.squad.leader,attack=enemy.bossAttack??def.sweep;
        if(!attack)return;
        this.bus.emit('bossImpact',{x:enemy.x,y:enemy.y,defId:enemy.defId,kind:attack.kind??'sweep',dirx:enemy.dirx,diry:enemy.diry,range:attack.range});
        for(const u of [h,...this.squad.aliveUnits()]){
            if(u.dead||u.hp<=0||u.mode===`down`)continue;
            const dx=u.x-enemy.x,dy=u.y-enemy.y,d=Math.hypot(dx,dy);
            if(d>attack.range+(u===h?this.squad.cfg.leaderRadius:this.squad.cfg.unitRadius)||!this.lineClear(enemy.x,enemy.y,u.x,u.y))continue;
            if(d>1&&(dx*enemy.dirx+dy*enemy.diry)/d<Math.cos(attack.arc)-1e-6)continue;
            if((this.world.zones??[]).some(z=>z.kind===`friendly`&&Math.hypot(z.x-u.x,z.y-u.y)<z.r))continue;
            if(u===h)this.squad.damageLeader(def.contactDamage*(enemy.dmgMult??1),enemy.x,enemy.y,`enemy:${enemy.id}`);else this.squad.damageUnit(u,def.contactDamage*(enemy.dmgMult??1),`enemy:${enemy.id}`,enemy.x,enemy.y);
        }
        enemy.bossSweep=false;
    }
    chaseWaypoint(m, target, radius, dt) {
        const solids = this.world.solids;
        if (!solids.length)
            return target;
        m.navWait = Math.max(0, (m.navWait ?? 0) - dt);
        const clear = (a, b) => {
            const nearby = solidsAlongSegment(solids, a.x, a.y, b.x, b.y, radius + .15);
            if (!nearby.length) return true;
            const d = Math.hypot(b.x - a.x, b.y - a.y), steps = Math.max(1, Math.ceil(d / Math.max(1, radius * .45)));
            for (let i = 1; i <= steps; i++) {
                const f = i / steps;
                if (solidContact(nearby, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, radius + .15))
                    return false;
            }
            return true;
        };
        if (m.navPoint && Math.hypot(m.navPoint.x - m.x, m.navPoint.y - m.y) < 2) {
            m.navPoint = null;
            m.navWait = 0;
        }
        if (m.navWait > 0)
            return m.navPoint ?? target;
        m.navWait = .38 + (m.id % 7) * .025;
        // Probe a short corridor rather than scanning the full world at 120 Hz.
        const distance = Math.hypot(target.x - m.x, target.y - m.y);
        const f = Math.min(1, 95 / Math.max(1, distance));
        const probe = { x: m.x + (target.x - m.x) * f, y: m.y + (target.y - m.y) * f };
        if (clear(m, probe)) {
            m.navPoint = null;
            return target;
        }
        // Find the first obstacle along the chase vector and choose a reachable flank.
        let obstacle = null;
        const steps = Math.max(1, Math.ceil(Math.hypot(probe.x - m.x, probe.y - m.y) / 2));
        for (let i = 1; i <= steps && !obstacle; i++) {
            const k = i / steps, x = m.x + (probe.x - m.x) * k, y = m.y + (probe.y - m.y) * k;
            obstacle = solids.find(w => solidContact([w], x, y, radius + .15));
        }
        if (!obstacle)
            return m.navPoint ?? target;
        const pad = radius + 3;
        const candidates = obstacle.kind === `rect` ? [
            { x: obstacle.x - pad, y: obstacle.y - pad }, { x: obstacle.x + obstacle.w + pad, y: obstacle.y - pad },
            { x: obstacle.x - pad, y: obstacle.y + obstacle.h + pad }, { x: obstacle.x + obstacle.w + pad, y: obstacle.y + obstacle.h + pad }
        ] : Array.from({ length: 12 }, (_, i) => ({ x: obstacle.x + Math.cos(i * Math.PI / 6) * (obstacle.r + pad * 1.5), y: obstacle.y + Math.sin(i * Math.PI / 6) * (obstacle.r + pad * 1.5) }));
        let best = null, score = Infinity;
        for (const p of candidates) {
            if (Math.hypot(p.x - m.x, p.y - m.y) < 2 || !clear(m, p))
                continue;
            const cost = Math.hypot(p.x - m.x, p.y - m.y) + Math.hypot(p.x - target.x, p.y - target.y)
                + (m.navPoint && Math.hypot(m.navPoint.x - p.x, m.navPoint.y - p.y) > 3 ? 12 : 0);
            if (cost < score) {
                best = p;
                score = cost;
            }
        }
        m.navPoint = best;
        return best ?? target;
    }
    wallResolve(m, r) {
        for (let i = 0; i < 4; i++) {
            let w = solidContact(this.world.solids, m.x, m.y, r);
            if (!w)
                break;
            m.x += w.nx * (w.depth + .015);
            m.y += w.ny * (w.depth + .015);
            let k = m.kx * w.nx + m.ky * w.ny;
            if (k < 0) {
                m.kx -= k * w.nx;
                m.ky -= k * w.ny;
                this.dominoWall(m,w.nx,w.ny,-k);
            }
        }
    }
    lineClear(x, y, tx, ty) {
        const nearby = solidsAlongSegment(this.world.solids, x, y, tx, ty, .05);
        if (!nearby.length) return true;
        const d = Math.hypot(tx - x, ty - y), steps = Math.max(1, Math.ceil(d / 1));
        for (let i = 0; i <= steps; i++) {
            const f = i / steps;
            if (solidContact(nearby, x + (tx - x) * f, y + (ty - y) * f, .05))
                return false;
        }
        return true;
    }
    heroContacts(m, attack, drive) {
        if (m.dead || m.dropLeft>0)
            return;
        const squad = this.squad, def = ENEMY_DEFS[m.defId], h = squad.leader, heroes = [h, ...this.alive];
        // Snapshot real overlaps BEFORE any body separation can move the mob.
        const contact = (u) => {
            if (u.dead || u.mode === `down` || u.hp <= 0)
                return null;
            const min = def.radius + (u === h ? squad.cfg.leaderRadius : squad.cfg.unitRadius), dx = m.x - u.x, dy = m.y - u.y;
            if (Math.abs(dx) > min + .035 || Math.abs(dy) > min + .035) return null;
            const d = Math.hypot(dx, dy);
            if (d > min + .035 || !this.lineClear(m.x, m.y, u.x, u.y))
                return null;
            return {
                u, min, d, dx: d > 1e-6 ? dx / d : -Math.cos(u.heading ?? 0), dy: d > 1e-6 ? dy / d : -Math.sin(u.heading ?? 0)
            };
        };
        if (attack && def.contactDamage > 0 && m.hitCd <= 0 && (m.state === `lunge` || (m.state === `chase` && !def.bossTier))) {
            // Stable minimum, equivalent to the old sorted snapshot, no arrays.
            let c = null;
            for (const u of heroes) {
                const cloak=squad.concealment;if(cloak?.left>0&&cloak.owner===h&&!def.bossTier&&m.state==='chase'&&(u===h||squad.chain.includes(u)))continue;
                const hit = contact(u);
                if (hit && !this.expeditionSafe(u.x,u.y) && (!drive || hit.d < 1e-6 || drive.x * (-hit.dx) + drive.y * (-hit.dy) > 0) && (!c || hit.d / hit.min < c.d / c.min)) c = hit;
            }
            if (c) {
                if (c.u === h)
                    squad.damageLeader(def.contactDamage*(m.dmgMult??1), m.x, m.y, `enemy:${m.id}`);
                else
                    squad.damageUnit(c.u, def.contactDamage*(m.dmgMult??1), `enemy:${m.id}`,m.x,m.y);
                this.afterHit(m, def.hitInterval, def.selfKnockback, c.u.x, c.u.y, c.dx, c.dy);
            }
        }
        for (const u of heroes) {
            const c = contact(u);
            if (c && c.d < c.min) {
                const push = c.min - c.d + .035;
                m.x += c.dx * push;
                m.y += c.dy * push;
                this.wallResolve(m, def.radius);
            }
        }
    }
    contacts() {
        const maxRadius = Math.max(12, ...this.list.map(m=>ENEMY_DEFS[m.defId].radius));
        for (let k = 0; k < 5; k++) {
            this.rebuildGrid();
            for (let i = 0; i < this.list.length; i++) {
                const a = this.list[i];
                if (a.dead || a.dropLeft>0)
                    continue;
                const ar = ENEMY_DEFS[a.defId].radius;
                this.grid.query(a.x, a.y, ar + maxRadius, j => {
                    if (j <= i)
                        return;
                    const b = this.list[j];
                    if (b.dead)
                        return;
                    const br = ENEMY_DEFS[b.defId].radius, min = ar + br;
                    let dx = b.x - a.x, dy = b.y - a.y;
                    if (Math.abs(dx) >= min - .02 || Math.abs(dy) >= min - .02) return;
                    let d = Math.hypot(dx, dy);
                    if (d >= min - .02)
                        return;
                    if (d < 1e-6) {
                        const angle = (a.id * 2.399963 + b.id * .618) % (Math.PI * 2);
                        dx = Math.cos(angle);
                        dy = Math.sin(angle);
                        d = 0;
                    }
                    else {
                        dx /= d;
                        dy /= d;
                    }
                    // Resolve exactly one direction per pair before separation changes contact.
                    if(!this.dominoContact(a,b,dx,dy))this.dominoContact(b,a,-dx,-dy);
                    const p = (min - d + .025) * .5;
                    a.x -= dx * p;
                    a.y -= dy * p;
                    b.x += dx * p;
                    b.y += dy * p;
                    this.wallResolve(a, ar);
                    this.wallResolve(b, br);
                });
            }
            for (const m of this.list)
                this.heroContacts(m, false);
        }
    }
    arrivalPulse(x, y) {
        for (const m of this.list) {
            if (m.dead || ENEMY_DEFS[m.defId]?.bossTier)
                continue;
            const def = ENEMY_DEFS[m.defId], dx = m.x - x, dy = m.y - y, d = Math.hypot(dx, dy), reach = this.squad.cfg.unitRadius + def.radius + 9;
            if (d > reach || !this.lineClear(x, y, m.x, m.y))
                continue;
            const angle = d > 1e-6 ? Math.atan2(dy, dx) : m.id * 2.399963;
            const nx = Math.cos(angle), ny = Math.sin(angle);
            // Recoil is non-damaging and cannot immediately trigger a bite.
            m.state = `recoil`;
            m.stateTime = 0;
            m.recoilDuration = Math.max(.45, m.recoilDuration ?? 0);
            m.hitCd = Math.max(m.hitCd, .5);
            const power = 110 + 45 * (1 - d / reach);
            m.kx = nx * power;
            m.ky = ny * power;
        }
    }
    afterHit(m, interval, power, x, y, dx, dy) {
        m.hitCd = Math.max(.7, interval);
        if(ENEMY_DEFS[m.defId]?.bossTier){m.state=`recover`;m.stateTime=0;m.kx=0;m.ky=0;return;}
        m.state = `recoil`;
        m.stateTime = 0;
        m.recoilDuration = Math.max(.55, Math.min(1.1, interval + .1));
        if (dx === undefined) {
            let a = m.x - x, b = m.y - y, d = Math.hypot(a, b) || 1;
            dx = a / d;
            dy = b / d;
        }
        const impulse = Math.max(120, power * 2.1, ENEMY_DEFS[m.defId].speed * 3.2);
        m.kx = dx * impulse;
        m.ky = dy * impulse;
        m.faceX = dx >= 0 ? -1 : 1;
    }
};
