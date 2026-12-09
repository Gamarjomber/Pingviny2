var PICKUP_BOOST = Object.freeze({initial: 30, additional: 15, max: 60, duration: 2.5, fadeTime: 1});
// RC29: absolute preferred depth and signed lateral fraction of the cone half-angle.
// Depth is normalized to the cut's near/far range, never to the classes present.
var SCATTER_ZONES = Object.freeze({
    knight: {depth:.94, side:0, tier:3}, warrior: {depth:.88, side:-.35, tier:3},
    swordsman: {depth:.82, side:.78, tier:3}, rogue: {depth:.60, side:-.94, tier:2},
    priest: {depth:.51, side:-.16, tier:1}, bard: {depth:.47, side:.16, tier:1},
    archer: {depth:.43, side:.88, tier:0}, mage: {depth:.18, side:-.27, tier:0},
    gunner: {depth:.10, side:.27, tier:0}
});
var TRANSFER_REWARDS = Object.freeze({pickup:8, pulse:5});
var Squad = class {
    cfg;
    world;
    bus;
    rng;
    leader;
    chain = [];
    /** Бойова купка: відстань до найближчого ворога (ставить Simulation), плавний коефіцієнт 0..1 і стан переходу. */
    threatDistance = Infinity;
    huddle = 0;
    huddleRaw = 0;
    huddleHold = 0;
    huddleFlip = [1, 1, 1];
    groups = [];
    /** @type {any[]} */
    transferEffects = [];
    transferSerial = 0;
    fallen = [];
    modifiers = new Modifiers;
    trail = new Trail;
    godMode = false;
    tranceTempo = () => TRANCE_TEMPO.D;
    chainMode = `trail`;
    frontGuardHalfArc = 0;
    /** @type {((u:any,damage:number,x:number,y:number)=>number)|null} */
    bastionIntercept = null;
    onClassPickup = null;
    nextUnitId = 1;
    nextGroupId = 1;
    /** @type {Set<number>} */
    cutContactLocks = new Set();
    biteCooldownLeft = 0;
    biteNeedsExit = false;
    pinX = [];
    pinY = [];
    pinH = [];
    pen = { x: 0, y: 0 };
    headPath = [];
    railWallPushes = 0;
    penGuardHits = 0;
    drive = new DriveModel;
    bounceLeft = 0;
    abilitySpeed = 0;
    pickupBoostLeft = 0;
    pickupBoostPeak = 0;
    pickupImpulse = false;
    rewardClock = 0;
    prevHead = { x: 0, y: 0 };
    prevChain = [];
    turnAccum = 0;
    turnSign = 0;
    reverseBite = null;
    reverseArmed = true;
    route = [];
    motionOrigins = new Map;
    motionLimit = 0;
    tactical = false;
    /** @type {{x:number,y:number,w:number,h:number}|null} */
    commandViewport = null;
    sendCd = 0;
    focusCd = 0;
    /** @type {{x:number,y:number,target?:any,left:number}|null} */
    focus = null;
    stunLeft = 0;
    ringCooldownLeft = 0;
    /** Бонуси кільця з карток (perks.js) */
    ringBonus = null;
    /** @type {any} лідерські здібності (gameplay/leader-arts.js) */
    leaderArts = null;
    /** @type {any} бафи котів (gameplay/perks.js) */
    perks = null;
    /** @type {any} лут (gameplay/loot.js) */
    loot = null;
    /** Максимум котів у загоні без лідера. Рушій дозволяє 9; сцени гри ставлять SQUAD_MAX_CATS (RC37.90: 4). */
    maxUnits = 9;
    /** @type {any} пасивки класів */
    passives = null;
    selfContact = false;
    selfClearTime = 0;
    fearYield = false;
    commandTargets(unit,candidates,maxTargets) {
        const dist=e=>Math.hypot(e.x-unit.x,e.y-unit.y);
        const list=candidates.slice().sort((a,b)=>dist(a)-dist(b)||a.id-b.id);
        const f=this.focus;
        if(f?.target&&!f.target.dead&&list.includes(f.target))return [f.target,...list.filter(e=>e!==f.target)].slice(0,maxTargets);
        if(f&&!f.target){const d=e=>Math.hypot(e.x-f.x,e.y-f.y);const near=list.filter(e=>d(e)<=64).sort((a,b)=>d(a)-d(b)||dist(a)-dist(b));return [...near,...list.filter(e=>!near.includes(e))].slice(0,maxTargets);}
        return list.slice(0,maxTargets);
    }
    sendTail(x,y) {
        if(!this.tactical||this.stunLeft>0||this.sendCd>1e-8||!Number.isFinite(x)||!Number.isFinite(y))return false;
        // Двійник розбійниці в загоні йде в Deployment першим — навіть коли котів у ланцюзі вже нема.
        if(this.perks?.rogue?.sendDouble(x,y)){this.sendCd=COMMAND_SEND_COOLDOWN;return true;}
        // Котів у ланцюзі нема — та сама кнопка відправляє в Deployment самого лідера (Space — скасувати).
        if(this.chain.length<1)return this.deployLeader(x,y);
        const u=this.chain.at(-1),r=this.cfg.unitRadius,spacing=4*r;
        // Кіт щойно повернувся з Deployment — ще не можна (КД CAT_DEPLOY_COOLDOWN після того, як устав у стрій).
        if(this.deployBlocked(u))return false;
        x=clamp(x,r,this.world.width-r);y=clamp(y,r,this.world.height-r);
        const reserved=this.groups.map(g=>g.destination??g);
        const points=[{x,y}];
        for(let ring=1;ring<=10;ring++)for(let k=0;k<ring*8;k++){const a=k*TAU/(ring*8);points.push({x:x+ring*spacing*Math.cos(a),y:y+ring*spacing*Math.sin(a)});}
        let destination=null,path=null,attempts=0;
        for(const p of points){
            if(!this.safeTransferPoint(p.x,p.y,r)||reserved.some(g=>Math.hypot(p.x-(g.x??g.cx),p.y-(g.y??g.cy))<spacing-.01))continue;
            path=this.segmentClear(u.x,u.y,p.x,p.y)?[p]:this.followPath(u,p);
            if(path){destination=p;break;}
            if(++attempts>=8)break;
        }
        if(!destination)return false;
        const slot=this.chain.length;this.chain.pop();this.cutContactLocks.delete(u.id);
        u.mode='travel';u.prevDeployMode='travel';u.cutSlot=slot;u.unsettled=false;u.recoverPath=null;u.recovering=false;u.headPass=false;u.slot=0;
        const g={id:this.nextGroupId++,units:[u],cx:u.x,cy:u.y,slots:[{x:0,y:0}],radius:r+3,timeLeft:null,permanent:true,age:0,leftContact:false,pendingJoin:false,destination,path,blocked:0,travelAge:0,transit:true,launchLocked:true,launchDelay:COMMAND_PICKUP_LOCK};
        u.groupId=g.id;this.groups.push(g);this.sendCd=COMMAND_SEND_COOLDOWN;
        return true;
    }
    detachTailHere() {
        // Right click: detach the real tail, not a decoy, at its current position.
        const u=this.chain.at(-1);
        if(!u||u.dead||u.hp<=0)return false;
        const slot=this.chain.length,r=this.cfg.unitRadius;
        this.chain.pop();this.cutContactLocks.delete(u.id);
        Object.assign(u,{mode:'hold',prevDeployMode:'hold',cutSlot:slot,unsettled:false,recoverPath:null,recovering:false,headPass:false,slot:0});
        const g={id:this.nextGroupId++,units:[u],cx:u.x,cy:u.y,slots:[{x:0,y:0}],radius:r+3,timeLeft:null,permanent:true,age:0,leftContact:false,pendingJoin:false,destination:{x:u.x,y:u.y},path:[],blocked:0,travelAge:0,transit:false,launchLocked:true,launchDelay:COMMAND_PICKUP_LOCK};
        u.groupId=g.id;this.groups.push(g);
        this.deployTravel(g);
        return true;
    }
    deployTravel(g) {
        const u=g.units[0];g.transit=false;g.destination={x:u.x,y:u.y};g.cx=u.x;g.cy=u.y;g.age=0;g.timeLeft=this.cfg.holdDuration;u.mode='hold';
        this.bus.emit('split',{groupId:g.id,groupIds:[g.id],unitIds:[u.id],eligibleUnitIds:[u.id],count:1,x:u.x,y:u.y,placement:'command',rewardCount:0});
    }
    /**
     * Tactical Command: лідер іде в Deployment, коли котів у ланцюзі вже нема. Іде до точки (прямою, 53 ед./с),
     * там стоїть як висаджений кіт (mode 'hold': бафи Deployment працюють і для нього). Space — скасувати.
     * Точку, до якої нема прямого проходу, замінює найближча досяжна; нічого не знайшлось — стає на місці.
     */
    deployLeader(x,y) {
        const h=this.leader;if(!this.tactical||this.leaderDeploy||(this.leaderDeployCd??0)>0||this.stunLeft>0||h.dead||this.ringGroup())return false;
        const r=this.cfg.leaderRadius,reserved=this.groups.map(g=>g.destination??g),spacing=4*this.cfg.unitRadius;
        x=clamp(x,r,this.world.width-r);y=clamp(y,r,this.world.height-r);
        let dest=null;
        for(let ring=0;ring<=6&&!dest;ring++)for(let k=0;k<Math.max(1,ring*8)&&!dest;k++){
            const a=k*TAU/Math.max(1,ring*8),p={x:x+ring*spacing*Math.cos(a),y:y+ring*spacing*Math.sin(a)};
            if(this.safeTransferPoint(p.x,p.y,r)&&this.segmentClear(h.x,h.y,p.x,p.y)&&!reserved.some(g=>Math.hypot(p.x-(g.x??g.cx),p.y-(g.y??g.cy))<spacing-.01))dest=p;
        }
        dest??={x:h.x,y:h.y};
        this.leaderDeploy={x:dest.x,y:dest.y,prevMode:h.mode};h.mode='travel';this.sendCd=COMMAND_SEND_COOLDOWN;this.leaderDeployCd=LEADER_DEPLOY_COOLDOWN*this.deployCdMult();
        this.bus.emit('leaderDeploy',{x:dest.x,y:dest.y});
        return true;
    }
    /** Кіт ще на КД Deployment: повертається у стрій або CAT_DEPLOY_COOLDOWN (8 с) після того. */
    /** Множник КД Deployment (благословення «Швидкі накази»). */
    deployCdMult(){return this.loot?.enabled?this.loot.boons?.deployCdMult()??1:1;}
    deployBlocked(u){return !!u&&(!!u.deployLock||(u.deployCd??0)>0);}
    cancelLeaderDeploy() {
        const d=this.leaderDeploy;if(!d)return false;
        this.leader.mode=d.prevMode;this.leaderDeploy=null;
        this.bus.emit('leaderRecall',{x:this.leader.x,y:this.leader.y});
        return true;
    }
    // Лідер у Deployment: іде до своєї точки, далі стоїть. Звичайне кермування й ривок вимкнено.
    moveDeployedLeader(dt) {
        const h=this.leader,d=this.leaderDeploy;
        if(h.classId==='rogue'&&Math.hypot(d.x-h.x,d.y-h.y)>.5){this.bus.emit('deployBlink',{unitId:'leader',x0:h.x,y0:h.y,x:d.x,y:d.y});h.heading=Math.atan2(d.y-h.y,d.x-h.x);h.x=d.x;h.y=d.y;}
        const dist=Math.hypot(d.x-h.x,d.y-h.y),step=Math.min(53*(h.deployRush??1)*dt,dist);
        if(dist>.5){h.heading=Math.atan2(d.y-h.y,d.x-h.x);h.x+=(d.x-h.x)*step/dist;h.y+=(d.y-h.y)*step/dist;h.speed=step/Math.max(dt,1e-6);}
        else{h.speed=0;h.mode='hold';h.deployArrived=true;}
        this.recordHeadPath();
    }
    updateTravel(g,dt) {
        if(g.pendingJoin)return;
        const u=g.units[0],r=this.cfg.unitRadius;
        g.travelAge+=dt;
        // Розбійниця не йде, а телепортується на точку Deploy (точка вже перевірена як безпечна).
        if(u.classId==='rogue'&&g.travelAge>=DEPLOY_SKILLS.rogue.blink){this.bus.emit('deployBlink',{unitId:u.id,x0:u.x,y0:u.y,x:g.destination.x,y:g.destination.y});u.heading=Math.atan2(g.destination.y-u.y,g.destination.x-u.x);u.x=g.destination.x;u.y=g.destination.y;g.path=[];g.cx=u.x;g.cy=u.y;this.deployTravel(g);return;}
        if(u.classId==='rogue')return;   // зникла в диму — стоїть до телепорту
        const waypoint=g.path[0]??g.destination;
        const speed=53*(u.deployRush??1);   // «Ривок до позиції» самурая прискорює
        const d=Math.hypot(waypoint.x-u.x,waypoint.y-u.y),step=Math.min(speed*dt,d);
        let x=d>1e-8?u.x+(waypoint.x-u.x)*step/d:u.x,y=d>1e-8?u.y+(waypoint.y-u.y)*step/d:u.y;
        const blockedBy=(a,rad)=>Math.hypot(x-a.x,y-a.y)<rad+r-.01&&Math.hypot(x-a.x,y-a.y)<Math.hypot(u.x-a.x,u.y-a.y)-1e-8;
        const snake=[this.leader,...this.chain];
        const snakeBlocked=()=>snake.some(a=>blockedBy(a,a===this.leader?this.cfg.leaderRadius:r)) || this.chain.some((a,i)=>{const b=snake[i];return Math.hypot(a.x-b.x,a.y-b.y)<this.baseSpacing()*1.8&&this.biteLinkDistance({x,y},a,b)<r*2&&this.biteLinkDistance({x,y},a,b)<this.biteLinkDistance(u,a,b)-1e-8;});
        // Crossing travel lanes should not deadlock two launched cats. Transit units may pass through one another; only deployed groups block travel.
        const otherBlocked=()=>this.groups.some(other=>other!==g&&!other.transit&&other.units.some(a=>blockedBy(a,r)));
        const wallClear=()=>this.safeTransferPoint(x,y,r);
        if(!snakeBlocked()&&!otherBlocked()&&wallClear()){
            if(step>1e-8){u.heading=Math.atan2(y-u.y,x-u.x);u.x=x;u.y=y;g.blocked=0;}
            if(d<=speed*dt+1e-8)g.path.shift();
        }else {
            g.blocked+=dt;
            // Wait at the moving snake. For other bodies/walls, replan at a bounded rate.
            if(!snakeBlocked()&&g.blocked>=.25&&g.travelAge>=(g.replanAt??0)){
                g.replanAt=g.travelAge+.5;
                const avoid=this.groups.filter(other=>other!==g&&!other.transit).flatMap(other=>other.units);
                const path=this.followPath(u,g.destination,avoid);
                if(path){g.path=path;g.blocked=0;}
            }
        }
        g.cx=u.x;g.cy=u.y;
        const pickup=Math.hypot(u.x-this.leader.x,u.y-this.leader.y)<=this.groupRadius(g)+this.cfg.leaderRadius;
        if(!g.launchLocked&&!pickup)g.leftContact=true;
        if(!g.launchLocked&&pickup&&g.leftContact&&this.segmentClear(u.x,u.y,this.leader.x,this.leader.y)){
            g.pendingJoin=true;g.joinRequestedAt=this.joinSerial=(this.joinSerial??0)+1;this.bus.emit('collectRequested',{groupId:g.id,count:1});return;
        }
        if(!g.path.length&&Math.hypot(u.x-g.destination.x,u.y-g.destination.y)<.01)this.deployTravel(g);
        // Permanent command: a snake obstruction waits, until the cat is recalled.
    }
    tailContact(to,margin=0) {
        const r=this.cfg.leaderRadius+this.cfg.unitRadius+margin;
        let hit=null;
        for(let i=1;i<this.chain.length;i++){
            const a=this.chain[i-1],b=this.chain[i];if(a.unsettled||b.unsettled)continue;
            const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
            const f=len?clamp(((to.x-a.x)*dx+(to.y-a.y)*dy)/len,0,1):1;
            const p={x:a.x+dx*f,y:a.y+dy*f};
            if((i>1||f>.55||Math.hypot(to.x-a.x,to.y-a.y)>r)&&Math.hypot(to.x-p.x,to.y-p.y)<=r&&this.segmentClear(to.x,to.y,p.x,p.y)&&Math.sqrt(len)<=this.baseSpacing()*1.8){hit=p;break;}
            if(Math.hypot(to.x-b.x,to.y-b.y)<=r&&this.segmentClear(to.x,to.y,b.x,b.y)){hit=b;break;}
        }
        return hit;
    }
    selfRicochet(from,to) {
        if(this.selfContact||this.stunLeft>0)return false;
        const hit=this.tailContact(to);
        if(!hit)return false;
        const dx=to.x-from.x,dy=to.y-from.y,nx=from.x-hit.x,ny=from.y-hit.y,n=Math.hypot(nx,ny)||1;
        const dot=(dx*nx+dy*ny)/n;
        if(dot>=0||Math.hypot(dx,dy)<1e-8)return false;
        const normal={nx:nx/n,ny:ny/n};
        // Same incidence threshold as a wall: shallow contact is a slide, not Fear.
        const inward=-(Math.cos(this.leader.heading)*normal.nx+Math.sin(this.leader.heading)*normal.ny);
        if(inward<Math.sin(this.cfg.bounceMinAngleDeg*RADIANS_PER_DEGREE)-1e-8){
            // Remove the inward component of this step; preserve tangential progress.
            this.applyLeaderContact(normal);
            const x=from.x+dx-dot*normal.nx,y=from.y+dy-dot*normal.ny;
            if(!solidContact(this.world.solids,x,y,this.cfg.leaderRadius)&&x>=this.cfg.leaderRadius&&y>=this.cfg.leaderRadius&&x<=this.world.width-this.cfg.leaderRadius&&y<=this.world.height-this.cfg.leaderRadius){to.x=x;to.y=y;}
            else {to.x=from.x;to.y=from.y;}
            return false;
        }
        to.x=from.x;to.y=from.y;
        this.selfContact=true;this.selfClearTime=0;this.fearYield=false;
        this.applyLeaderContact(normal);
        this.stunLeft=1.5;this.leader.dashTimeLeft=0;this.reverseBite=null;
        this.drive.reset();
        this.bus.emit('selfStun',{x:from.x,y:from.y,duration:1.5});return true;
    }
    fearPathClear(angle,distance,ignoreTail=false) {
        const h=this.leader,r=this.cfg.leaderRadius,rr=r+this.cfg.unitRadius;
        const cats=this.chain.filter(u=>!this.catGhost(u));
        const n=Math.max(1,Math.ceil(distance/1));
        for(let i=1;i<=n;i++){
            const x=h.x+Math.cos(angle)*distance*i/n,y=h.y+Math.sin(angle)*distance*i/n;
            if(x<r||y<r||x>this.world.width-r||y>this.world.height-r||solidContact(this.world.solids,x,y,r))return false;
            if(ignoreTail)continue;
            if(cats.some(u=>Math.hypot(x-u.x,y-u.y)<rr-.001&&Math.hypot(x-u.x,y-u.y)<Math.hypot(h.x-u.x,h.y-u.y)-1e-6))return false;
            for(let j=1;j<this.chain.length;j++){
                const a=this.chain[j-1],b=this.chain[j];
                if(a.unsettled||b.unsettled||Math.hypot(a.x-b.x,a.y-b.y)>this.baseSpacing()*1.8)continue;
                const after=this.biteLinkDistance({x,y},a,b),before=this.biteLinkDistance(h,a,b);
                if(after<rr-.001&&after<before-1e-6)return false;
            }
        }
        return true;
    }
    moveFeared(dt) {
        const h=this.leader,c=this.cfg;
        const target=(this.abilitySpeed || c.leaderSpeed+this.pickupBonus())*this.modifiers.get(`speed`);
        h.speed=target;this.pickupImpulse=false;
        const distance=Math.max(0,h.speed)*dt;
        const substeps=Math.max(1,Math.ceil(distance/1)),step=distance/substeps;
        for(let k=0;k<substeps;k++){
            let angle=null;
            for(const reach of [Math.max(step,10),Math.max(step,3),step]){
                for(let deg=0;deg<=180&&angle===null;deg+=5){
                    for(const sign of (deg?[1,-1]:[1])){
                        const a=wrapAngle(h.heading+sign*deg*RADIANS_PER_DEGREE);
                        if(this.fearPathClear(a,reach,this.fearYield)){angle=a;break;}
                    }
                }
                if(angle!==null)break;
            }
            // Yield only friendly collisions when all normal exits are blocked.
            if(angle===null&&!this.fearYield){
                for(const reach of [Math.max(step,10),Math.max(step,3),step]){
                    for(let deg=0;deg<=180&&angle===null;deg+=5)for(const sign of (deg?[1,-1]:[1])){
                        const a=wrapAngle(h.heading+sign*deg*RADIANS_PER_DEGREE);
                        if(this.fearPathClear(a,reach,true)){angle=a;this.fearYield=true;break;}
                    }
                    if(angle!==null)break;
                }
            }
            if(angle===null){this.headBlockedThisTick=true;break;}
            const old={x:h.x,y:h.y};h.heading=angle;
            h.x+=Math.cos(angle)*step;h.y+=Math.sin(angle)*step;
            this.detectCollectEntry(old,h);this.recordRoute(h.x,h.y);this.trail.setPen(h.x,h.y,c.trailResampleStep);
        }
        this.recordHeadPath();
    }
    constructor(config, world, eventBus, random, spawn) {
        this.cfg = config;
        this.world = world;
        this.bus = eventBus;
        this.rng = random;
        this.leader = {
            hairColorId: randomHairColorId(), x: spawn.x, y: spawn.y, heading: spawn.heading, speed: config.leaderSpeed, hp: config.leaderMaxHp, maxHp: config.leaderMaxHp, dead: false, dashTimeLeft: 0, dashCooldownLeft: 0, shield: 0
        };
        this.prevHead = { x: spawn.x, y: spawn.y };
        this.pen.x = spawn.x;
        this.pen.y = spawn.y;
        this.trail.seedStraight(spawn.x, spawn.y, spawn.heading, 800, config.trailResampleStep);
        for (let j = 0; j < this.trail.xs.length; j++)
            this.recordRoute(this.trail.xs[j], this.trail.ys[j]);
    }
    // Remaining momentum is expressed in ordinary game speed units, before modifiers.
    pickupBonus() {
        return this.pickupBoostPeak * clamp(this.pickupBoostLeft / PICKUP_BOOST.fadeTime, 0, 1);
    }
    grantPickupBoost(count = 1) {
        const remaining = this.pickupBonus();
        const first = Math.max(PICKUP_BOOST.initial, remaining + PICKUP_BOOST.additional);
        this.pickupBoostPeak = Math.min(PICKUP_BOOST.max, first + PICKUP_BOOST.additional * Math.max(0, count - 1));
        this.pickupBoostLeft = PICKUP_BOOST.duration;
        this.pickupImpulse = true;
    }
    movementCap() {
        return this.drive.cap(this.cfg, this.abilitySpeed) + (this.abilitySpeed ? 0 : this.pickupBonus());
    }
    get invulnerable() {
        return this.leader.dashTimeLeft > 0;
    }
    aliveUnits() {
        let e = this.chain.slice();
        for (let t of this.groups)
            for (let n of t.units)
                e.push(n);
        return e;
    }
    addUnit(classId, maxHealth, hairColorId = null) {
        if (this.trackedUnitCount() >= this.maxUnits)
            return null;
        let initialHealth = maxHealth ?? HERO_CLASSES[classId]?.maxHp ?? 100, unit = {
            id: this.nextUnitId++, classId: classId, hairColorId: validHairColorId(hairColorId)?hairColorId:randomHairColorId(), x: this.leader.x, y: this.leader.y, heading: this.leader.heading, hp: initialHealth, maxHp: initialHealth, mode: `chain`, groupId: null, slot: 0, downs: 0, downTimeLeft: 0, atkCd: this.rng.range(0, .5), shield: 0, unsettled: false
        };
        this.chain.push(unit);
        this.placeChain();
        let chainIndex = this.chain.length - 1;
        const candidate = { x: this.pinX[chainIndex], y: this.pinY[chainIndex] };
        if (solidContact(this.world.solids, candidate.x, candidate.y, this.cfg.unitRadius) || this.route.at(-1).s > 801) {
            const tail = this.chain[chainIndex - 1] ?? this.leader;
            unit.x = tail.x;
            unit.y = tail.y;
            this.markRejoined([unit]);
        }
        else {
            unit.x = candidate.x;
            unit.y = candidate.y;
            unit.heading = this.pinH[chainIndex];
            unit.routeS = this.route[this.route.length - 1].s - (chainIndex + 1) * this.baseSpacing();
        }
        this.bus.emit(`unitAdded`, {unit});
        return unit;
    }
    removeLastUnit() {
        const unit = this.chain.pop();
        if (unit)
            this.cutContactLocks.delete(unit.id);
        return unit;
    }
    absorbFieldShield(u,damage) {
        const n=Math.min(u.fieldShield??0,damage); if(n>0){u.fieldShield-=n;this.bus.emit(`blocked`,{x:u.x,y:u.y,amount:n,kind:`absorb`});} return damage-n;
    }
    damageUnit(unit, damage, source = `direct`, attackerX=NaN, attackerY=NaN) {
        if (!this.godMode && !(unit.mode === `down` || unit.hp <= 0 || damage <= 0 || !Number.isFinite(damage) || (unit.hurtGrace ?? 0) > 0)) {
            if(this.passives){damage=this.passives.incoming(unit,damage,attackerX,attackerY,source);if(damage<=0)return true;}
            damage*=defenceFactor(unit);
            if(this.loot?.enabled)damage*=this.loot.incoming(unit);
            if(this.bastionIntercept)damage=this.bastionIntercept(unit,damage,attackerX,attackerY);
            if(this.perks){damage=this.perks.incoming(unit,damage,attackerX,attackerY,source);if(damage<=0)return true;}
            damage=this.absorbFieldShield(unit,damage); if(damage<=0)return true;
            if (unit.shield > 0) {
                let n = Math.min(unit.shield, damage);
                if (unit.shield -= n, damage -= n, this.bus.emit(`blocked`, {
                    x: unit.x, y: unit.y, amount: n, kind: `absorb`
                }), damage <= 0)
                    return true;
            }
            // Безсмертя після підбору: ХП не нижче 1.
            if ((unit.reviveGuard ?? 0) > 0) { damage = Math.min(damage, unit.hp - 1); if (damage <= 0) return true; }
            unit.hurtGrace = .65;
            unit.hitFlash = .12;
            damage = Math.min(damage, unit.hp);
            unit.hp = Math.max(0, unit.hp - damage);
            this.bus.emit(`damage`, {
                x: unit.x, y: unit.y, amount: damage, maxHp:unit.maxHp, kind: `unit`, unitId: unit.id, direction:Math.atan2(unit.y-attackerY,unit.x-attackerX), source
            });
            this.perks?.afterDamaged(unit,damage,attackerX,attackerY,source);this.passives?.afterDamaged(unit,damage);
            unit.hp <= 0 && this.knockDown(unit);
            return true;
        }
        return false;
    }
    damageLeader(damage, attackerX, attackerY, source = `leader`) {
        let leader = this.leader;
        if (leader.dead || this.godMode || this.invulnerable || damage <= 0 || !Number.isFinite(damage) || (leader.hurtGrace ?? 0) > 0)
            return false;
        if (this.frontGuardHalfArc > 0 && attackerX !== void 0 && attackerY !== void 0 && Math.abs(wrapAngle(Math.atan2(attackerY - leader.y, attackerX - leader.x) - leader.heading)) <= this.frontGuardHalfArc)
            return this.perks?.onFrontBlock(damage,attackerX,attackerY), this.bus.emit(`blocked`, {
                x: leader.x, y: leader.y, amount: damage, kind: `front`
            }), true;
        if(this.passives){damage=this.passives.incoming(leader,damage,attackerX,attackerY,source);if(damage<=0)return true;}
        damage*=defenceFactor(leader);
        if(this.loot?.enabled)damage*=this.loot.incoming(leader);
        if(this.bastionIntercept)damage=this.bastionIntercept(leader,damage,attackerX,attackerY);
        if(this.perks){damage=this.perks.incoming(leader,damage,attackerX,attackerY,`leader`);if(damage<=0)return true;}
        damage=this.absorbFieldShield(leader,damage); if(damage<=0)return true;
        if (leader.shield > 0) {
            let t = Math.min(leader.shield, damage);
            if (leader.shield -= t, damage -= t, this.bus.emit(`blocked`, {
                x: leader.x, y: leader.y, amount: t, kind: `absorb`
            }), damage <= 0)
                return true;
        }
        let bodyguard = this.chain[0];
        const guardShare = this.perks?.guardShare(bodyguard) ?? this.cfg.veloGuardShare;
        if (bodyguard && !bodyguard.unsettled && bodyguard.mode !== `down` && guardShare > 0) {
            let t = damage * guardShare;
            if (this.damageUnit(bodyguard, t, `guard-share`))
                damage -= t;
        }
        if (damage <= 0)
            return true;
        leader.hurtGrace = .65;
        leader.hitFlash = .12;
        damage = Math.min(damage, leader.hp);
        this.perks?.afterDamaged(leader,damage,attackerX,attackerY,`leader`);this.passives?.afterDamaged(leader,damage);
        return leader.hp = Math.max(0, leader.hp - damage), this.bus.emit(`damage`, {
            x: leader.x, y: leader.y, amount: damage, maxHp:leader.maxHp, kind: `leader`,
            direction:Math.atan2(leader.y-attackerY,leader.x-attackerX)
        }), leader.hp <= 0 && (leader.dead = true, this.bus.emit(`gameOver`, { x: leader.x, y: leader.y })), true;
    }
    healUnit(unit, amount, healer = null) {
        if (unit.mode === `down` || unit.hp <= 0 || !Number.isFinite(amount) || amount <= 0)
            return;
        amount *= healMultOf(healer) * (this.loot?.enabled ? this.loot.boons?.healMult(unit) ?? 1 : 1);
        let previousHealth = unit.hp;
        unit.hp = Math.min(unit.maxHp, unit.hp + amount);
        unit.hp > previousHealth && this.bus.emit(`heal`, { x: unit.x, y: unit.y, amount: unit.hp - previousHealth, unitId: unit.id, healerId: healer?.id, healerDetached: healer?.mode === `hold` });
    }
    healLeader(amount, healer = null) {
        let leader = this.leader, previousHealth = leader.hp;
        if (leader.dead || !Number.isFinite(amount) || amount <= 0)
            return;
        amount *= healMultOf(healer) * (this.loot?.enabled ? this.loot.boons?.healMult(leader) ?? 1 : 1);
        leader.hp = Math.min(leader.maxHp, leader.hp + amount);
        leader.hp > previousHealth && this.bus.emit(`heal`, { x: leader.x, y: leader.y, amount: leader.hp - previousHealth, unitId: `leader`, healerId: healer?.id, healerDetached: healer?.mode === `hold` });
    }
    knockDown(unit) {
        // Перо фенікса (легендарна пасивка предмета): кіт не падає.
        if (this.loot?.preventDown(unit)) return;
        // Божественний порятунок (жриця): кіт у Deployment замість падіння повертається до лідера.
        if (this.perks?.priest?.rescue(unit)) return;
        clearBasicCycle(unit);heroGaits.delete(unit);
        this.cutContactLocks.delete(unit.id);
        let chainIndex = this.chain.indexOf(unit);
        if (chainIndex >= 0)
            this.chain.splice(chainIndex, 1);
        else
            for (let t = 0; t < this.groups.length; t++) {
                let n = this.groups[t], r = n.units.indexOf(unit);
                if (r >= 0) {
                    n.units.splice(r, 1);
                    n.units.length === 0 && this.groups.splice(t, 1);
                    break;
                }
            }
        unit.groupId = null;
        unit.downs++;
        let downDuration = DOWN_TIMERS[unit.downs - 1];
        downDuration === void 0 ? this.bus.emit(`unitDied`, {
            unitId: unit.id, classId: unit.classId, name: unit.name, x: unit.x, y: unit.y
        }) : (unit.mode = `down`, unit.downTimeLeft = downDuration, this.fallen.push(unit), this.bus.emit(`unitDown`, {
            unitId: unit.id, classId: unit.classId, x: unit.x, y: unit.y, timer: downDuration
        }));
    }
    updateFallen(dt) {
        let leader = this.leader, pickupRadius = this.cfg.leaderRadius + this.cfg.unitRadius + this.cfg.rejoinPad;
        for (let r = this.fallen.length - 1; r >= 0; r--) {
            let i = this.fallen[r];
            i.downTimeLeft -= dt;
            i.downTimeLeft <= 0 ? (this.fallen.splice(r, 1), this.bus.emit(`unitDied`, {
                unitId: i.id, classId: i.classId, name: i.name, x: i.x, y: i.y
            })) : Math.hypot(i.x - leader.x, i.y - leader.y) < pickupRadius && this.segmentClear(leader.x, leader.y, i.x, i.y) && (this.fallen.splice(r, 1), i.mode = `chain`, i.hp = Math.max(1, Math.round(i.maxHp * this.cfg.reviveHpFraction)), i.reviveGuard = REVIVE_GUARD, this.chain.push(i), i.collectShieldCooldown = 0, this.markRejoined([i]), this.bus.emit(`unitRevived`, { unitId: i.id, classId: i.classId, hp: i.hp, x: i.x, y: i.y }));
        }
    }
    update(dt, input) {
        this.rewardClock += dt;
        for (const fx of this.transferEffects)
            fx.age += dt;
        this.transferEffects = this.transferEffects.filter(fx => fx.age < fx.duration);
        for (const u of [this.leader, ...this.aliveUnits()]) {
            // КД Deployment кота: був у Deployment (дорога, місце, падіння) → повернувся в ланцюг → як устав у стрій, 6 с без нової висадки.
            if (u !== this.leader) {
                if ((u.prevDeployMode === `hold` || u.prevDeployMode === `travel` || u.prevDeployMode === `down`) && u.mode === `chain`) u.deployLock = true;
                if (u.deployLock && u.mode === `chain` && !u.unsettled) { u.deployLock = false; u.deployCd = CAT_DEPLOY_COOLDOWN * this.deployCdMult(); }
                u.deployCd = Math.max(0, (u.deployCd ?? 0) - dt);
                u.prevDeployMode = u.mode;
            }
            u.fieldShieldTime=Math.max(0,(u.fieldShieldTime??0)-dt);if(u.fieldShieldTime<=0)u.fieldShield=0;if(u.priestWardTime)u.priestWardTime=u.fieldShield>0?Math.max(0,u.priestWardTime-dt):0;
            u.hurtGrace = Math.max(0, (u.hurtGrace ?? 0) - dt);
            if (u.reviveGuard) u.reviveGuard = Math.max(0, u.reviveGuard - dt);
            u.hitFlash = Math.max(0, (u.hitFlash ?? 0) - dt);
            if (u !== this.leader)
                u.collectShieldCooldown = Math.max(0, (u.collectShieldCooldown ?? 0) - dt);
        }
        this.bounceLeft = Math.max(0, this.bounceLeft - dt);
        this.pickupBoostLeft = Math.max(0, this.pickupBoostLeft - dt);
        if (this.pickupBoostLeft === 0) { this.pickupBoostPeak = 0; this.pickupImpulse = false; }
        this.biteCooldownLeft = Math.max(0, this.biteCooldownLeft - dt);
        this.leaderDeployCd = Math.max(0, (this.leaderDeployCd ?? 0) - dt);
        this.markSplitSnapshot();
        this.motionOrigins = new Map(this.aliveUnits().map(u => [u, { x: u.x, y: u.y }]));
        const feared=this.tactical&&this.stunLeft>0;
        if(feared)input={...input,dash:false,ability:false,brake:false};
        // Лідер у Deployment: натискання Space повертає керування; ривок — лише після того, як Space відпустили.
        const spacePressed=!!input.dash&&!this.dashHeld;this.dashHeld=!!input.dash;
        if(this.leaderDeploy&&spacePressed){this.cancelLeaderDeploy();this.dashSuppressed=true;}
        if(!input.dash)this.dashSuppressed=false;
        if(this.leaderDeploy||this.dashSuppressed)input={...input,dash:false};
        this.updatePaladinRing(dt, input);
        this.updateAbilities(dt, input);
        this.headBlockedThisTick = false;
        this.moveLeader(dt, input);
        this.headBlockedTime = this.headBlockedThisTick ? (this.headBlockedTime ?? 0) + dt : 0;
        this.prepareFollow(dt);
        this.updatePen(dt);
        this.updateHuddle(dt);
        this.followChain(dt);
        this.updateGroups(dt);
        this.updateFallen(dt);
        this.resolveCatSpacing(dt);
        this.checkRejoin(false);
        if(feared){this.stunLeft=Math.max(0,this.stunLeft-dt);if(this.stunLeft<1e-8)this.stunLeft=0;}
        if(this.tactical&&this.selfContact){
            const touching=!!this.tailContact(this.leader,2);
            if(!touching)this.fearYield=false;
            this.selfClearTime=this.stunLeft>0||touching?0:this.selfClearTime+dt;
            if(this.selfClearTime>=.25){this.selfContact=false;this.selfClearTime=0;this.fearYield=false;}
        }
    }
    markSplitSnapshot() {
        this.prevHead = { x: this.leader.x, y: this.leader.y };
        this.prevChain = this.chain.map(e => ({ x: e.x, y: e.y }));
    }
    updateAbilities(dt, input) {
        let leader = this.leader;
        leader.dashTimeLeft = Math.max(0, leader.dashTimeLeft - dt);
        leader.dashCooldownLeft = Math.max(0, leader.dashCooldownLeft - dt);
        input.dash && leader.dashCooldownLeft <= 0 && leader.dashTimeLeft <= 0 && (leader.dashTimeLeft = this.cfg.dashDuration, leader.dashCooldownLeft = this.cfg.dashCooldown, this.bus.emit(`dash`, { x: leader.x, y: leader.y, heading: leader.heading }));
    }
    minTurnRadius() {
        let config = this.cfg, nearbyCount = Math.min(this.chain.length, 3), spiralTurns = Math.max(0, Math.min(this.turnAccum - TAU, TAU * 7)) / TAU;
        return (config.minTurnRadiusBase + config.minTurnRadiusPerUnit * nearbyCount) * (1 + config.spiralGrowth * spiralTurns);
    }
    lazyRadius() {
        let e = this.cfg, t = e.lazyBaseRadius + e.lazyPerUnitRadius * this.chain.length;
        return Math.min(t, e.lazyMaxTurnFraction * this.minTurnRadius());
    }
    moveLeader(dt, input) {
        let leader = this.leader, config = this.cfg;
        if(this.tactical&&this.stunLeft>0){this.moveFeared(dt);return;}
        if(this.leaderDeploy){this.moveDeployedLeader(dt);return;}
        const ring=this.ringGroup();
        if(ring){this.holdLeaderInRing(ring,dt,input);return;}
        let isDashing = leader.dashTimeLeft > 0, driveStep = this.drive.begin(dt, input, {
            heading: leader.heading, speed: leader.speed, dashing: isDashing, bounceLeft: this.bounceLeft, abilitySpeed: this.abilitySpeed, pickupBonus: this.abilitySpeed ? 0 : this.pickupBonus(), pickupImpulse: this.pickupImpulse, minRadius: this.minTurnRadius(), speedMult: this.modifiers.get(`speed`), turnMult: this.modifiers.get(`turn`)
        }, config);
        this.pickupImpulse = false;
        leader.speed = driveStep.speed;
        this.reverseBite=null;
        leader.heading=wrapAngle(leader.heading+driveStep.delta);
        this.turnAccum=0;this.turnSign=0;
        let travelDistance = leader.speed * dt, substeps = Math.max(1, Math.ceil(travelDistance / Math.min(config.leaderRadius * .5, 2)));
        for (let e = 0; e < substeps; e++) {
            let old = { x: leader.x, y: leader.y };
            leader.x += Math.cos(leader.heading) * travelDistance / substeps;
            leader.y += Math.sin(leader.heading) * travelDistance / substeps;
            this.resolveLeaderCollisions();
            if(this.tryPaladinRing()){this.recordRoute(leader.x,leader.y);this.trail.setPen(leader.x,leader.y,config.trailResampleStep);break;}
            if(!this.tactical)this.checkSplit(old, leader, true, input.brake);
            if(!this.tactical)this.resolveCatHead(old);
            this.detectCollectEntry(old, leader);
            this.recordRoute(leader.x, leader.y);
            this.trail.setPen(leader.x, leader.y, config.trailResampleStep);
        }
        if(this.tactical&&this.stunLeft>0){this.recordHeadPath();return;}
        leader.speed = this.drive.end(dt, { dashing: isDashing, bounceLeft: this.bounceLeft, speed: leader.speed }, config);
        this.recordHeadPath();
    }
    accumulateSpiral(turnDelta, maxTurn, dt) {
        if (maxTurn > 1e-9 && Math.abs(turnDelta) >= .9 * maxTurn) {
            let t = Math.sign(turnDelta);
            t !== this.turnSign && (this.turnSign = t, this.turnAccum = 0);
            this.turnAccum += Math.abs(turnDelta);
        }
        else
            this.turnAccum *= Math.exp(-this.cfg.spiralDecay * dt);
    }
    recordHeadPath() {
        let e = this.leader, t = this.headPath[this.headPath.length - 1];
        (!t || Math.hypot(e.x - t.x, e.y - t.y) >= 2) && (this.headPath.push({ x: e.x, y: e.y }), this.headPath.length > 600 && this.headPath.shift());
    }
    resolveLeaderCollisions() {
        let e = this.leader;
        for (let t = 0; t < 4; t++) {
            let t = solidContact(this.world.solids, e.x, e.y, this.cfg.leaderRadius);
            if (!t)
                return;
            e.x += t.nx * (t.depth + .01);
            e.y += t.ny * (t.depth + .01);
            this.applyLeaderContact(t);
        }
    }
    applyLeaderContact(t) {
        const e=this.leader;
            const vx = Math.cos(e.heading), vy = Math.sin(e.heading);
            const inward = -(vx * t.nx + vy * t.ny);
            if (inward <= 1e-8)
                return;
            if (inward >= Math.sin(this.cfg.bounceMinAngleDeg * Math.PI / 180) - 1e-8) {
                const impactSpeed = e.speed, fresh = this.bounceLeft <= 0;
                e.heading = Math.atan2(vy + 2 * inward * t.ny, vx + 2 * inward * t.nx);
                // One boost per contact window: prevent infinite speed farming at corners.
                if (fresh)
                    e.speed = Math.min(impactSpeed * this.cfg.bounceSpeedMult, Math.max(impactSpeed, this.cfg.leaderSpeed * this.cfg.dashSpeedMult * this.cfg.bounceSpeedMult, this.abilitySpeed * this.cfg.dashSpeedMult * this.cfg.bounceSpeedMult));
                this.bounceLeft = .18;
                this.reverseBite = null;
                this.bus.emit(`bounce`, { x: e.x, y: e.y, nx: t.nx, ny: t.ny, angle: e.heading, impactSpeed, speed: e.speed, fresh, incidence: Math.asin(clamp(inward, 0, 1)) * 180 / Math.PI });
            }
            else {
                // Remove only the component into the wall, preserve the tangential motion.
                e.heading = Math.atan2(vy + inward * t.ny, vx + inward * t.nx);
            }
    }
    trackedUnitCount() {
        let e = this.chain.length + this.fallen.length;
        for (let t of this.groups)
            e += t.units.length;
        return e;
    }
    updatePen(dt) {
        let t = this.leader;
        this.pen.x = t.x;
        this.pen.y = t.y;
        this.recordRoute(t.x, t.y);
        this.trail.setPen(t.x, t.y, this.cfg.trailResampleStep);
        this.trail.trimTo(Math.max(800, (this.trackedUnitCount() + 8) * this.cfg.unitSpacing * 1.6));
    }
    segmentClear(fromX, fromY, toX, toY) {
        let i = this.cfg.unitRadius, a = Math.hypot(toX - fromX, toY - fromY), o = Math.max(1, Math.ceil(a / (i * .5)));
        const nearby = solidsAlongSegment(this.world.solids, fromX, fromY, toX, toY, i);
        if (!nearby.length) return true;
        for (let a = 0; a <= o; a++) {
            let s = a / o;
            if (solidContact(nearby, fromX + (toX - fromX) * s, fromY + (toY - fromY) * s, i))
                return false;
        }
        return true;
    }
    baseSpacing() {
        return Math.max(this.cfg.unitSpacing, this.cfg.unitRadius * 2 + .5, this.cfg.leaderRadius + this.cfg.unitRadius + .5);
    }
    prepareFollow(dt) {
        const c = this.cfg;
        const regular = Math.max(c.leaderSpeed + (this.abilitySpeed ? 0 : this.pickupBonus()), this.abilitySpeed) * this.modifiers.get(`speed`);
        this.regularFollowCap = regular;
        const actual = Math.hypot(this.leader.x - this.prevHead.x, this.leader.y - this.prevHead.y) / Math.max(dt, .001);
        // A bounded running reserve closes the gap even at full cruise. Not distance-scaled.
        this.catchCap = regular * 1.32;
        this.joinCap = regular * clamp(1.48 + ((c.catchUpSpeedMult ?? 2) - 2) * .12, 1.36, 1.72);
        this.followCap = Math.max(this.catchCap, Math.min(actual, regular * Math.max(1, c.dashSpeedMult)));
        this.motionLimit = this.followCap * dt;
        this.unitBudgets = new Map;
    }
    recordRoute(x, y) {
        const a = this.route, p = a[a.length - 1];
        if (!p) {
            a.push({ x, y, s: 0 });
            return;
        }
        const d = Math.hypot(x - p.x, y - p.y);
        if (d > 1e-6)
            a.push({ x, y, s: p.s + d });
    }
    routeIndex(v) {
        let a = this.route, l = 0, r = a.length - 1;
        while (l < r) {
            let m = (l + r) >> 1;
            if (a[m].s < v)
                l = m + 1;
            else
                r = m;
        }
        return l;
    }
    routePoint(v) {
        const a = this.route, i = this.routeIndex(v), b = a[i], p = a[Math.max(0, i - 1)];
        if (i === 0 || b.s === p.s)
            return b;
        const f = clamp((v - p.s) / (b.s - p.s), 0, 1);
        return { x: p.x + (b.x - p.x) * f, y: p.y + (b.y - p.y) * f, s: v };
    }
    trimRoute() {
        const a = this.route;
        if (a.length < 3)
            return;
        let lo = a[a.length - 1].s - 1000;
        for (const u of this.chain)
            if (Number.isFinite(u.routeS))
                lo = Math.min(lo, u.routeS - 60);
        for (const u of this.chain)
            if (u.recoverPath)
                lo = Math.min(lo, u.recoverS - 60);
        const j = this.routeIndex(lo) - 1;
        if (j > 0)
            a.splice(0, j);
    }
    placeChain() {
        let e = this.leader;
        this.trail.place(e.x, e.y, this.chain.length, this.baseSpacing(), this.pinX, this.pinY, this.pinH);
    }
    pushChainOutOfSolids() {
        for (let e of this.chain) {
            let t = solidContact(this.world.solids, e.x, e.y, this.cfg.unitRadius);
            t && (this.railWallPushes++, e.x += t.nx * t.depth, e.y += t.ny * t.depth);
        }
    }
    markRejoined(units) {
        for (let t of units) {
            this.cutContactLocks.delete(t.id);
            t.headPass = false;
            t.unsettled = true;
            // A new collection grants brief protection, but repeated cuts cannot refresh it indefinitely.
            if ((t.collectShieldCooldown ?? 0) <= 0) {
                t.hurtGrace = Math.max(t.hurtGrace ?? 0, 1.1);
                t.collectShieldCooldown = 6;
            }
            t.fvx = 0;
            t.fvy = 0;
            t.followSpeed = 0;
            t.routeS = undefined;
            t.recoverPath = null;
            t.recovering = false;
            t.recoverWait = 0;
            t.stuckTime = 0;
            t.joinS = undefined;
            t.sideStartS = undefined;
            t.targetX = undefined;
            t.targetY = undefined;
            t.tvx = 0;
            t.tvy = 0;
        }
    }
    corridorPoint(u, v, scale = 1) {
        const p = this.routePoint(v), cfg = this.cfg, natural = cfg.naturalMode >= .5, hs = u.huddleSide ?? 0;
        if (!natural && Math.abs(hs) < .01)
            return p;
        let hx = 0, hy = 0;
        if (Math.abs(hs) >= .01) {
            // Бойовий гурт: зсув убік від маршруту, дотичну беремо ширше, щоб на поворотах слот не смикався.
            const ha = this.routePoint(v - 16), hb = this.routePoint(v + 16), hdx = hb.x - ha.x, hdy = hb.y - ha.y, hd = Math.hypot(hdx, hdy);
            if (hd >= .01) {
                hx = -hdy / hd * hs * scale;
                hy = hdx / hd * hs * scale;
            }
        }
        if (!natural)
            return { x: p.x + hx, y: p.y + hy, s: v };
        const a = this.routePoint(v - 10), b = this.routePoint(v + 10), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d < .01)
            return { x: p.x + hx, y: p.y + hy, s: v };
        // Distance-driven drift: each cat has an independent wavelength and phase.
        // No side assignment, no drift in place, no screen-space wobble.
        const id = u.id ?? 1, amp = Math.min(cfg.naturalSway ?? 2.2, this.baseSpacing() * .18, 3.8);
        // Slow spatial drift; approximately 8–13 seconds between side changes at cruise.
        const wave = 1050 + (id * 137 % 550), phase = id * 1.754877666;
        if (!Number.isFinite(u.sideStartS))
            u.sideStartS = Number.isFinite(u.routeS) ? u.routeS : v;
        const f = clamp((v - u.sideStartS) / 110, 0, 1), ramp = f * f * (3 - 2 * f);
        const side = amp * ramp * (.85 * Math.sin(v * 2 * Math.PI / wave + phase) + .15 * Math.sin(v * 2 * Math.PI / (wave * 1.73) + phase * .81));
        const d1 = Math.hypot(p.x - a.x, p.y - a.y), d2 = Math.hypot(b.x - p.x, b.y - p.y);
        const bend = d1 * d2 > 1e-6 ? clamp(((p.x - a.x) * (b.x - p.x) + (p.y - a.y) * (b.y - p.y)) / (d1 * d2), 0, 1) : 1;
        const off = side * scale * (.35 + .65 * bend);
        return { x: p.x - dy / d * off + hx, y: p.y + dx / d * off + hy, s: v };
    }
    /**
     * Бойовий гурт: плавний перехід змійка (0) → невеликий натовп за лідером (1).
     * Вмикається, коли найближчий ворог ближче за cfg.huddleRadius (Simulation ставить threatDistance),
     * з гістерезисом і затримкою, щоб не мерехтіти на межі. Лише для котів, що йдуть за лідером.
     */
    updateHuddle(dt) {
        const c = this.cfg;
        let want = false;
        if ((c.huddleMode ?? 0) >= .5 && this.chain.length > 0) {
            const d = this.threatDistance ?? Infinity, on = c.huddleRadius ?? 150;
            if (d <= on)
                this.huddleHold = HUDDLE_LINGER;
            else if (d > on * HUDDLE_EXIT_FACTOR)
                this.huddleHold = Math.max(0, (this.huddleHold ?? 0) - dt);
            want = (this.huddleHold ?? 0) > 0;
        }
        else {
            this.huddleHold = 0;
        }
        const raw = this.huddleRaw ?? 0;
        if (raw <= 0 && want)
            this.pickHuddleSides();
        this.huddleRaw = want ? Math.min(1, raw + dt / HUDDLE_GATHER_TIME) : Math.max(0, raw - dt / HUDDLE_RELEASE_TIME);
        const f = this.huddleRaw;
        this.huddle = f * f * (3 - 2 * f);
    }
    /** На початку збору кожна пара котів лишається на тому боці маршруту, де вже йде перший із пари: без перехрещень. */
    pickHuddleSides() {
        this.huddleFlip = [1, 1, 1];
        for (let pair = 0; pair < 3; pair++) {
            const u = this.chain[pair * 2];
            if (!u || !Number.isFinite(u.routeS))
                continue;
            const a = this.routePoint(u.routeS - 12), b = this.routePoint(u.routeS + 12), p = this.routePoint(u.routeS);
            const cross = (b.x - a.x) * (u.y - p.y) - (b.y - a.y) * (u.x - p.x);
            const slotSide = pair === 1 ? -.32 : -.55;
            if (Math.abs(cross) > .5 && Math.sign(cross) !== Math.sign(slotSide))
                this.huddleFlip[pair] = -1;
            else if (Math.abs(cross) <= .5 && (u.id ?? 0) % 2 === 1)
                this.huddleFlip[pair] = -1;
        }
    }
    /** Слот кота i у гурті: {along, side} у частках відстані між котами, з повільним «диханням», щоб натовп жив. */
    huddleSlot(i, u) {
        const n = this.chain.length, slots = HUDDLE_SLOTS[Math.min(n, HUDDLE_SLOTS.length - 1)];
        const slot = slots[i] ?? [1.78 + (i - 3) * .8, 0], flip = this.huddleFlip?.[Math.floor(i / 2)] ?? 1;
        const t = this.rewardClock ?? 0, id = u.id ?? i;
        return {
            along: slot[0] + .05 * Math.sin(t * .8 + id * 1.3),
            side: (slot[1] * flip + .07 * Math.sin(t * .55 + id * 2.1)) * (this.cfg.huddleSpread ?? 1)
        };
    }
    followChain(dt) {
        const cfg = this.cfg, base = this.baseSpacing(), a = this.route;
        if (!a.length)
            return;
        const headS = a[a.length - 1].s;
        let prevS = headS;
        const headV = Math.min(this.followCap, Math.hypot(this.leader.x - this.prevHead.x, this.leader.y - this.prevHead.y) / Math.max(dt, .001));
        const huddleOn = (cfg.huddleMode ?? 0) >= .5 || (this.huddleRaw ?? 0) > 0, hud = this.huddle ?? 0;
        let slotAlongPrev = 0;
        for (let i = 0; i < this.chain.length; i++) {
            const u = this.chain[i], ox = u.x, oy = u.y;
            // Бойовий гурт: відставання і крок до попереднього кота плавно стискаються до слотів натовпу.
            let behind = (i + 1) * base, gap = base;
            u.huddleSide = 0;
            if (hud > 0) {
                const slot = this.huddleSlot(i, u);
                behind = behind + (slot.along * base - behind) * hud;
                gap = base + (Math.max(0, slot.along - slotAlongPrev) * base - base) * hud;
                u.huddleSide = slot.side * base * hud;
                slotAlongPrev = slot.along;
            }
            const nominal = Math.max(a[0].s, headS - behind), goal = u.unsettled ? nominal : Math.max(a[0].s, Math.min(nominal, prevS - gap));
            const known = Number.isFinite(u.routeS), lag = known ? Math.max(0, goal - u.routeS) : base;
            // Ordinary running speed, no distance multiplier. Smooth catch-up response.
            const catching = u.unsettled || lag > base * .4;
            // У гурті кіт на зовнішньому боці повороту йде довшою дугою: дозволяємо йому трохи підбігти.
            const boost = 1 + HUDDLE_CATCH_BOOST * hud, catchCap = this.catchCap * boost;
            const reserve = catchCap - this.regularFollowCap;
            const cap = (u.unsettled ? Math.max(this.joinCap, this.followCap) : this.followCap) * boost;
            const cruise = Math.min(cap, Math.max(headV, catching ? catchCap : Math.min(catchCap, headV + Math.min(reserve, lag * 2)), u.unsettled ? this.joinCap : 0));
            u.followSpeed = cruise;
            const speed = Math.min(cap, Math.max(u.followSpeed, headV, (!known || lag > .3) ? Math.min(this.regularFollowCap * .35, cruise) : 0));
            let left = speed * dt;
            this.unitBudgets.set(u, left);
            const advance = (p) => {
                const dx = p.x - u.x, dy = p.y - u.y, d = Math.hypot(dx, dy);
                if (d < .00001)
                    return true;
                const m = Math.min(left, d), q = { x: u.x + dx * m / d, y: u.y + dy * m / d };
                if (m <= 0 || !this.followClear(u, u.x, u.y, q.x, q.y))
                    return false;
                u.x = q.x;
                u.y = q.y;
                left -= m;
                return d - m < .00001;
            };
            const choose = (v) => {
                // Prefer the natural lane, reduce only near solid walls. Soft crowd penalty
                // is a preference, never a hard block that can freeze the entire column.
                let best = null, score = Infinity;
                for (const scale of [1, .75, .5, .25, 0]) {
                    const p = this.corridorPoint(u, v, scale);
                    if (!this.followClear(u, u.x, u.y, p.x, p.y))
                        continue;
                    let cost = Math.abs(1 - scale) * 2; // Do not jump between lanes due to neighboring cats.
                    if (hud > 0)
                        for (let j = 0; j < i; j++) {
                            const w = this.chain[j];
                            if (Math.hypot(p.x - w.x, p.y - w.y) < cfg.unitRadius * 2 + 1)
                                cost += 3;
                        }
                    if (cost < score) {
                        score = cost;
                        best = p;
                    }
                }
                return best;
            };
            u.recoverWait = Math.max(0, (u.recoverWait || 0) - dt);
            if (u.unsettled && u.recoverPath && !Number.isFinite(u.routeS) && u.recoverWait <= 0 && goal - u.recoverS > base * .65 && Math.hypot(u.x - u.recoverPath[0].x, u.y - u.recoverPath[0].y) < base * .55) {
                const p = choose(goal);
                if (p) {
                    u.recoverPath = [p];
                    u.recoverS = goal;
                    u.recoverWait = .25;
                }
            }
            if (u.recoverPath) {
                while (left > 1e-6 && u.recoverPath.length) {
                    if (!advance(u.recoverPath[0]))
                        break;
                    u.recoverPath.shift();
                }
                if (!u.recoverPath.length) {
                    u.routeS = u.recoverS;
                    u.recoverPath = null;
                    u.recovering = false;
                    u.stuckTime = 0;
                }
                else if (Math.hypot(u.x - ox, u.y - oy) < .0001) {
                    u.recoverPath = null;
                    u.recovering = false;
                    u.recoverWait = .25;
                }
            }
            if (!u.recoverPath && Number.isFinite(u.routeS)) {
                u.recovering = false;
                let guard = 0;
                while (left > 1e-6 && u.routeS < goal - 1e-6 && guard++ < 200) {
                    const j = this.routeIndex(u.routeS + 1e-5), next = Math.min(goal, u.routeS + Math.min(1, left), a[j].s);
                    if (next <= u.routeS + 1e-7)
                        break;
                    const p = choose(next);
                    if (!p || !advance(p))
                        break;
                    u.routeS = next;
                }
            }
            if (huddleOn && !u.recoverPath && Number.isFinite(u.routeS) && left > 1e-6) {
                // Перешикування на місці: кіт доходить до свого бокового слоту, навіть коли лідер стоїть.
                const p = choose(u.routeS);
                if (p && Math.hypot(p.x - u.x, p.y - u.y) > .3) {
                    left = Math.min(left, this.regularFollowCap * HUDDLE_SETTLE_SPEED * dt);
                    advance(p);
                }
            }
            const needs = !Number.isFinite(u.routeS) || u.routeS < goal - .5;
            const moved = Math.hypot(u.x - ox, u.y - oy);
            u.stuckTime = needs && moved < .001 ? (u.stuckTime || 0) + dt : 0;
            // Rejoin by walking to a nearby ordered stretch behind the current tail.
            // For settled cats, only recover around an actual static obstruction, locally.
            if (!u.recoverPath && needs && u.recoverWait <= 0 && (!Number.isFinite(u.routeS) || u.stuckTime > .8)) {
                const attached = Number.isFinite(u.routeS), targets = [];
                if (attached) {
                    for (let v = u.routeS + Math.min(1, goal - u.routeS); v <= Math.min(goal, u.routeS + base * 1.3) + .001; v += 2)
                        targets.push(v);
                }
                else {
                    // Join the column near the tail's actual position, never at the leader.
                    // Sample the current and recent trail; prefer newer points unless an older one is clearly closer.
                    for (let v = goal; v >= Math.max(a[0].s, goal - base * 8); v -= Math.max(3, base * .35))
                        targets.push(v);
                    // Targets stay near the moving slot; older trail is a fallback only.
                    targets.sort((v, w) => w - v);
                }
                let best = null;
                for (const v of targets) {
                    const p = choose(v);
                    if (p) {
                        best = { v, path: [p] };
                        break;
                    }
                }
                if (!best)
                    for (const v of targets.slice(0, 5)) {
                        const p = this.routePoint(v), path = this.followPath(u, p);
                        if (path) {
                            best = { v, path };
                            break;
                        }
                    }
                if (best) {
                    u.recoverS = best.v;
                    u.recoverPath = best.path;
                    u.recovering = true;
                }
                else {
                    u.recovering = false;
                }
                u.recoverWait = .35;
            }
            if (u.unsettled && !u.recoverPath && Number.isFinite(u.routeS) && Math.abs(u.routeS - goal) <= 2.5 && (i === 0 || !this.chain[i - 1].unsettled)) {
                const clear = [this.leader, ...this.chain].every(v => v === u || Math.hypot(v.x - u.x, v.y - u.y) >= cfg.unitRadius + (v === this.leader ? cfg.leaderRadius : cfg.unitRadius) - .25);
                if (clear)
                    u.unsettled = false;
            }
            prevS = Number.isFinite(u.routeS) ? u.routeS : goal;
            const mx = u.x - ox, my = u.y - oy;
            if (Math.hypot(mx, my) > .025)
                u.heading = wrapAngle(u.heading + clamp(wrapAngle(Math.atan2(my, mx) - u.heading), -dt * 12, dt * 12));
        }
        this.trimRoute();
    }
    catGhost(u) {
        return u === this.leader ? false : u.mode === `hold` || !!u.unsettled || this.groups.some(g => g.units.includes(u));
    }
    followClear(u, x, y, n, r) {
        const cfg = this.cfg, rad = cfg.unitRadius, d = Math.hypot(n - x, r - y), steps = Math.max(1, Math.ceil(d / Math.max(.5, rad * .35)));
        const startWall = solidContact(this.world.solids, x, y, rad)?.depth ?? 0;
        for (let i = 1; i <= steps; i++) {
            const t = i / steps, px = x + (n - x) * t, py = y + (r - y) * t, w = solidContact(this.world.solids, px, py, rad);
            if(this.tactical&&(px<rad||py<rad||px>this.world.width-rad||py>this.world.height-rad))return false;
            if (w && (!startWall || w.depth >= startWall - 1e-6))
                return false;
        }
        return true;
    }
    followPath(u, target, avoid = []) {
        // Bounded local A*; all legs are collision-checked again when actually walking.
        const rad = this.cfg.unitRadius, sx = u.x, sy = u.y, dist = Math.hypot(sx - target.x, sy - target.y), step = Math.max(3, rad * .8, dist / 100), margin = Math.max(baseMargin(this.baseSpacing()), Math.min(160, dist * .35));
        const x0 = Math.min(sx, target.x) - margin, y0 = Math.min(sy, target.y) - margin;
        const nx = Math.ceil((Math.abs(sx - target.x) + 2 * margin) / step) + 1, ny = Math.ceil((Math.abs(sy - target.y) + 2 * margin) / step) + 1;
        if (nx * ny > 45000)
            return null;
        const ix = Math.round((sx - x0) / step), iy = Math.round((sy - y0) / step), start = iy * nx + ix;
        const point = k => k === start ? { x: sx, y: sy } : { x: x0 + (k % nx) * step, y: y0 + Math.floor(k / nx) * step };
        const near = p => Math.hypot(p.x - target.x, p.y - target.y), open = [{ k: start, g: 0, f: near(u) }], cost = new Map([[start, 0]]), parent = new Map, closed = new Set;
        const clear=(p,q)=>this.followClear(u,p.x,p.y,q.x,q.y)&&avoid.every(a=>{
            const min=rad*2+.3, start=Math.hypot(p.x-a.x,p.y-a.y), end=Math.hypot(q.x-a.x,q.y-a.y);
            return this.biteLinkDistance(a,p,q)>=min||(start<min&&end>start&&this.biteLinkDistance(a,p,q)>=start-1e-6);
        });
        let end = -1, iter = 0;
        while (open.length && iter++ < 6500) {
            let m = 0;
            for (let j = 1; j < open.length; j++)
                if (open[j].f < open[m].f)
                    m = j;
            const cur = open.splice(m, 1)[0], k = cur.k;
            if (closed.has(k))
                continue;
            closed.add(k);
            const p = point(k);
            if (near(p) < step * 2.5 && clear(p,target)) {
                end = k;
                break;
            }
            const cx = k % nx, cy = Math.floor(k / nx);
            for (const [dx, dy] of [
                [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]
            ]) {
                const xx = cx + dx, yy = cy + dy;
                if (xx < 0 || yy < 0 || xx >= nx || yy >= ny)
                    continue;
                const j = yy * nx + xx;
                if (closed.has(j))
                    continue;
                const q = point(j), g = cur.g + Math.hypot(q.x - p.x, q.y - p.y);
                if (g >= (cost.get(j) ?? Infinity) || !clear(p,q))
                    continue;
                cost.set(j, g);
                parent.set(j, k);
                open.push({ k: j, g, f: g + near(q) * 1.1 });
            }
        }
        if (end < 0)
            return null;
        const path = [target];
        for (let k = end; k !== start; k = parent.get(k))
            path.unshift(point(k));
        return path;
        function baseMargin(base) {
            return Math.max(35, base * 3);
        }
    }
    walkToward(u, x, y, budget, radius = this.cfg.unitRadius) {
        let dx = x - u.x, dy = y - u.y, d = Math.hypot(dx, dy);
        if (d < 1e-8 || budget <= 0)
            return;
        let step = Math.min(d, budget), n = Math.max(1, Math.ceil(step / Math.max(1, radius * .35)));
        for (let i = 0; i < n; i++) {
            let sx = dx / d * step / n, sy = dy / d * step / n;
            if (!solidContact(this.world.solids, u.x + sx, u.y + sy, radius)) {
                u.x += sx;
                u.y += sy;
            }
            else if (!solidContact(this.world.solids, u.x + sx, u.y, radius)) {
                u.x += sx;
            }
            else if (!solidContact(this.world.solids, u.x, u.y + sy, radius)) {
                u.y += sy;
            }
            else
                break;
        }
    }
    moveToward(e, t, n, r) {
        let i = t - e.x, a = n - e.y, o = Math.hypot(i, a);
        o <= r ? (e.x = t, e.y = n) : (e.x += i / o * r, e.y += a / o * r);
    }
    biteLinkDistance(p, a, b) {
        let x = b.x - a.x, y = b.y - a.y, d = x * x + y * y, t = d > 1e-8 ? Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / d)) : 0;
        return Math.hypot(p.x - a.x - t * x, p.y - a.y - t * y);
    }
    // Пасивка паладина «кільце» (константи — gameplay/paladin-ring.js).
    ringGroup() { return this.groups.find(g => g.ring); }
    // Бонуси з карток (perks.js) можуть подовжити кільце; без них — значення за замовчуванням.
    paladinRingDuration() { return PALADIN_RING.duration + (this.ringBonus?.duration?.() ?? 0); }
    tryPaladinRing() {
        const P = PALADIN_RING, h = this.leader, n = this.chain.length;
        if (!isKnightLeader(h) || h.dead || (this.ringCooldownLeft ?? 0) > 0 || this.ringGroup() || n < P.minUnits || (this.tactical && this.stunLeft > 0)) return false;
        const tip = this.chain[n - 1];
        if (tip.unsettled || Math.hypot(tip.x - h.x, tip.y - h.y) >= this.cfg.leaderRadius + this.cfg.unitRadius + P.touchPad) return false;
        const units = this.chain.splice(0);
        let cx = h.x, cy = h.y;
        for (const u of units) { cx += u.x; cy += u.y; }
        const c = this.safeHoldSlot(cx / (units.length + 1), cy / (units.length + 1), h, this.cfg.leaderRadius);
        // Лицар — вершина фігури (вершин = коти + лицар), центр вільний: він захищає, а не його.
        const members = [...units, h], slots = paladinRingSlots(members.length, this.cfg.unitSpacing * P.spacingMult), order = paladinRingOrder(members, slots, c.x, c.y);
        const duration = this.paladinRingDuration();
        const g = { id: this.nextGroupId++, units, cx: c.x, cy: c.y, slots, timeLeft: duration, duration, age: 0, leftContact: false, pendingJoin: false, ring: true, leaderSlot: order[units.length] };
        units.forEach((u, i) => {
            this.cutContactLocks.delete(u.id);
            u.unsettled = false; u.recoverPath = null; u.recovering = false; u.stuckTime = 0;
            // Окремий режим: коти стоять, але не вважаються відчепленими (без «detached»-здібностей).
            u.mode = 'ring'; u.groupId = g.id; u.slot = order[i]; u.inRing = true;   // Формація паладина вважається Deploy
        });
        this.groups.push(g); h.inRing = true;
        for (const u of [h, ...units]) {
            u.fieldShield = Math.max(u.fieldShield ?? 0, u.maxHp * P.shieldFraction);
            u.fieldShieldTime = Math.max(u.fieldShieldTime ?? 0, duration);
        }
        this.modifiers.set(PALADIN_RING_ID, 'damage', P.damageMult);
        this.ringCooldownLeft = P.cooldown;
        this.reverseBite = null; this.turnAccum = 0; this.biteNeedsExit = true;
        h.dashTimeLeft = 0;
        this.bus.emit('ringClosed', { x: c.x, y: c.y, count: units.length, groupId: g.id });
        return true;
    }
    updatePaladinRing(dt, input) {
        this.ringCooldownLeft = Math.max(0, (this.ringCooldownLeft ?? 0) - dt);
        const g = this.ringGroup(), h = this.leader;
        if (!g) { this.modifiers.clear(PALADIN_RING_ID); return; }
        g.age += dt; g.timeLeft -= dt;
        if (g.timeLeft <= 0 || h.dead || !isKnightLeader(h) || (input.dash && g.age >= PALADIN_RING.dashGrace)) this.endPaladinRing(g);
    }
    // Кільце розпадається: коти повертаються в хвіст звичайним підбором (щит лишається до кінця свого часу).
    endPaladinRing(g) {
        this.modifiers.clear(PALADIN_RING_ID);
        for (const u of [this.leader, ...g.units]) u.inRing = false;
        // Таймер кільця вже на нулі: даємо звичайний час утримання, інакше група «згасне» разом з котами.
        g.ring = false; g.pendingJoin = true; g.leftContact = true; g.timeLeft = this.cfg.holdDuration; g.age = 0;
        g.joinRequestedAt = this.joinSerial = (this.joinSerial ?? 0) + 1;
        this.bus.emit('ringOpened', { x: g.cx, y: g.cy, count: g.units.length, groupId: g.id });
    }
    // У кільці лідер стоїть у центрі й лише повертається.
    holdLeaderInRing(g, dt, input) {
        const h = this.leader, cfg = this.cfg, ox = h.x, oy = h.y;
        const s = g.slots[g.leaderSlot] ?? {x:0,y:0}, t = this.safeHoldSlot(g.cx + s.x, g.cy + s.y, h, cfg.leaderRadius);
        this.walkToward(h, t.x, t.y, cfg.holdMoveSpeed * dt, cfg.leaderRadius);
        if (input.targetAngle !== null && input.targetAngle !== undefined) {
            const d = wrapAngle(input.targetAngle - h.heading), max = cfg.turnRateDeg * RADIANS_PER_DEGREE * dt;
            h.heading = wrapAngle(h.heading + clamp(d, -max, max));
        }
        h.speed = 0;
        if (Math.hypot(h.x - ox, h.y - oy) > 1e-3) { this.recordRoute(h.x, h.y); this.trail.setPen(h.x, h.y, cfg.trailResampleStep); }
        this.recordHeadPath();
    }
    checkSplit(from = this.prevHead, to = this.leader, movingOnly = false, compact = false) {
        if(this.tactical)return false;
        if (movingOnly && Math.hypot(to.x - from.x, to.y - from.y) < 1e-5)
            return false;
        if (this.chain.length < 2)
            return false;
        const cfg = this.cfg, first = Math.max(1, Math.round(cfg.splitFirstDetachableIndex) - 1), bodyR = cfg.leaderRadius + cfg.unitRadius, linkR = Math.max(bodyR + .15, cfg.leaderRadius + cfg.splitLinkHitRadius);
        const touching = p => this.chain.slice(first).some((b, j) => {
            const a = this.chain[first + j - 1];
            return !b.unsettled && (Math.hypot(p.x - b.x, p.y - b.y) <= bodyR + 1.5 || this.biteLinkDistance(p, a, b) <= linkR + 1.5);
        });
        // Cooldown is independent of movement. A contact held during recovery cannot trigger a cut.
        if (this.biteCooldownLeft > 0 || this.biteNeedsExit) {
            this.biteNeedsExit = touching(to);
            return false;
        }
        for (let i = first; i < this.chain.length; i++) {
            const a = this.chain[i - 1], b = this.chain[i];
            if (Math.hypot(from.x - b.x, from.y - b.y) > bodyR + 1.5 && this.biteLinkDistance(from, a, b) > linkR + 1.5)
                this.cutContactLocks.delete(b.id);
        }
        const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 1));
        for (let j = 0; j <= steps; j++) {
            const u = j / steps, p = { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u };
            let best = -1, bd = Infinity;
            for (let i = first; i < this.chain.length; i++) {
                const a = this.chain[i - 1], b = this.chain[i];
                if (b.unsettled || a.unsettled || this.cutContactLocks.has(b.id))
                    continue;
                const dx = b.x - a.x, dy = b.y - a.y, len = dx * dx + dy * dy, f = len > 1e-8 ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / len, 0, 1) : 1;
                const d = Math.hypot(p.x - b.x, p.y - b.y), l = Math.hypot(p.x - a.x - f * dx, p.y - a.y - f * dy); /* The whole link, including the final link and end cap, is cuttable. The guard's own end stays protected. */
                const safe = i !== first || Math.hypot(p.x - a.x, p.y - a.y) > bodyR || f > .55;
                const hit = safe && f > .001 && l <= linkR && Math.sqrt(len) <= this.baseSpacing() * 1.8 && this.segmentClear(a.x, a.y, b.x, b.y) && this.segmentClear(p.x, p.y, a.x + f * dx, a.y + f * dy);
                if ((d <= bodyR && this.segmentClear(p.x, p.y, b.x, b.y)) || hit) {
                    const score = Math.min(d, hit ? l : Infinity);
                    if (movingOnly && !this.reverseBite) {
                        const before = Math.min(Math.hypot(from.x - b.x, from.y - b.y), hit ? this.biteLinkDistance(from, a, b) : Infinity);
                        if (score >= before - 1e-5)
                            continue;
                    }
                    if (score < bd - 1e-5 || (Math.abs(score - bd) < 1e-5 && i > best && f > .001)) {
                        bd = score;
                        best = i;
                    }
                }
            }
            if (best >= first) {
                if (!this.splitAt(best, compact))
                    return false;
                for (let k = first; k < best; k++) {
                    const a = this.chain[k - 1], b = this.chain[k];
                    if (Math.hypot(p.x - b.x, p.y - b.y) <= bodyR + 1.5 || this.biteLinkDistance(p, a, b) <= linkR + 1.5)
                        this.cutContactLocks.add(b.id);
                }
                this.biteCooldownLeft = cfg.biteCooldown;
                this.biteNeedsExit = true;
                this.reverseBite = null;
                this.turnAccum = 0;
                return true;
            }
        }
        return false;
    }
    resolveCatHead(old) {
        const h = this.leader, c = this.cfg, r = c.leaderRadius + c.unitRadius;
        const dx = h.x - old.x, dy = h.y - old.y, step = Math.hypot(dx, dy);
        if (step < 1e-8)
            return;
        const cats = this.chain.filter(u => !this.catGhost(u) && !(this.reverseBite && u === this.chain[0]));
        for (const u of cats)
            if (u.headPass && Math.hypot(old.x - u.x, old.y - u.y) > r + 2)
                u.headPass = false;
        const overlaps = (x, y, u) => Math.hypot(x - u.x, y - u.y);
        const valid = (x, y, ignorePass = false) => {
            const d = Math.hypot(x - old.x, y - old.y), n = Math.max(1, Math.ceil(d / .45));
            for (let i = 1; i <= n; i++) {
                let px = old.x + (x - old.x) * i / n, py = old.y + (y - old.y) * i / n;
                if (solidContact(this.world.solids, px, py, c.leaderRadius))
                    return false;
                for (const u of cats) {
                    if (ignorePass && u.headPass)
                        continue;
                    const before = overlaps(old.x, old.y, u), after = overlaps(px, py, u);
                    if (after < r - .001 && after < before - 1e-5)
                        return false;
                }
            }
            return true;
        };
        if (valid(h.x, h.y, true)) {
            if (!cats.some(u => overlaps(h.x, h.y, u) < r + 2))
                this.headSlideSign = 0;
            return;
        }
        this.headBlockedThisTick = true;
        const a = Math.atan2(dy, dx);
        let best = null, bestScore = -Infinity;
        // Test tangential movement within the original distance budget; prefer a stable side.
        for (const scale of [1, .75, .5, .25])
            for (let deg = 0; deg <= 165; deg += 5)
                for (const sign of (deg ? [1, -1] : [1])) {
                    const theta = a + sign * deg * Math.PI / 180, x = old.x + Math.cos(theta) * step * scale, y = old.y + Math.sin(theta) * step * scale;
                    if (!valid(x, y, true))
                        continue;
                    const score = scale * (.65 + .35 * Math.cos(deg * Math.PI / 180)) + (sign === this.headSlideSign ? .06 : 0);
                    if (score > bestScore) {
                        best = { x, y, sign };
                        bestScore = score;
                    }
                }
        // A tightly folded trail can surround the leader even on an open arena.
        // Keep normal sliding; only yield the contacts blocking a sustained escape.
        const blockedTime = this.headBlockedTime ?? 0;
        const nearWall = !!solidContact(this.world.solids, old.x, old.y, c.leaderRadius + r + 2);
        const closeCats = cats.filter(u => !u.headPass && overlaps(old.x, old.y, u) < r + 2);
        const forward = best ? ((best.x - old.x) * dx + (best.y - old.y) * dy) / (step * step) : 0;
        const pinched = !best || (closeCats.length >= 2 && forward < .2 && blockedTime > .25);
        if (pinched && blockedTime > .12 && (nearWall || closeCats.length >= 2 || !best)) {
            const yielding = cats.filter(u => !u.headPass && overlaps(h.x, h.y, u) < r && overlaps(h.x, h.y, u) < overlaps(old.x, old.y, u));
            for (const u of yielding) u.headPass = true;
            if (yielding.length && valid(h.x, h.y, true))
                return;
            // A wall or a different hard constraint still blocks this step.
            for (const u of yielding) u.headPass = false;
        }
        if (best) {
            h.x = best.x;
            h.y = best.y;
            this.headSlideSign = best.sign;
            return;
        }
        h.x = old.x;
        h.y = old.y;
    }
    resolveCatSpacing(dt) {
        const cfg = this.cfg, h = this.leader, r = cfg.unitRadius, all = [h, ...this.chain].filter(u => !this.catGhost(u));
        const tryMove = (u, dx, dy) => {
            if (u === h || u.mode === `chain` && Number.isFinite(u.routeS))
                return false;
            let o = this.motionOrigins.get(u);
            if (!o)
                return false;
            let nx = u.x + dx, ny = u.y + dy, lim = u.mode === `chain` ? (this.unitBudgets?.get(u) ?? this.motionLimit) : Math.max(cfg.holdMoveSpeed * (u.moveMult ?? 1) * dt, this.unitBudgets?.get(u) ?? 0);
            let ox = nx - o.x, oy = ny - o.y, d = Math.hypot(ox, oy);
            if (d > lim) {
                nx = o.x + ox / d * lim;
                ny = o.y + oy / d * lim;
            }
            if (solidContact(this.world.solids, nx, ny, r))
                return false;
            if (Math.hypot(nx - u.x, ny - u.y) < 1e-7)
                return false;
            u.x = nx;
            u.y = ny;
            return true;
        };
        for (let k = 0; k < 18; k++) {
            let max = 0;
            for (let i = 0; i < all.length; i++)
                for (let j = i + 1; j < all.length; j++) {
                    const a = all[i], b = all[j];
                    let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = (a === h ? cfg.leaderRadius : r) + r;
                    if (d >= min - .025)
                        continue;
                    max = Math.max(max, min - d);
                    if (d < 1e-6) {
                        const angle = (b.heading ?? h.heading) + Math.PI;
                        dx = Math.cos(angle);
                        dy = Math.sin(angle);
                    }
                    else {
                        dx /= d;
                        dy /= d;
                    }
                    const push = min - d + .025;
                    const wa = a === h ? 0 : .5, wb = 1 - wa;
                    let okA = wa && tryMove(a, -dx * push * wa, -dy * push * wa), okB = tryMove(b, dx * push * (okA ? wb : 1), dy * push * (okA ? wb : 1));
                    if (!okB && a !== h)
                        tryMove(a, -dx * push * (okA ? .5 : 1), -dy * push * (okA ? .5 : 1));
                }
            if (max < .05)
                break;
        }
    }
    // A relocation is an explicit game action, not a correction of ordinary movement.
    transferUnit(u, x, y, kind, allowPulse = true) {
        const serial = ++this.transferSerial;
        this.transferEffects.push({ id: serial, unitId: u.id, classId: u.classId, kind,
            fromX: u.x, fromY: u.y, x, y, age: 0, duration: .46 });
        u.x = x;
        u.y = y;
        u.transferSerial = serial;
        this.motionOrigins.set(u, { x, y });
        // Keep the visual transfer on every action. Only the combat pulse is gated.
        const key = kind === `split` ? `splitPulseReadyAt` : `rejoinPulseReadyAt`;
        const pulse = allowPulse && this.rewardClock + 1e-8 >= (u[key] ?? 0);
        if (pulse) u[key] = this.rewardClock + TRANSFER_REWARDS.pulse;
        this.bus.emit(`transfer`, { unitId: u.id, classId: u.classId, x, y, kind, pulse });
        return pulse;
    }
    safeTransferPoint(x, y, radius) {
        return x >= radius && y >= radius && x <= this.world.width - radius && y <= this.world.height - radius && !solidContact(this.world.solids, x, y, radius);
    }
    // Reserve the whole segment atomically. Match class zones, then find
    // collision-free points. Never turn individual hold groups into one group.
    findScatterPlacement(units, kept, compact = false) {
        const cfg = this.cfg, h = this.leader, r = cfg.unitRadius, n = units.length;
        if (!n) return null;
        const cx = units.reduce((sum, u) => sum + u.x, 0) / n, cy = units.reduce((sum, u) => sum + u.y, 0) / n;
        const away = Math.hypot(cx - h.x, cy - h.y) > .01 ? Math.atan2(cy - h.y, cx - h.x) : h.heading + Math.PI / 2;
        const radius = Math.max(17, r + 5), clearance = radius + cfg.leaderRadius + 3;
        const allies = [h, ...kept, ...this.groups.flatMap(g => g.units), ...this.fallen];
        const existing = this.groups;
        const extra = Math.max(0, cfg.splitThrowDistance);
        const width = [0, 0, 30, 60, 90, 110, 130, 150, 180][Math.min(n, 8)] * Math.PI / 180;
        const minRange = Math.max(clearance, extra * (1 + Math.max(0, n - 3) * .1));
        const maxRange = Math.max(minRange, extra * (1 + Math.max(0, n - 1) * .285));
        const scale = compact ? .5 : 1;
        const near = Math.max(clearance, minRange * scale), far = Math.max(near, maxRange * scale);
        const fullSeparation = 2 * (radius + cfg.leaderRadius) + 2;
        const physicalSeparation = Math.max(r * 2 + 2, radius + 4);
        // Keep preferred zones independent of chain order and absent classes.
        // Identical classes fan out around their own zone, not across all roles.
        const counts = new Map(), seen = new Map();
        for (const u of units) counts.set(u.classId, (counts.get(u.classId) ?? 0) + 1);
        const targets = units.map((u, i) => {
            const zone = SCATTER_ZONES[u.classId] ?? {depth:.5, side:0, tier:1};
            const k = seen.get(u.classId) ?? 0, total = counts.get(u.classId) ?? 1;
            seen.set(u.classId, k + 1);
            const spread = total > 1 ? (k / (total - 1) - .5) * .65 : 0;
            const side = clamp(zone.side + spread, -.98, .98);
            return {u, i, depth:zone.depth, tier:zone.tier,
                angle:away + side * width/2, fraction:zone.depth, side};
        });
        targets.sort((a,b) => b.depth - a.depth || a.u.classId.localeCompare(b.u.classId) || a.i - b.i);
        const mixed = new Set(units.map(u => u.classId)).size > 1;
        // First preserve the original cone and independent pickup circles. Broaden
        // only when a complete placement is impossible. The final emergency pass
        // can relax pickup-circle spacing, never physical separation or walls.
        const stages = [
            {limit:Math.max(width/2,Math.PI/12), max:far, gap:fullSeparation, strict:true, nearOnly:true, preferredFar:far},
            {limit:Math.max(width/2,Math.PI/3), max:far, gap:fullSeparation, strict:true, nearOnly:true, preferredFar:far},
            {limit:Math.max(width/2,Math.PI/3), max:far+20, gap:fullSeparation, strict:true, nearOnly:true, preferredFar:far+20},
            {limit:Math.max(width/2,Math.PI/2), max:far+35, gap:fullSeparation, strict:true, nearOnly:false, preferredFar:far+25},
            {limit:Math.max(width/2,Math.PI/2), max:far+45, gap:fullSeparation, strict:true, nearOnly:true, preferredFar:far+45},
            {limit:Math.max(width/2,Math.PI/2), max:far+60, gap:fullSeparation, strict:true, nearOnly:false, preferredFar:far+45},
            {limit:Math.PI, max:far+75, gap:fullSeparation, strict:true, nearOnly:true, preferredFar:far+45},
            ...[far+45, far+75, far+125, Math.max(far+125,near+fullSeparation*n)].map(max=>({limit:Math.PI,max,gap:fullSeparation,strict:false,nearOnly:false,preferredFar:far})),
            {limit:Math.PI, max:Math.max(far+75,near+fullSeparation*n), gap:physicalSeparation, strict:false, nearOnly:false, preferredFar:far}
        ];
        for (const {limit,max,gap,strict,nearOnly,preferredFar} of stages) {
            // Geometry is checked once per lattice point rather than once per cat.
            const candidates = [];
            const add = (dist,angle) => {
                if (dist < clearance-1e-6 || dist > max+1e-6 || (nearOnly && dist<near-1e-6)) return;
                const delta = Math.atan2(Math.sin(angle-away),Math.cos(angle-away));
                if (Math.abs(delta)>limit+1e-6) return;
                const x=h.x+Math.cos(angle)*dist, y=h.y+Math.sin(angle)*dist;
                if (!this.safeTransferPoint(x,y,r) || !this.segmentClear(h.x,h.y,x,y)) return;
                if (allies.some(u=>Math.hypot(x-u.x,y-u.y)<(u===h?cfg.leaderRadius:r)+r+2)) return;
                if (kept.some(u=>Math.hypot(x-u.x,y-u.y)<radius+r+2)) return;
                if (existing.some(g=>Math.hypot(x-g.cx,y-g.cy)<(gap===fullSeparation ? radius+this.groupRadius(g)+2*cfg.leaderRadius+2 : Math.max(physicalSeparation,r+this.groupRadius(g)+1)))) return;
                candidates.push({x,y,radius,dist,angle});
            };
            const lower = nearOnly ? near : clearance;
            const distances = [lower,near,far,max];
            for(let d=lower;d<=max+.001;d+=5) distances.push(d);
            const angles = [away,...targets.map(t=>t.angle)];
            for(let k=1;k<=Math.ceil(limit/(Math.PI/36));k++) for(const sign of [1,-1]) angles.push(away+sign*Math.min(limit,k*Math.PI/36));
            const desired = targets.map(t=>near+(Math.max(near, preferredFar)-near)*t.fraction);
            for(const d of [...new Set([...distances,...desired])]) for(const a of angles) add(d,a);
            // Try the front-first assignment, then anchor the rear or center
            // first before allowing the cone to spill behind its origin.
            const order = targets.map((_, i) => i);
            const orders = [order, [...order].reverse(), [...order].sort((a,b)=>Math.abs(targets[a].depth-.5)-Math.abs(targets[b].depth-.5))];
            let placed = [];
            for (const attempt of orders) {
                placed = [];
                for (const i of attempt) {
                    const target=targets[i], front=placed.filter(q=>q.tier===3); let best=null,bestCost=Infinity;
                    for (const p of candidates) {
                        if (placed.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<gap)) continue;
                        // Enforce tier ordering in either traversal direction.
                        if (mixed && strict && placed.some(q=>q.tier>target.tier && p.dist>q.dist-3+1e-6 || q.tier<target.tier && p.dist<q.dist+3-1e-6)) continue;
                        const inversion=placed.reduce((sum,q)=>sum+(q.depth>target.depth?Math.max(0,p.dist-q.dist+3):q.depth<target.depth?Math.max(0,q.dist-p.dist+3):0),0);
                        const supportCost = target.tier===1 && front.length ? Math.max(0,Math.min(...front.map(q=>Math.hypot(p.x-q.x,p.y-q.y)))-65)*.35 : 0;
                        const angleError = Math.abs(Math.atan2(Math.sin(p.angle-target.angle),Math.cos(p.angle-target.angle)));
                        const cost = Math.abs(p.dist-desired[i])*(compact?1.6:1) + angleError*Math.max(20,p.dist)*1.35 + inversion*3 + supportCost;
                        if(cost<bestCost){best=p;bestCost=cost;}
                    }
                    if(!best)break;
                    placed.push({...best,depth:target.depth,tier:target.tier,index:target.i});
                }
                if (placed.length === n) break;
            }
            if (placed.length === n) {
                const result = placed.sort((a,b)=>a.index-b.index).map(({x,y,radius})=>({x,y,radius}));
                // In very cramped geometry the compact request can require a
                // fallback. Never prefer a larger footprint to a valid ordinary
                // layout just because the compact search visited points differently.
                if (compact && (max > far || !strict)) {
                    const ordinary = this.findScatterPlacement(units,kept,false);
                    const extent = points => Math.max(...points.map(p=>Math.hypot(p.x-h.x,p.y-h.y)));
                    if (ordinary && extent(ordinary) + 1e-6 < extent(result)) return ordinary;
                }
                return result;
            }
        }
        return null;
    }
    splitAt(index, compact = false) {
        if (this.tactical || index < 1 || index >= this.chain.length)
            return false;
        const units = this.chain.slice(index), places = this.findScatterPlacement(units, this.chain.slice(0, index), compact);
        if (!places)
            return false;
        this.chain.splice(index);
        const groupIds = [];
        let pulseCount = 0;
        const eligibleUnitIds = [];
        units.forEach((u, i) => {
            const p = places[i], g = { id: this.nextGroupId++, units: [u], cx: p.x, cy: p.y, slots: [{ x: 0, y: 0 }], radius: p.radius, timeLeft: this.cfg.holdDuration, age: 0, leftContact: true, pendingJoin: false };
            groupIds.push(g.id);
            this.groups.push(g);
            this.cutContactLocks.delete(u.id);
            u.unsettled = false;
            u.recoverPath = null;
            u.recovering = false;
            u.stuckTime = 0;
            u.cutSlot = index + i + 1;
            u.mode = `hold`;
            u.groupId = g.id;
            u.slot = 0;
            if (this.transferUnit(u, p.x, p.y, `split`)) {pulseCount++;eligibleUnitIds.push(u.id); }
        });
        this.bus.emit(`split`, { groupId: groupIds[0], groupIds, unitIds: units.map(u=>u.id), eligibleUnitIds, count: units.length, x: places[0].x, y: places[0].y, placement: compact ? `compact` : `scatter`, rewardCount: pulseCount });
        return true;
    }
    groupRadius(g) {
        return g.radius ?? Math.max(17, ...g.slots.map(p => Math.hypot(p.x, p.y) + this.cfg.unitRadius + 5));
    }
    safeHoldSlot(x, y, u, rad = this.cfg.unitRadius) {
        for (let j = 0; j < 6; j++) {
            const w = solidContact(this.world.solids, x, y, rad);
            if (!w)
                return { x, y };
            x += w.nx * (w.depth + .08);
            y += w.ny * (w.depth + .08);
        }
        return { x: u.x, y: u.y };
    }
    // Use the actual camera rectangle, not the spawn radius or a fixed distance.
    outsideCommandView(u) {
        const v=this.commandViewport,r=this.cfg.unitRadius;
        return !!v && (u.x+r<v.x||u.x-r>v.x+v.w||u.y+r<v.y||u.y-r>v.y+v.h);
    }
    requestOffscreenRecall(g) {
        if(g.noPickup||!this.tactical||!g.units.length||!g.units.every(u=>this.outsideCommandView(u)))return false;
        if(!g.autoRecall){
            g.autoRecall=true;g.pendingJoin=true;
            g.joinRequestedAt=this.joinSerial=(this.joinSerial??0)+1;
        }
        return true;
    }
    recallSlots(g) {
        // Prefer a normal tail insertion. If its trail is temporarily obstructed,
        // teleport near the leader and use the existing unsettled follower recovery.
        const normal=this.joinSlots(g);
        if(normal.length===g.units.length&&normal.every(p=>!this.outsideCommandView(p)))return normal;
        const h=this.leader,r=this.cfg.unitRadius,occupied=[h,...this.chain,...this.groups.filter(other=>other!==g).flatMap(other=>other.units),...this.fallen];
        const slots=[];
        for(const u of g.units){
            let chosen=null;
            for(let ring=1;ring<=8&&!chosen;ring++){
                const d=this.cfg.leaderRadius+r+1+(ring-1)*(r*2+1);
                for(let k=0;k<32;k++){
                    const angle=h.heading+Math.PI+k*TAU/32;
                    const p={x:h.x+Math.cos(angle)*d,y:h.y+Math.sin(angle)*d};
                    if(this.outsideCommandView(p)||!this.safeTransferPoint(p.x,p.y,r)||!this.segmentClear(h.x,h.y,p.x,p.y)||occupied.some(a=>Math.hypot(p.x-a.x,p.y-a.y)<r+(a===h?this.cfg.leaderRadius:r)+.25))continue;
                    chosen={...p,s:undefined,heading:h.heading};break;
                }
            }
            if(!chosen)return [];
            slots.push(chosen);occupied.push(chosen);
        }
        return slots;
    }
    // Newly dispatched cats must actually leave the leader before manual collection
    // can arm. This also covers short commands that deploy during the launch grace.
    updateLaunchPickup(g,dt) {
        if(!g.launchLocked)return;
        g.launchDelay=Math.max(0,g.launchDelay-dt);
        const h=this.leader, radius=this.groupRadius(g)+this.cfg.leaderRadius;
        if(g.launchDelay<=1e-8&&Math.hypot(h.x-g.cx,h.y-g.cy)>radius+2){
            g.launchLocked=false;g.leftContact=true;g.entryPending=false;
        }
    }
    updateGroups(dt) {
        let t = this.cfg;
        for (let n = this.groups.length - 1; n >= 0; n--) {
            let r = this.groups[n];
            if(!r.ring&&this.requestOffscreenRecall(r))continue;
            if(this.tactical&&r.transit){this.updateTravel(r,dt);this.updateLaunchPickup(r,dt);this.requestOffscreenRecall(r);continue;}
            this.updateLaunchPickup(r,dt);
            // Таймер кільця паладина веде updatePaladinRing; кільце не гине по закінченню.
            // Таймер Deployment (holdDuration, дев-панель): Classic — з відчеплення, Tactical — з прибуття на місце (у дорозі timeLeft=null).
            if(!r.ring){r.age += dt;if(r.timeLeft!=null)r.timeLeft -= r.pendingJoin ? 0 : dt;}
            if(r.returning){this.updateReturning(r,dt);continue;}
            // Час відчеплення вийшов: кіт повертається в загін (телепорт або бігом, налаштування в Tab).
            // Виняток — «Самоспалення»: такий маг не повертається, а гине (і вибухає).
            if (!r.ring && r.timeLeft != null && r.timeLeft <= 0 && !r.noPickup) {
                if (!r.pendingJoin) this.returnHeldGroup(r);
            }
            else if (!r.ring && r.timeLeft != null && r.timeLeft <= 0) {
                this.groups.splice(n, 1);
                for (let e of r.units)
                    this.bus.emit(`unitDied`, {
                        unitId: e.id, classId: e.classId, name: e.name, x: e.x, y: e.y
                    });
                this.bus.emit(`holdExpired`, {
                    groupId: r.id, count: r.units.length, x: r.cx, y: r.cy
                });
            }
            else
                for (let n of r.units) {
                    let i = r.slots[n.slot];
                    if (!i)
                        continue;
                    let target = this.safeHoldSlot(r.cx + i.x, r.cy + i.y, n), a = target.x - n.x, o = target.y - n.y, s = Math.hypot(a, o);
                    if (s > .5 && n.classId === 'rogue' && !n.deployArrived) {
                        // Розбійниця телепортується на своє місце Deploy.
                        this.bus.emit('deployBlink', {unitId: n.id, x0: n.x, y0: n.y, x: target.x, y: target.y});
                        n.heading = Math.atan2(o, a); n.x = target.x; n.y = target.y; n.deployArrived = true;
                    } else if (s > .5) {
                        let budget = Math.min(s, t.holdMoveSpeed * (n.moveMult ?? 1) * (n.deployArrived ? 1 : n.deployRush ?? 1) * dt), ox = n.x, oy = n.y;
                        this.walkToward(n, target.x, target.y, budget);
                        if (Math.hypot(n.x - ox, n.y - oy) > .001)
                            n.heading = Math.atan2(n.y - oy, n.x - ox);
                    } else if (n.mode === 'hold') n.deployArrived = true;   // прибув на точку Deploy: вмикаються Deploy-скіли
                }
        }
    }
    // Повернення відчепленої групи: телепорт (як автовідклик) або кіт сам біжить до хвоста.
    returnHeldGroup(g) {
        if (g.pendingJoin || g.returning) return;
        if ((this.cfg.holdReturnWalk ?? 0) >= .5) { g.returning = true; g.returnStuck = 0; }
        else { g.autoRecall = true; g.pendingJoin = true; g.joinRequestedAt = this.joinSerial = (this.joinSerial ?? 0) + 1; }
        this.bus.emit(`holdReturn`, { groupId: g.id, count: g.units.length, x: g.cx, y: g.cy, walk: !!g.returning });
    }
    updateReturning(g, dt) {
        const target = this.chain.at(-1) ?? this.leader, speed = Math.max(this.cfg.leaderSpeed * 1.8, this.cfg.holdMoveSpeed);
        let moved = 0, close = true;
        for (const u of g.units) {
            const ox = u.x, oy = u.y;
            this.walkToward(u, target.x, target.y, speed * dt);
            const d = Math.hypot(u.x - ox, u.y - oy); moved += d;
            if (d > .001) u.heading = Math.atan2(u.y - oy, u.x - ox);
            if (Math.hypot(u.x - target.x, u.y - target.y) > this.baseSpacing() * 2.5) close = false;
        }
        if (g.units[0]) { g.cx = g.units[0].x; g.cy = g.units[0].y; }
        g.returnStuck = moved < speed * dt * .2 ? (g.returnStuck ?? 0) + dt : 0;
        // Добіг до хвоста — стає в загін; застряг за стіною — телепорт.
        if ((close && this.canAcceptGroup(g)) || g.returnStuck > 2.5) {
            g.autoRecall = g.returnStuck > 2.5; g.returning = false; g.pendingJoin = true;
            g.joinRequestedAt = this.joinSerial = (this.joinSerial ?? 0) + 1;
        }
    }
    joinSlots(group) {
        const base = this.baseSpacing(), headS = this.route.at(-1).s, cfg = this.cfg;
        const points = [this.leader, ...this.chain, ...this.groups.filter(g => g !== group).flatMap(g => g.units)];
        const tail = this.chain.at(-1);
        // Never insert ahead of an unsettled tail or inside another body.
        if (tail && (!Number.isFinite(tail.routeS) || tail.unsettled))
            return [];
        let s = Math.min(headS - this.chain.length * base, tail?.routeS ?? headS);
        const slots = [];
        for (let i = 0; i < group.units.length; i++) {
            s -= base;
            if (s < this.route[0].s)
                break;
            const p = this.routePoint(s), prev = this.routePoint(s - 1), next = this.routePoint(s + 1);
            if (!this.safeTransferPoint(p.x, p.y, cfg.unitRadius) || points.some(q => Math.hypot(p.x - q.x, p.y - q.y) < cfg.unitRadius + (q === this.leader ? cfg.leaderRadius : cfg.unitRadius) + .25))
                break;
            slots.push({ x: p.x, y: p.y, s, heading: Math.atan2(next.y - prev.y, next.x - prev.x) });
            points.push(p);
        }
        // Slots are a reservation for the entire group. No partial transfer is allowed.
        return slots;
    }
    joinCapacity(group) { return this.joinSlots(group).length; }
    canAcceptGroup(group) { return this.joinCapacity(group) === group.units.length; }
    // Collect on the actual collision-resolved movement segment, not its frame endpoint.
    detectCollectEntry(from, to) {
        for (const g of this.groups) {
            if (g.ring || g.noPickup || g.pendingJoin || g.launchLocked)
                continue;
            const radius = this.groupRadius(g) + this.cfg.leaderRadius;
            const ax = from.x - g.cx, ay = from.y - g.cy, dx = to.x - from.x, dy = to.y - from.y;
            const a = dx * dx + dy * dy, b = ax * dx + ay * dy, c = ax * ax + ay * ay - radius * radius;
            const outside = c > 0, endOutside = Math.hypot(to.x - g.cx, to.y - g.cy) > radius;
            if (outside)
                g.leftContact = true;
            if (a > 1e-12) {
                const disc = b * b - a * c;
                if (disc >= 0) {
                    const root = Math.sqrt(disc), enter = Math.max(0, (-b - root) / a), exit = Math.min(1, (-b + root) / a);
                    if (enter <= exit) {
                        // A blocked entry may become visible while traversing the same circle.
                        const armed = g.leftContact && (outside || g.entryPending);
                        if (armed) {
                            g.entryPending = true;
                            const steps = Math.max(1, Math.ceil((exit - enter) * Math.sqrt(a) / 2));
                            for (let j = 0; j <= steps; j++) {
                                const f = enter + (exit - enter) * j / steps;
                                const x = from.x + dx * f, y = from.y + dy * f;
                                if (!this.segmentClear(x, y, g.cx, g.cy))
                                    continue;
                                g.pendingJoin = true;
                                g.entryPending = false;
                                g.joinRequestedAt = this.joinSerial = (this.joinSerial ?? 0) + 1;
                                this.bus.emit(`collectRequested`, { groupId: g.id, count: g.units.length });
                                break;
                            }
                        }
                    }
                }
            }
            if (endOutside) {
                g.leftContact = true;
                g.entryPending = false;
            }
            else if (!g.entryPending && !g.pendingJoin)
                g.leftContact = false;
        }
    }
    checkRejoin(detect = true) {
        // Direct calls (diagnostics/tests) use the same swept detector. Normal ticks
        // already recorded every substep, including wall slides and bounces.
        if (detect)
            this.detectCollectEntry(this.prevHead, this.leader);
        const waiting = this.groups.filter(g => g.pendingJoin).sort((a, b) => (a.joinRequestedAt ?? 0) - (b.joinRequestedAt ?? 0));
        for (const g of waiting) {
            // A blocked large group must not prevent collecting another eligible group.
            const slots = g.autoRecall ? this.recallSlots(g) : this.joinSlots(g);
            if (!g.units.length || slots.length !== g.units.length)
                continue;
            const ordered = g.units.splice(0);
            this.groups.splice(this.groups.indexOf(g), 1);
            const protection=ordered.map(u=>({hurtGrace:u.hurtGrace,collectShieldCooldown:u.collectShieldCooldown}));
            this.markRejoined(ordered);
            if(g.autoRecall)ordered.forEach((u,i)=>Object.assign(u,protection[i]));
            let rewardCount = 0;
            ordered.forEach((u, i) => {
                const p = slots[i];
                u.mode = `chain`;
                u.groupId = null;
                u.unsettled = !Number.isFinite(p.s);
                u.routeS = p.s;
                u.sideStartS = p.s;
                u.heading = p.heading;
                this.transferUnit(u, p.x, p.y, `rejoin`, !g.autoRecall);
                this.chain.push(u);
                if (!g.autoRecall && (!this.tactical || !g.transit) && this.rewardClock + 1e-8 >= (u.pickupReadyAt ?? 0)) {
                    u.pickupReadyAt = this.rewardClock + TRANSFER_REWARDS.pickup;
                    rewardCount++;
                    this.onClassPickup?.(u);
                }
            });
            // Collection is always allowed. Only eligible distinct cats grant momentum.
            if (rewardCount) this.grantPickupBoost(rewardCount);
            this.bus.emit(`rejoin`, { groupId: g.id, count: ordered.length, remaining: g.units.length, unitIds: ordered.map(unit=>unit.id), rewardCount, autoRecall:!!g.autoRecall });
        }
    }
};
