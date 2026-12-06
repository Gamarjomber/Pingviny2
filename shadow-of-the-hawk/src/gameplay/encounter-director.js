// RC37.55 — finite encounters, followed by actual quiet time.
var ForestEncounterDirector = class {
    phase=`exploration`;
    cleanupClock=0;
    wait=8;
    sequence=0;
    territory=`village`;
    cooldowns=new Map();
    clearedTerritories=new Set();
    wildEncounters=0;
    constructor(sim,seed){this.sim=sim;this.rng=new SeededRandom(seed^0x7401a9bd);}
    update(dt){
        const s=this.sim,h=s.squad.leader,z=s.zoneForPoint(h.x,h.y,100),safe=s.forestSafe(h.x,h.y);
        this.territory=z?.id??`wilds`;
        this.cleanupClock+=dt;
        if(this.cleanupClock>=.5){
            this.cleanupClock=0;
            const v=s.spawnRect(),allies=[h,...s.squad.aliveUnits()];
            // Retreat ends an encounter only after enemies are well outside view and all allies.
            for(const m of s.enemies.list)if(!m.forestBoss&&
                (m.x<v.x-220||m.x>v.x+v.w+220||m.y<v.y-220||m.y>v.y+v.h+220)&&
                allies.every(u=>Math.hypot(u.x-m.x,u.y-m.y)>340))m.dead=true;
        }
        if(safe){this.phase=`exploration`;this.wait=Math.max(this.wait,5);return;}
        // Do not launch new encounters while a group or local boss is engaged.
        const active=s.enemies.list.some(m=>!m.dead&&(!m.forestBoss||Math.hypot(m.x-h.x,m.y-h.y)<470));
        if(active){this.phase=`encounter`;return;}
        if(this.phase===`encounter`){this.phase=`recovery`;this.wait=this.rng.range(9,17);return;}
        this.wait-=dt;if(this.wait>0)return;
        if(this.phase===`recovery`){this.phase=`exploration`;this.wait=this.rng.range(6,13);return;}
        if((this.cooldowns.get(this.territory)??0)>s.time){this.wait=2;return;}
        // A single automatic encounter per named territory, up to four road encounters per run.
        if(this.territory===`wilds`?this.wildEncounters>=4:this.clearedTerritories.has(this.territory)){this.wait=2;return;}
        const count=this.launch(z);
        if(count){if(this.territory===`wilds`)this.wildEncounters++;else this.clearedTerritories.add(this.territory);this.phase=`encounter`;this.cooldowns.set(this.territory,s.time+this.rng.range(28,45));}
        else this.wait=2;
    }
    launch(zone){
        const s=this.sim,r=this.rng,h=s.squad.leader,v=s.spawnRect(),side=Math.floor(r.next()*4),along=r.next();
        const party=1+s.squad.aliveUnits().length,level=s.mastery.level;
        const scale=spawnConfig.baseRate/2.5*enemyLevelMult('count',heroAverageLevel(s.squad));
        const budget=clamp(Math.round((3+party*.62+Math.min(3,s.time/120)+Math.max(0,level-1)*.7)*scale*r.range(.8,1.2)),2,18);
        const allowed=zone?.kind===`hostile`||zone?.kind===`boss`?zone.id:null;
        let plan=null;
        // Pick one anchor and one local faction. All members use that same territory.
        for(let k=0;k<96;k++){
            const edge=k<24?side:Math.floor(r.next()*4),a=k<24?clamp(along+r.range(-.18,.18),0,1):r.next(),off=r.range(45,95);
            const x=edge===0||edge===2?v.x+a*v.w:edge===1?v.x+v.w+off:v.x-off;
            const y=edge===1||edge===3?v.y+a*v.h:edge===0?v.y-off:v.y+v.h+off;
            const local=s.zoneForPoint(x,y,330)?.id??`wilds`;
            if(allowed&&local!==allowed)continue;
            const pool=s.forestPool(x,y);if(!pool?.length)continue;
            const id=pool[Math.floor(r.next()*pool.length)],def=ENEMY_DEFS[id];
            if(!def||def.bossTier||def.spawnWeight<=0||!s.forestSpawnClear(x,y,def.radius))continue;
            const faction=id.startsWith(`kobold`)?pool.filter(t=>t.startsWith(`kobold`)):id.startsWith(`gnoll`)?pool.filter(t=>t.startsWith(`gnoll`)):id===`huskGuard`||id===`graveHusk`?pool.filter(t=>t===`huskGuard`||t===`graveHusk`):[id];
            plan={x,y,local,id,faction};break;
        }
        if(!plan)return 0;
        let count=0;const target=plan.id===`wildBoar`?1:plan.id===`forestSpider`?Math.min(3,budget):budget;
        for(let k=0;k<target*36&&count<target;k++){
            const id=plan.faction[Math.floor(r.next()*plan.faction.length)],def=ENEMY_DEFS[id];
            if(def.spawnWeight<=0)continue;
            const x=plan.x+r.range(-95,95),y=plan.y+r.range(-95,95),pad=Math.max(def.radius,forestEnemyVisuals[id]?.height??0);
            const visible=!(x+pad<v.x||x-pad>v.x+v.w||y+pad<v.y||y-pad>v.y+v.h);
            if(visible&&id!==`forestSpider`)continue;
            if((s.zoneForPoint(x,y,330)?.id??`wilds`)!==plan.local||!s.forestPool(x,y)?.includes(id)||!s.forestSpawnClear(x,y,def.radius))continue;
            if(id===`forestSpider`&&Math.hypot(x-h.x,y-h.y)<75)continue;
            const m=s.enemies.spawn(id,x,y);m.homeZone=plan.local;m.encounterId=this.sequence+1;
            if(id===`forestSpider`)m.dropLeft=.9;
            count++;
        }
        if(count){this.sequence++;s.enemies.rebuildGrid();}
        return count;
    }
};
