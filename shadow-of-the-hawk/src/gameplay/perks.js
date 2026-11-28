// Рантайм бафів і стилів АА (дані — gameplay/perks-data.js, видача — gameplay/mastery.js).
// Системи гри викликають короткі хуки sim.perks.*; без карток усі хуки нейтральні.

// Бонуси, що йдуть через masteryValue(u,key) → formationStats / поля / F. Лише від самого кота.
function perkMasteryBonus(u,key){
    if(!u?.perk)return 0;
    const r=id=>perkRank(u,id);let v=0;
    switch(key){
        case 'damage':
            v+=perkN(u,'generic.damage')/100;
            if(r('mage.key.glass'))v+=.70;
            if(r('mage.key.black'))v-=.35;
            if(r('knight.key.steel'))v+=.80;
            if(r('knight.key.martyr'))v-=.50;
            if((u.vengeanceLeft??0)>0)v+=.40;
            break;
        case 'rate':
            if(r('knight.key.steel'))v+=.30;
            if(perkStyle(u)==='pillar')v-=.2;                       // інтервал ×1.25
            if(perkStyle(u)==='mace'&&r('knight.aa.heavy'))v-=.13;   // АА на 15% повільніші
            if((u.magmaLeft??0)>0)v+=(u.magmaBonus??0);
            break;
        case 'fieldRadius': v+=.25*r('knight.fortress');break;
        case 'guardArc': v+=.04*r('knight.front');break;              // 75° → до 90° (конус до 180°)
        case 'ward': if(r('knight.key.plate'))v+=.5;break;
        case 'skillCd': if(r('mage.double'))v-=.3;break;             // КД автокасту +30%
    }
    return v;
}
// Позиційні бафи й бажана зона (для formationStats).
function perkPreferredZone(u){return perkStyle(u)==='corona'?'front':null;}
function perkPositional(u,zone){
    let damage=1,range=1;
    if(zone==='rear'&&perkHas(u,'mage.brazier')){damage*=1+perkN(u,'mage.brazier')/100;range*=1.2;}
    return {damage,range};
}
var PERK_GROUND_TICK=.25;
var PerkSystem = class {
    constructor(sim){
        this.sim=sim;this.squad=sim.squad;this.enemies=sim.enemies;this.combat=sim.combat;this.skills=sim.combat.skills;this.bus=sim.bus;
        this.grounds=[];this.pillars=[];this.waves=[];this.killTimes=[];this.firewallCd=0;this.aggroTick=0;this.trackLeft=0;this.fBlocked=0;
        this.squad.perks=this;this.enemies.perks=this;this.combat.perks=this;
        this.squad.ringBonus={duration:()=>this.ringDurationBonus()};
        const bus=this.bus;
        bus.on('damage',e=>{if(e.kind==='enemy'&&e.lethal)this.onKill(e);});
        bus.on('unitDown',e=>this.onAllyFell(e));
        bus.on('unitDied',e=>this.onAllyFell(e,true));
        bus.on('rejoin',e=>{for(const id of e.unitIds??[]){const u=this.squad.aliveUnits().find(u=>u.id===id);if(u&&perkHas(u,'mage.spark'))u.skillCd=0;}});
        bus.on('abilityStart',e=>{if(e.classId==='knight')this.fBlocked=0;});
        bus.on('abilityEnd',e=>{if(e.classId==='knight')this.releaseOath();});
    }
    get units(){return [this.squad.leader,...this.squad.aliveUnits()].filter(u=>u.classId&&!u.dead&&u.hp>0&&u.mode!=='down');}
    with(id){return this.units.filter(u=>perkHas(u,id));}
    best(id){let b=0;for(const u of this.with(id))b=Math.max(b,perkN(u,id));return b;}
    aa(u){return (HERO_CLASSES[u.classId]?.attack?.damage??0)*formationStats(this.squad,u).damage;}
    hit(owner,e,amount,kick=0,source='perk'){if(!e||e.dead||!(amount>0))return 0;return this.enemies.hurt(e,rollDamage(amount,this.squad,this.sim.rng),owner?.x??e.x,owner?.y??e.y,kick,source,owner?attackOrigin(owner):null)??0;}
    near(x,y,r,n=24){return this.combat.nearestEnemies(x,y,r,n);}
    fx(u,kind,x,y,r,tx=x,ty=y,life=.5){this.skills.fx(u,kind,x,y,r,tx,ty,life);}
    clear(){this.grounds.length=0;this.pillars.length=0;this.waves.length=0;}
    onPicked(u,id){this.fx(u,'perkLevel',u.x,u.y,18,u.x,u.y,.8);}
    // ─────────── стилі АА ───────────
    // Стилі без звичайної атаки не запускають базовий цикл анімації.
    suppressBasic(u){const s=perkStyle(u);return s==='corona'||s==='retaliate';}
    // Повертає true, якщо АА повністю оброблена тут.
    basicAttack(u,attack,stats){
        const s=perkStyle(u);
        if(u.classId==='mage'){
            // Тиха сила: стріляє лише коли загін іде повільно (або стоїть у фігурі/кільці).
            if(perkHas(u,'mage.key.quiet')&&u.mode==='chain'&&this.squad.leader.speed>this.squad.cfg.leaderSpeed*.6){u.atkCd=.1;return true;}
            if(s==='pillar')return this.pillarAttack(u,attack,stats);
            if(s==='arc')return this.arcAttack(u,attack,stats);
            if(s==='corona'){u.atkCd=.25;return true;}
        }
        if(u.classId==='knight'){
            if(s==='retaliate'){u.atkCd=.25;return true;}
            if(s==='ram')return this.ramAttack(u,attack,stats);
        }
        return false;
    }
    // Множник шкоди звичайної АА (булава/куля) і відкидання.
    basicMult(u,target){
        let m=1,kick=1;
        if(u.classId==='mage'&&perkHas(u,'mage.key.quiet'))m*=2.2;
        if(u.classId==='knight'){
            if(perkStyle(u)==='mace'&&perkHas(u,'knight.aa.heavy')){u.heavyToggle=!u.heavyToggle;if(!u.heavyToggle)m*=1+perkN(u,'knight.aa.heavy')/100;}
            if(perkHas(u,'knight.ram')&&(u.ramReady??true)&&this.squad.leader.speed>this.squad.cfg.leaderSpeed*.8){m*=1+perkN(u,'knight.ram')/100;kick*=2;u.ramReady=false;}
            u.lastSwing=this.enemies.clock;
        }
        return {m,kick};
    }
    pillarAttack(u,attack,stats){
        const range=Math.max(attack.range*stats.range,240),target=this.combat.selectTargets(u,range,1)[0];
        if(!target)return true;
        playHeroAttackArt(u,Math.atan2(target.y-u.y,target.x-u.x));
        const ranks=perkStyleRanks(u),count=[3,5,7,9,12][Math.min(4,ranks)],dmg=attack.damage*stats.damage*.85;
        const spots=perkHas(u,'mage.aa.line')?[1/3,2/3,1].map(k=>({x:u.x+(target.x-u.x)*k,y:u.y+(target.y-u.y)*k})):[{x:target.x,y:target.y}];
        for(const p of spots)this.pillars.push({owner:u,x:p.x,y:p.y,left:.5,dmg,count,echo:perkHas(u,'mage.aa.echo')?perkN(u,'mage.aa.echo')/100:0});
        this.bus.emit('attack',{kind:'projectile',classId:'mage',x:u.x,y:u.y,tx:target.x,ty:target.y,unitId:u.id,color:0xff813e});
        u.atkCd=attack.interval/stats.rate;return true;
    }
    arcAttack(u,attack,stats){
        const range=attack.range*stats.range,list=this.near(u.x,u.y,range,24),burning=e=>(e.burnUntil??0)>this.enemies.clock;
        let target=list.find(burning);const base=attack.damage*stats.damage;
        if(!target){
            target=list[0];if(!target)return true;
            playHeroAttackArt(u,Math.atan2(target.y-u.y,target.x-u.x));
            this.enemies.burn(target);this.hit(u,target,base*.5,20,'ranged');this.fx(u,'perkArc',u.x,u.y,10,target.x,target.y,.35);
            u.atkCd=attack.interval/stats.rate;return true;
        }
        playHeroAttackArt(u,Math.atan2(target.y-u.y,target.x-u.x));
        const chain=perkHas(u,'mage.aa.chain'),hops=3+perkN(u,'mage.aa.chain'),hit=new Set;let from=u,cur=target;
        for(let i=0;i<=hops&&cur;i++){
            hit.add(cur.id);this.hit(u,cur,base*(chain?Math.max(.2,1-.1*i):1),20,'ranged');this.fx(u,'perkArc',from.x,from.y,10,cur.x,cur.y,.35);this.onMageHit(u,cur);
            from=cur;cur=this.near(cur.x,cur.y,60,12).find(e=>!hit.has(e.id)&&burning(e));
        }
        u.atkCd=attack.interval/stats.rate;return true;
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
        u.atkCd=attack.interval/stats.rate;return true;
    }
    // ─────────── влучання звичайної АА ───────────
    onBasicHit(u,e){if(u.classId==='mage')this.onMageHit(u,e);if(u.classId==='knight')this.onKnightHit(u,e);}
    onMageHit(u,e){
        if(perkHas(u,'mage.key.quiet')&&!e.dead)this.enemies.burn(e);
        if(perkHas(u,'mage.smolder')&&!perkHas(u,'mage.key.black'))this.ground(u,e.x,e.y,14,2,this.aa(u)*perkN(u,'mage.smolder')/100);
    }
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
    // ─────────── снаряди мага ───────────
    onProjectile(p,u){
        if(u.classId!=='mage')return;
        if(perkHas(u,'mage.key.quiet'))p.damage*=2.2;
        if(perkStyle(u)!=='fireball')return;
        p.pierceLeft+=perkN(u,'mage.aa.pierce');
        if(perkHas(u,'mage.aa.meteor')&&(u.shotCount=(u.shotCount??0)+1)%4===0){p.meteor=perkN(u,'mage.aa.meteor')/100;p.radius=4;}
    }
    onProjectileHit(p,e){
        const u=p.sourceUnit;if(!u||u.classId!=='mage')return;
        this.onMageHit(u,e);
        if(p.meteor){for(const m of this.near(e.x,e.y,18,12))if(m!==e)this.hit(u,m,this.aa(u)*p.meteor,60);this.fx(u,'meteor',e.x,e.y,22,e.x,e.y,.9);this.skills.effects.at(-1).landed=true;}
        if(!p.child&&perkStyle(u)==='fireball'&&perkHas(u,'mage.aa.split')){
            const a=Math.atan2(p.vy,p.vx),speed=Math.hypot(p.vx,p.vy);
            for(const s of [-.6,.6])this.combat.projectiles.push({...p,x:e.x,y:e.y,vx:Math.cos(a+s)*speed,vy:Math.sin(a+s)*speed,damage:this.aa(u)*perkN(u,'mage.aa.split')/100,life:.45,radius:1.5,pierceLeft:0,meteor:0,child:true,hit:new Set([e.id]),dead:false});
        }
    }
    // ─────────── шкода по ворогах ───────────
    enemyDamageMult(e,attacker,source){
        let m=1;const now=this.enemies.clock;
        if(attacker?.classId&&(e.burnUntil??0)>now){const h=this.best('mage.hellmark');if(h)m*=1+h/100;}
        if((e.sunderUntil??0)>now)m*=1+(e.sunderMult??0);
        if(attacker?.classId==='knight'){const k=this.units.find(u=>u.id===attacker.id);if(k&&perkHas(k,'knight.key.vow')&&this.isSoleTarget(e))m*=2;}
        return m;
    }
    isSoleTarget(e){const f=this.squad.focus;return f?.target===e||(e.markUntil??0)>this.enemies.clock;}
    // Горіння: тривалість/частота/шкода залежать від мага з відповідними бафами.
    burnDuration(){if(this.with('mage.key.black').length)return Infinity;return this.with('mage.key.hell').length?4:2;}
    burnInterval(){return this.units.some(u=>perkHas(u,'mage.volcano')&&formationSlot(this.squad,u).zone==='front')?.25:.5;}
    burnTickMult(){
        let m=1;if(this.with('mage.key.hell').length)m*=1.5;if(this.with('mage.key.glass').length)m*=1.7;
        if(this.units.some(u=>perkHas(u,'mage.volcano')&&formationSlot(this.squad,u).zone==='front'))m*=.85;return m;
    }
    onEnemyKilled(e){
        if((e.burnUntil??0)<=this.enemies.clock)return;
        const u=this.with('mage.spread').sort((a,b)=>perkRank(b,'mage.spread')-perkRank(a,'mage.spread'))[0];if(!u)return;
        const r=perkN(u,'mage.spread',undefined,'r'),dmg=this.aa(u)*perkN(u,'mage.spread')/100;
        for(const m of this.near(e.x,e.y,r,8))if(m!==e&&!m.dead){this.enemies.burn(m);this.hit(u,m,dmg,40);}
        this.fx(u,'fire',e.x,e.y,r,e.x,e.y,.6);
    }
    onKill(e){
        const now=this.enemies.clock;this.killTimes.push(now);while(this.killTimes.length&&now-this.killTimes[0]>3)this.killTimes.shift();
        const u=this.units.find(u=>u.id===e.attackerId);
        if(u&&perkHas(u,'mage.fuel')){u.fuelKills=(u.fuelKills??0)+1;if(u.fuelKills>=perkN(u,'mage.fuel')){u.fuelKills=0;u.skillCd=Math.max(0,(u.skillCd??0)-1);}}
        if(this.firewallCd<=0){
            const m=this.with('mage.firewall').sort((a,b)=>perkRank(b,'mage.firewall')-perkRank(a,'mage.firewall'))[0];
            if(m&&this.killTimes.length>=perkN(m,'mage.firewall',undefined,'k')){
                this.firewallCd=10;this.killTimes.length=0;const h=this.squad.leader,dmg=this.aa(m)*perkN(m,'mage.firewall')/100;
                for(const x of this.near(h.x,h.y,72,40)){this.hit(m,x,dmg,120);if(!x.dead)this.enemies.burn(x);}
                for(let k=0;k<10;k++){const a=k*TAU/10;this.fx(m,'fire',h.x+Math.cos(a)*56,h.y+Math.sin(a)*56,16,h.x,h.y,.9);}
            }
        }
    }
    // ─────────── шкода по котах ───────────
    // Повертає змінену шкоду (до щитів). Тут же — перерозподіл (щитова стіна) і обмеження.
    incoming(u,damage,ax,ay,source){
        let d=damage;
        if(perkHas(u,'mage.key.glass'))d*=1.3;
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
        if(u.classId==='mage'&&source==='guard-share'&&perkHas(u,'mage.phoenix')&&this.enemies.clock>=(u.phoenixReady??0)){
            u.phoenixReady=this.enemies.clock+1;for(const e of this.near(u.x,u.y,30,10)){this.hit(u,e,this.aa(u)*perkN(u,'mage.phoenix')/100,90);this.enemies.burn(e);}this.fx(u,'fire',u.x,u.y,30,u.x,u.y,.7);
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
    // Автокаст мага: лавове озеро, подвійний виклик, магматичний приплив.
    afterMageCast(u,target,radius,held){
        if(!target)return;
        if(held){let f=null;for(const x of this.skills.fields)if(x.owner===u.id&&x.kind==='fire')f=x;if(f&&perkHas(u,'mage.lava')){f.r*=1+perkN(u,'mage.lava')/100;f.life*=1.5;f.lava=true;}return;}
        const spots=[target];
        if(perkHas(u,'mage.double')){const other=this.near(u.x,u.y,radius,12).find(e=>e!==target&&Math.hypot(e.x-target.x,e.y-target.y)>40);if(other){spots.push(other);for(const e of this.near(other.x,other.y,54,8)){this.skills.hit(u,e,24,125);this.enemies.burn(e);}this.fx(u,'fire',other.x,other.y,54);this.fx(u,'inferno',other.x,other.y,34);}}
        if(perkHas(u,'mage.lava')&&!perkHas(u,'mage.key.black'))for(const s of spots)this.ground(u,s.x,s.y,38*(1+perkN(u,'mage.lava')/100),4.5,this.aa(u)*.25,{slow:true});
    }
    // Наземний вогонь мага.
    ground(u,x,y,r,life,dps,extra={}){
        if(perkHas(u,'mage.key.hell')){life*=2;dps*=1.5;}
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
        // Самоспалення: відчеплений маг вибухає, коли падає або його час вийшов.
        const m=this.heldMages?.get(e.unitId);
        if(m&&perkHas(m,'mage.key.immolate')&&!m.immolated){m.immolated=true;const dmg=this.aa(m)*perkN(m,'mage.key.immolate')/100;for(const x of this.near(e.x,e.y,60,40)){this.hit(m,x,dmg,260);this.enemies.burn(x);}this.fx(m,'meteor',e.x,e.y,48,e.x,e.y,1.1);this.skills.effects.at(-1).landed=true;this.fx(m,'fire',e.x,e.y,60,e.x,e.y,1);}
    }
    // ─────────── щокадрове оновлення ───────────
    update(dt){
        const now=this.enemies.clock,q=this.squad;
        this.firewallCd=Math.max(0,this.firewallCd-dt);
        this.heldMages=new Map(this.units.filter(u=>u.classId==='mage'&&u.mode==='hold').map(u=>[u.id,u]));
        for(const u of this.units){
            u.vengeanceLeft=Math.max(0,(u.vengeanceLeft??0)-dt);
            u.magmaLeft=Math.max(0,(u.magmaLeft??0)-dt);
            if(u.classId==='knight'&&now-(u.lastSwing??-9)>1.5)u.ramReady=true;
            if(perkHas(u,'knight.key.steel')){u.shield=0;u.fieldShield=0;}
            if(perkHas(u,'knight.laststand')&&u.mode==='hold'){u.fieldShieldTime=Math.max(u.fieldShieldTime??0,1);}
        }
        // Самоспалення: такого мага не можна підібрати назад.
        for(const g of q.groups)if(g.units.some(u=>perkHas(u,'mage.key.immolate')))g.noPickup=true;
        // Вага лат: податок на швидкість лідера, поки лицар із ключем живий.
        if(this.with('knight.key.plate').length)q.modifiers.set('perkPlate','speed',.92);else q.modifiers.clear('perkPlate');
        this.updateGrounds(dt);this.updatePillars(dt);this.updateCorona(dt);this.updatePulses(dt);
        // Вогняна траса: лідер у вогні мага — імпульс швидкості.
        const h=q.leader;
        const track=this.grounds.find(g=>perkHas(g.owner,'mage.track')&&Math.hypot(h.x-g.x,h.y-g.y)<=g.r);
        if(track){this.trackLeft=1.5;this.trackMult=1+perkN(track.owner,'mage.track')/100;}
        this.trackLeft=Math.max(0,this.trackLeft-dt);
        if(this.trackLeft>0)q.modifiers.set('perkTrack','speed',this.trackMult);else q.modifiers.clear('perkTrack');
        // Агро раз на 0.5 с.
        this.aggroTick-=dt;
        if(this.aggroTick<=0){
            this.aggroTick=.5;
            for(const u of this.units){
                if(perkHas(u,'knight.voice'))this.taunt(u,perkN(u,'knight.voice'),.15+.05*perkRank(u,'knight.voice'));
                if((u.vengeanceLeft??0)>0)this.taunt(u,60,.3);
                if(perkHas(u,'knight.laststand')&&u.mode==='hold')this.taunt(u,60,.5);
                if(perkHas(u,'mage.volcano')&&formationSlot(q,u).zone==='front')this.taunt(u,50,.2);
            }
        }
    }
    updateGrounds(dt){
        const allies=this.units;
        for(const g of this.grounds){
            g.life-=dt;g.tick-=dt;
            if(g.slow)for(const e of this.near(g.x,g.y,g.r,16))this.enemies.slow(e,.8,.3);
            // Магматичний приплив: союзники у вогні мага швидше атакують, вихід дає щит.
            if(perkHas(g.owner,'mage.magma'))for(const a of allies){const inside=Math.hypot(a.x-g.x,a.y-g.y)<=g.r;
                if(inside){a.magmaLeft=.3;a.magmaBonus=perkN(g.owner,'mage.magma')/100;g.inside.add(a);}else if(g.inside.has(a)){g.inside.delete(a);this.gainShield(a,8);}}
            if(g.tick>0)continue;g.tick=PERK_GROUND_TICK;
            for(const e of this.near(g.x,g.y,g.r,16))this.hit(null,e,g.dps*PERK_GROUND_TICK,0,'fieldCombo');
            // Друзі в пекло: вогонь палить і своїх.
            if(perkHas(g.owner,'mage.key.hell'))for(const a of allies)if(a!==g.owner&&Math.hypot(a.x-g.x,a.y-g.y)<=g.r){if(a===this.squad.leader)this.squad.damageLeader(g.dps*.2*PERK_GROUND_TICK*4,NaN,NaN);else this.squad.damageUnit(a,g.dps*.2*PERK_GROUND_TICK*4,'friendlyFire');}
        }
        this.grounds=this.grounds.filter(g=>g.life>0);
        // Поля «fire» відчеплених магів з лавовим озером теж сповільнюють.
        for(const f of this.skills.fields)if(f.kind==='fire'&&f.lava)for(const e of this.near(f.x,f.y,f.r,16))this.enemies.slow(e,.8,.3);
    }
    updatePillars(dt){
        const pending=this.pillars;this.pillars=[];
        for(const p of pending){
            p.left-=dt;if(p.left>0){this.pillars.push(p);continue;}
            const u=p.owner;if(!this.units.includes(u))continue;
            for(const e of this.near(p.x,p.y,22,p.count)){this.hit(u,e,p.dmg,60,'ranged');this.onMageHit(u,e);}
            if(!perkHas(u,'mage.key.black'))this.ground(u,p.x,p.y,16,2,p.dmg*.2);
            this.fx(u,'inferno',p.x,p.y,24,p.x,p.y,.8);
            if(p.echo>0&&!p.isEcho)this.pillars.push({...p,left:1,dmg:p.dmg*p.echo,isEcho:true});
        }
    }
    coronaOrbit(u){
        const giant=perkRank(u,'mage.aa.giant'),ranks=perkStyleRanks(u);
        let r=22*(1+.25*giant);
        if(perkHas(u,'mage.aa.comet')){const t=(this.enemies.clock+(u.id??0))%6;if(t<1)r=r+(40-r)*Math.sin(t*Math.PI);}
        return {r,count:3+Math.floor(ranks/2),dmg:.4*(1+perkN(u,'mage.aa.giant')/100)};
    }
    updateCorona(dt){
        for(const u of this.units){
            if(u.classId!=='mage'||perkStyle(u)!=='corona')continue;
            u.coronaAngle=((u.coronaAngle??0)+dt*3.2)%TAU;
            u.coronaTick=(u.coronaTick??0)-dt;if(u.coronaTick>0)continue;u.coronaTick=.4;
            const o=this.coronaOrbit(u),dmg=this.aa(u)*o.dmg;
            for(let k=0;k<o.count;k++){
                const a=u.coronaAngle+k*TAU/o.count,x=u.x+Math.cos(a)*o.r,y=u.y+Math.sin(a)*o.r;
                for(const e of this.near(x,y,7,4)){this.hit(u,e,dmg,25,'ranged');this.onMageHit(u,e);}
            }
        }
    }
    // Пульси раз на секунду: остання іскра, ореол, круглий щит.
    updatePulses(dt){
        const ring=this.squad.ringGroup?.();
        for(const u of this.units){
            u.pulseTick=(u.pulseTick??1)-dt;if(u.pulseTick>0)continue;u.pulseTick=1;
            if(u.classId==='mage'&&u.mode==='hold'&&perkHas(u,'mage.spark')){
                const r=perkN(u,'mage.spark',undefined,'r');for(const e of this.near(u.x,u.y,r,16)){this.hit(u,e,this.aa(u)*perkN(u,'mage.spark')/100,30);this.enemies.burn(e);}this.fx(u,'fire',u.x,u.y,r,u.x,u.y,.8);
            }
            if(ring&&u.classId==='mage'&&(ring.units.includes(u)||u===this.squad.leader)&&perkHas(u,'mage.halo')){
                for(const e of this.near(u.x,u.y,40,16)){this.hit(u,e,this.aa(u)*perkN(u,'mage.halo')/100,60);this.enemies.burn(e);}this.fx(u,'fire',u.x,u.y,40,u.x,u.y,.6);
            }
            if(ring&&ring.age<5&&u.classId==='knight'&&perkHas(u,'knight.roundshield')&&(ring.units.includes(u)||u===this.squad.leader)){
                const r=this.squad.groupRadius(ring)+14;for(const e of this.near(ring.cx,ring.cy,r,24))this.hit(u,e,this.aa(u)*perkN(u,'knight.roundshield')/100,240);this.fx(u,'perkWave',ring.cx,ring.cy,r,ring.cx,ring.cy,.6);
            }
        }
    }
};
