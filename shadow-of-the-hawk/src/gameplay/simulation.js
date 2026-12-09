// Керування — лише Tactical Command (рішення власника, 0.82.2): перемикач Classic прибрано з налаштувань.
// Код Classic лишається для старих тестів: ядро тестів (tests/extract-core.cjs) бере лише оголошення, тож там
// tacticalModePreference = false; у грі присвоєння нижче вмикає Tactical для всіх сцен.
var tacticalModePreference = false;
function tacticalSetting() { return tacticalModePreference; }
tacticalModePreference = true;
var Simulation = class {
    cfg;
    arena;
    bus = new EventBus;
    rng;
    squad;
    enemies;
    combat;
    warrior;
    trance;
    mastery;
    /** @type {any} лут, золото, скрині (gameplay/loot.js); вмикає сцена */
    loot;
    /** @type {any} */
    perks;
    /** @type {any} пасивки класів (gameplay/class-passives.js) */
    passives = null;
    time = 0;
    gameOver = false;
    autoSpawn = true;
    viewRadius = 260;
    spawnAcc = 0;
    forestBosses = new Set();
    forestBossVariant = `forestSerpent`;
    director = null;
    expeditionVisited = new Set();
    expeditionBossKills = new Set();
    expeditionExpired = false;
    constructor(config, arena, seed) {
        this.cfg = config;
        this.arena = arena;
        this.rng = new SeededRandom(seed);
        this.squad = new Squad(config, arena, this.bus, this.rng, arena.spawn);
        this.squad.tactical = config.tacticalCommand ?? tacticalSetting();
        this.enemies = new EnemySystem(this.squad, arena, this.bus, this.rng);
        this.combat = new CombatSystem(this.squad, this.enemies, arena, this.bus, this.rng);
        this.warrior = new WarriorSystem(this.squad, this.enemies, this.bus, this.rng);
        this.combat.warrior = this.warrior;
        this.warrior.skills = this.combat.skills;
        this.trance = new BattleTrance(this);
        this.squad.tranceTempo = () => LEGACY_COMBAT.trance ? this.trance.tempo : TRANCE_TEMPO.D;
        this.mastery = new RunMastery(this);
        // Вороги сильніші й численніші з рівнем героїв (data/level-scaling.js). До LootSystem — еліта множить уже масштабоване.
        this.bus.on(`enemySpawned`, e => this.scaleEnemy(e.enemy));
        // Вампіризм котів ближнього бою (MELEE_LIFESTEAL у data/class-stats.js): з будь-якої шкоди ворогу, з КД.
        this.bus.on(`damage`, e => this.meleeLifesteal(e));
        // Базові стати класів (дев-панель ' → «Стати класів») → HERO_CLASSES; меню оновлює ХП котів цієї симуляції.
        classStatsSim = this; applyClassStats();
        this.perks = new PerkSystem(this);
        this.loot = new LootSystem(this);
        this.passives = new ClassPassives(this);
        if(arena.procedural){this.forestBossVariant=arena.bossVariant;this.director=new ForestEncounterDirector(this,arena.seed);this.expeditionVisited.add(arena.zones[0]?.id??`village`);
            this.bus.on(`enemyDied`,e=>{const zone=(e.bossZone&&arena.zones.find(z=>z.id===e.bossZone))??arena.zones.find(z=>z.boss===e.defId);if(zone)this.expeditionBossKills.add(zone.id);});
        }
        this.bus.on(`transfer`, ({ x, y, pulse }) => { if (pulse !== false) this.enemies.arrivalPulse(x, y); });
        this.bus.on(`gameOver`, () => this.gameOver = true);
        this.alphaEvents = [];
        for (const event of [
            `catalyst`, `dominoImpact`, `damage`, `blocked`, `split`, `rejoin`, `unitDown`, `unitRevived`, `unitDied`, `holdExpired`, `collectRequested`, `transfer`, `bounce`, `gameOver`
        ])
            this.bus.on(event, data => {
                this.alphaEvents.push({ time: +this.time.toFixed(3), event, ...data });
                if (this.alphaEvents.length > 500)
                    this.alphaEvents.shift();
            });
    }
    /** Відстань від лідера до найближчого живого ворога — лише коли увімкнено бойовий гурт (дев-панель → Рух). */
    huddleThreatDistance(head) {
        if ((this.squad.cfg.huddleMode ?? 0) < .5)
            return Infinity;
        let best = Infinity;
        for (const e of this.enemies.list) {
            if (e.dead || !(e.hp > 0))
                continue;
            const d = Math.hypot(e.x - head.x, e.y - head.y);
            if (d < best)
                best = d;
        }
        return best;
    }
    update(dt, input) {
        if (this.gameOver || this.mastery.pending || this.loot?.blocking || !Number.isFinite(dt) || dt <= 0)
            return;
        this.time += dt;
        if(this.arena.expeditionSeconds&&this.time>=this.arena.expeditionSeconds-1e-7){
            this.time=this.arena.expeditionSeconds;this.expeditionExpired=true;
            this.squad.leader.hp=0;this.squad.leader.dead=true;
            this.bus.emit(`gameOver`,{x:this.squad.leader.x,y:this.squad.leader.y,reason:`forestDeadline`});return;
        }
        const fearedAtStart=this.squad.tactical&&this.squad.stunLeft>0;
        {
            // ЛКМ — вислати кота в точку (лише Tactical); ПКМ — відчепити хвостового кота на місці (будь-який режим).
            const q=this.squad;
            q.sendCd=Math.max(0,q.sendCd-dt);
            q.focus=null;q.focusCd=0;
            for(const c of input.orders?.splice(0)??[]){
                if(fearedAtStart)continue;
                if(c.button===0&&q.tactical)q.sendTail(c.x,c.y);
                if(c.button===2)q.detachTailHere();
            }
            if(fearedAtStart) input={...input,dash:false,ability:false,brake:false};
        }
        // Shift: час уповільнений у 5 разів (сцена), лідер іде прямо, без повороту.
        if(input.slowTime)input={...input,targetAngle:null,turnAxis:0,brake:false};
        const head=this.squad.leader, beforeX=head.x,beforeY=head.y;
        input=this.warrior.arts?.steer(input)??input;
        this.squad.threatDistance=this.huddleThreatDistance(head);
        this.squad.update(dt, input);
        this.enemies.recordLeaderMotion(head.x-beforeX,head.y-beforeY,dt);
        if(this.director){const h=this.squad.leader,z=this.zoneForPoint(h.x,h.y);if(z)this.expeditionVisited.add(z.id);}
        this.enemies.update(dt);
        if (this.gameOver)
            return;
        this.combat.update(dt);
        this.perks.update(dt);
        this.passives.update(dt);
        this.warrior.update(dt, this.squad.tactical&&this.squad.stunLeft>0?{...input,ability:false,dash:false}:input);
        this.trance.update(dt);
        this.mastery.updatePickups(dt);
        this.loot.update(dt);
        this.mastery.refresh();
        if (this.autoSpawn)
            this.updateSpawner(dt);
    }
    setViewport(viewport) {
        if (viewport && viewport.width > 20 && viewport.height > 20 && Number.isFinite(viewport.width) && Number.isFinite(viewport.height) && Number.isFinite(viewport.x) && Number.isFinite(viewport.y)) {
            this.spawnViewport = {
                x: viewport.x, y: viewport.y, w: viewport.width, h: viewport.height
            };
            this.viewRadius = Math.hypot(viewport.width, viewport.height) / 2;
            this.squad.commandViewport = this.spawnViewport;
        }
    }
    spawnRect() {
        const h = this.squad.leader, v = this.spawnViewport;
        return (v && h.x >= v.x && h.x <= v.x+v.w && h.y >= v.y && h.y <= v.y+v.h ? v : null) ?? {
            x: h.x - 240, y: h.y - 135, w: 480, h: 270
        };
    }
    updateSpawner(dt) {
        const forest=this.arena.decor===`forest`;
        if(forest) this.spawnForestBoss(!!this.director);
        if(this.director){this.director.update(dt);return;}
        const safe=forest && this.forestSafe(this.squad.leader.x,this.squad.leader.y);
        if(safe){this.spawnAcc=0;return;}
        const bossActive=forest && this.enemies.list.some(m=>m.forestBoss&&!m.dead&&Math.hypot(m.x-this.squad.leader.x,m.y-this.squad.leader.y)<420);
        const rate = forest ? Math.min(spawnConfig.baseRate+spawnConfig.rateGrowthPerSec*this.time,spawnConfig.baseRate*2.2)*(bossActive?.48:1) : Math.max(0, spawnConfig.baseRate + spawnConfig.rateGrowthPerSec * this.time);
        const countMult = enemyLevelMult('count', heroAverageLevel(this.squad));
        this.spawnAcc = Math.min(16, this.spawnAcc + rate * countMult * dt);
        this.waveClock = (this.waveClock ?? 0) + dt;
        if (this.waveClock < .65)
            return;
        this.waveClock = 0;
        const v = this.spawnRect(), far = Math.max(v.w, v.h) * 1.7;
        const allies = [this.squad.leader, ...this.squad.aliveUnits()];
        this.enemies.list = this.enemies.list.filter(m => !m.dead && (m.forestBoss || !(m.x < v.x - far || m.x > v.x + v.w + far || m.y < v.y - far || m.y > v.y + v.h + far) || allies.some(u => Math.hypot(u.x - m.x, u.y - m.y) < 160)));
        const cap=forest?Math.min(spawnConfig.maxEnemies,Math.round(spawnConfig.maxEnemies*(bossActive?.08:.24)*countMult)):spawnConfig.maxEnemies;
        let count = Math.min(Math.floor(this.spawnAcc), Math.max(0, cap - this.enemies.list.length), 10);
        this.spawnAcc -= count;
        if (this.enemies.list.length >= cap)
            this.spawnAcc = Math.min(this.spawnAcc, 1);
        while (count > 0) {
            const group = Math.min(count, 2 + Math.floor(this.rng.next() * 3)), side = Math.floor(this.rng.next() * 4), along = this.rng.next();
            for (let j = 0; j < group; j++)
                if (!this.spawnRandom(undefined, { side, along }))
                    this.spawnAcc = Math.min(4, this.spawnAcc + 1);
            count -= group;
        }
        this.enemies.rebuildGrid();
    }
    meleeLifesteal(e) {
        if (e.kind !== `enemy` || !(e.amount > 0)) return;
        const q = this.squad, u = e.leaderHit ? q.leader : e.attackerId === undefined ? null : q.aliveUnits().find(c => c.id === e.attackerId);
        if (!u || u.dead || u.hp <= 0 || u.mode === `down` || HERO_CLASSES[u.classId]?.role !== `melee`) return;
        const now = this.enemies.clock, c = MELEE_LIFESTEAL;
        if (!(c.pct > 0) || now < (u.lifestealReady ?? 0) || u.hp >= u.maxHp) return;
        u.lifestealReady = now + c.cd;
        // cap — межа фактично відновленого ХП за раз (після множників лікування).
        const healMult = healMultOf(u) * (q.loot?.enabled ? q.loot.boons?.healMult(u) ?? 1 : 1);
        const amount = c.cap > 0 ? Math.min(e.amount * c.pct / 100, c.cap / Math.max(1e-6, healMult)) : e.amount * c.pct / 100;
        if (u === q.leader) q.healLeader(amount, u); else q.healUnit(u, amount, u);
    }
    scaleEnemy(m) {
        const level = heroAverageLevel(this.squad);
        m.hp = m.maxHp = Math.max(1, Math.round(m.maxHp * enemyLevelMult('hp', level)));
        m.dmgMult = (m.dmgMult ?? 1) * enemyLevelMult('damage', level);
    }
    spawnRandom(id, cluster) {
        if (this.enemies.list.length >= spawnConfig.maxEnemies)
            return null;
        if(this.arena.decor===`forest`)return this.spawnForestEnemy(id,cluster);
        const type = id ?? this.pickDef(), def = ENEMY_DEFS[type];
        if (!def)
            return null;
        const casterFull=(type)=>{const c=ENEMY_DEFS[type]?.edgeCaster;return !!c&&this.enemies.list.filter(m=>!m.dead&&m.defId===type).length>=c.maxAlive;};
        if (casterFull(type))
            return null;
        const v = this.spawnRect(), h = this.squad.leader, heroes = [h, ...this.squad.aliveUnits()], margin = Math.max(18, spawnConfig.ringMargin * .6) + def.radius;
        for (let k = 0; k < 48; k++) {
            const side = k < 12 && cluster ? cluster.side : Math.floor(this.rng.next() * 4), a = k < 12 && cluster ? clamp(cluster.along + this.rng.range(-.13, .13), 0, 1) : this.rng.next(), off = margin + this.rng.range(0, 38);
            let x, y;
            if (side === 0 || side === 2) {
                x = v.x + a * v.w;
                y = side === 0 ? v.y - off : v.y + v.h + off;
            }
            else {
                x = side === 1 ? v.x + v.w + off : v.x - off;
                y = v.y + a * v.h;
            }
            if (x < def.radius + 2 || x > this.arena.width - def.radius - 2 || y < def.radius + 2 || y > this.arena.height - def.radius - 2)
                continue;
            if (!(x + def.radius < v.x || x - def.radius > v.x + v.w || y + def.radius < v.y || y - def.radius > v.y + v.h))
                continue;
            if (solidContact(this.arena.solids, x, y, def.radius))
                continue;
            if (heroes.some(u => Math.hypot(u.x - x, u.y - y) < def.radius + this.cfg.leaderRadius + 24))
                continue;
            if (this.enemies.list.some(m => !m.dead && Math.hypot(m.x - x, m.y - y) < def.radius + ENEMY_DEFS[m.defId].radius + 2))
                continue;
            return this.enemies.spawn(type, x, y);
        }
        return null;
    }
    zoneForPoint(x, y, slack = 140) {
        const zones = this.arena.zones ?? [];
        let best = null, bestDist = Infinity;
        for (const zone of zones) {
            const dist = Math.hypot(zone.x - x, zone.y - y) - zone.r;
            if (dist <= slack && dist < bestDist) {
                best = zone;
                bestDist = dist;
            }
        }
        return best;
    }
    forestSafe(x,y,pad=0) { return (this.arena.zones??[]).some(z=>z.kind===`friendly` && Math.hypot(z.x-x,z.y-y)<z.r+pad); }
    forestPool(x,y) {
        const z=this.zoneForPoint(x,y,330);
        if(this.arena.procedural&&!z){
            const onRoad=this.arena.roads.some(road=>road.points.slice(1).some((b,i)=>forestSegmentDistance(x,y,road.points[i],b)<road.halfWidth+60));
            return onRoad?[`koboldKnife`,`koboldSpear`,`koboldSlinger`,`hoodedHexer`,`forestWolf`]:[`forestWolf`,`forestSpider`,`wildBoar`,`hoodedHexer`];
        }
        return z?.pool??this.arena.defaultEnemyPool;
    }
    forestSpawnClear(x,y,r) {
        const h=this.squad.leader;
        return x>r+4 && y>r+4 && x<this.arena.width-r-4 && y<this.arena.height-r-4 && !this.forestSafe(x,y,r+8) && !solidContact(this.arena.solids,x,y,r+3) && [h,...this.squad.aliveUnits()].every(u=>Math.hypot(u.x-x,u.y-y)>r+this.cfg.leaderRadius+28) && this.enemies.list.every(m=>m.dead||Math.hypot(m.x-x,m.y-y)>r+ENEMY_DEFS[m.defId].radius+4);
    }
    forestSpawnHidden(id,x,y,margin=0){
        const v=this.spawnRect(),def=ENEMY_DEFS[id],pad=Math.max(def.radius,forestEnemyVisuals[id]?.height??0)+margin;
        return x+pad<v.x||x-pad>v.x+v.w||y+pad<v.y||y-pad>v.y+v.h;
    }
    spawnForestBoss(staged=false) {
        const h=this.squad.leader;
        if(staged&&this.enemies.list.some(m=>!m.dead&&m.forestBoss&&Math.hypot(m.x-h.x,m.y-h.y)<420))return;
        for(const z of this.arena.zones??[]) {
            if(!z.boss||this.forestBosses.has(z.id)||Math.hypot(h.x-z.x,h.y-z.y)>z.r+(staged?440:140))continue;
            if(staged&&!z.final&&this.time<45)continue;
            const id=z.id===`ancientTree`||z.final?this.forestBossVariant:z.boss, def=ENEMY_DEFS[id], cx=z.bossAt?.x??z.x, cy=z.bossAt?.y??z.y;
            for(let k=0;k<24;k++){
                const a=k*Math.PI/12, rr=k?Math.min(z.r*.55,30+k*6):0, x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;
                if(staged&&!this.forestSpawnHidden(id,x,y,20)||!this.forestSpawnClear(x,y,def.radius))continue;
                const m=this.enemies.spawn(id,x,y);
                const party=1+this.squad.aliveUnits().length;
                const factor=Math.max(1,party/4)*(1+Math.max(0,this.mastery.level-1)*.12);
                m.hp=m.maxHp=Math.round(def.maxHp*factor);m.forestBoss=true;m.homeZone=z.id;m.homeX=x;m.homeY=y;this.forestBosses.add(z.id);break;
            }
        }
    }
    spawnForestEnemy(id,cluster) {
        const h=this.squad.leader,v=this.spawnRect();
        if(this.forestSafe(h.x,h.y))return null;
        // Zone influence is evaluated at the actual spawn point. Nearby encounters
        // use their own pool, never a random type from a distant location.
        const here=this.zoneForPoint(h.x,h.y,130);
        const local=here?.kind===`hostile`||here?.kind===`boss`?here:null;
        const margin=Math.max(32,spawnConfig.ringMargin*.6);
        for(let k=0;k<64;k++){
            const side=k<16&&cluster?cluster.side:Math.floor(this.rng.next()*4), a=k<16&&cluster?clamp(cluster.along+this.rng.range(-.16,.16),0,1):this.rng.next(), off=margin+this.rng.range(0,38);
            let x=side===0||side===2?v.x+a*v.w:side===1?v.x+v.w+off:v.x-off;
            let y=side===1||side===3?v.y+a*v.h:side===0?v.y-off:v.y+v.h+off;
            const z=this.zoneForPoint(x,y,330);
            if(local&&z?.id!==local.id)continue;
            const pool=this.forestPool(x,y), type=id??this.pickFromPool(pool), def=ENEMY_DEFS[type];
            if(!def||def.bossTier||((!id||this.arena.procedural)&&!pool?.includes(type))||!this.forestSpawnClear(x,y,def.radius))continue;
            if(def.edgeCaster&&this.enemies.list.filter(m=>!m.dead&&m.defId===type).length>=def.edgeCaster.maxAlive)continue;
            const art=forestEnemyVisuals[type], visualMargin=Math.max(def.radius,art?.height??0);
            if(!(x+visualMargin<v.x||x-visualMargin>v.x+v.w||y+visualMargin<v.y||y-visualMargin>v.y+v.h))continue;
            // Spiders may descend inside the visible forest, never on top of a cat.
            if(type===`forestSpider`){
                for(let j=0;j<12;j++){
                    const px=v.x+v.w*this.rng.range(.15,.85),py=v.y+v.h*this.rng.range(.15,.85);
                    if(Math.hypot(px-h.x,py-h.y)<75||!this.forestPool(px,py)?.includes(type)||!this.forestSpawnClear(px,py,def.radius))continue;
                    const m=this.enemies.spawn(type,px,py);m.dropLeft=.9;m.homeZone=this.zoneForPoint(px,py,330)?.id??`wilds`;return m;
                }
                continue;
            }
            const m=this.enemies.spawn(type,x,y);m.homeZone=z?.id??`wilds`;return m;
        }
        return null;
    }
    pickFromPool(pool) {
        const ids=(pool??[]).filter(id=>ENEMY_DEFS[id] && ENEMY_DEFS[id].spawnWeight>0);
        return ids.length?ids[Math.floor(this.rng.next()*ids.length)]:null;
    }
    pickDef() {
        const head=this.squad.leader;
        if(this.arena.decor===`forest`)return this.pickFromPool(this.forestPool(head.x,head.y));
        const eligible = Object.values(ENEMY_DEFS).filter(def => (def.id===`rat`||def.id===`wolf`) && this.time >= def.unlockTime && Number.isFinite(def.spawnWeight) && def.spawnWeight > 0);
        if (!eligible.length)
            return null;
        const totalWeight = eligible.reduce((total, def) => total + def.spawnWeight, 0);
        let roll = this.rng.next() * totalWeight;
        for (const def of eligible) {
            roll -= def.spawnWeight;
            if (roll <= 0)
                return def.id;
        }
        return eligible[eligible.length - 1].id;
    }
};
