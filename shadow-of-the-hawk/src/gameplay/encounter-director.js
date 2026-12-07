// One authored encounter per territory, with limited road patrols between zones.
const FOREST_ENCOUNTER_PROFILES={
    monastery:[4,70,410],ruins:[5,110,440],wolfpit:[4,124,490],
    gnolls:[5,90,480],kobolds:[6,105,450],graveyard:[4,82,400],
    oldtree:[3,100,430],well:[3,94,410],caravan:[5,118,490],
    thicket:[3,102,390],river:[4,98,440],bossfront:[5,92,470],wilds:[3,90,370]
};
var ForestEncounterDirector=class {
    phase='exploration';
    wait=5;
    sequence=0;
    territory='village';
    clearedTerritories=new Set();
    wildEncounters=0;
    nextWild=36;
    cleanupClock=0;
    peak=0;
    history=[];
    constructor(sim,seed){this.sim=sim;this.rng=new SeededRandom((seed^0x7401a9bd)>>>0||1);}
    update(dt){
        const s=this.sim,h=s.squad.leader,z=s.zoneForPoint(h.x,h.y,90),territory=z?.id??'wilds';
        this.cleanupClock+=dt;
        if(this.cleanupClock>=.5){
            this.cleanupClock=0;
            const allies=[h,...s.squad.aliveUnits()];
            for(const m of s.enemies.list){
                if(!m.directedEncounter||m.dead||!m.returningHome||!s.forestSpawnHidden(m.defId,m.x,m.y,12))continue;
                if(allies.every(u=>Math.hypot(u.x-m.x,u.y-m.y)>395)&&territory!==m.homeZone)m.dead=true;
            }
        }
        const previous=this.territory;
        this.territory=territory;
        if(s.forestSafe(h.x,h.y)){
            this.phase='exploration';this.wait=Math.max(this.wait,4);return;
        }
        const engaged=s.enemies.list.some(m=>!m.dead&&(
            m.forestBoss ? Math.hypot(m.x-h.x,m.y-h.y)<360 :
            m.directedEncounter&&!m.returningHome&&(m.homeZone===territory||Math.hypot(m.x-h.x,m.y-h.y)<440)));
        if(engaged){this.phase='encounter';return;}
        if(this.phase==='encounter'){this.phase='recovery';this.wait=this.rng.range(7,12);return;}
        if(previous!==territory&&this.phase==='exploration')this.wait=Math.min(this.wait,3);
        this.wait-=dt;
        if(this.wait>0)return;
        if(this.phase==='recovery')this.phase='exploration';
        if(territory==='wilds'?this.wildEncounters>=2||s.time<this.nextWild:this.clearedTerritories.has(territory)){
            this.wait=2;return;
        }
        const count=this.launch(z);
        if(!count){this.wait=1.5;return;}
        if(territory==='wilds'){this.wildEncounters++;this.nextWild=s.time+115;}
        else this.clearedTerritories.add(territory);
        this.phase='encounter';
    }
    launch(zone){
        const s=this.sim,r=this.rng,h=s.squad.leader,v=s.spawnRect();
        const territory=zone?.id??'wilds', [base,spread,leash]=FOREST_ENCOUNTER_PROFILES[territory]??FOREST_ENCOUNTER_PROFILES.wilds;
        const pressure=Math.min(3,Math.floor(s.time/110)),party=1+s.squad.aliveUnits().length;
        const active=s.enemies.list.filter(m=>!m.dead).length;
        const budget=Math.min(10-active,clamp(base+pressure+Math.floor((party-4)/3),2,8));
        if(budget<=0)return 0;
        const heading=h.heading??0;
        const preferred=Math.abs(Math.cos(heading))>Math.abs(Math.sin(heading))?
            (Math.cos(heading)>0?1:3):(Math.sin(heading)>0?2:0);
        let plan=null;
        for(let i=0;i<100;i++){
            const side=i<28?preferred:Math.floor(r.next()*4),a=r.range(.14,.86),off=r.range(48,100);
            const x=side===0||side===2?v.x+a*v.w:side===1?v.x+v.w+off:v.x-off;
            const y=side===1||side===3?v.y+a*v.h:side===0?v.y-off:v.y+v.h+off;
            const local=s.zoneForPoint(x,y,330)?.id??'wilds';
            if(local!==territory)continue;
            const pool=(s.forestPool(x,y)??[]).filter(id=>ENEMY_DEFS[id]?.spawnWeight>0&&!ENEMY_DEFS[id].bossTier);
            const id=pool[Math.floor(r.next()*pool.length)];
            if(!id||!s.forestSpawnHidden(id,x,y,10)||!s.forestSpawnClear(x,y,ENEMY_DEFS[id].radius))continue;
            const lineup=id==='wildBoar'?['wildBoar']:pool.filter(type=>type!=='wildBoar');
            plan={x,y,id,lineup};break;
        }
        if(!plan)return 0;
        const countLimit=plan.id==='wildBoar'?1:plan.id==='forestSpider'?Math.min(3,budget):budget;
        const types={};
        const eliteType=territory!=='wilds'&&s.time>=125&&!zone?.final?
            plan.lineup.find(id=>['gnollRaider','graveHusk','huskGuard','ratman','lizard','koboldSpear','forestWolf'].includes(id)):null;
        let count=0,elites=0;
        const sequence=this.sequence+1;
        for(let i=0;i<48*countLimit&&count<countLimit;i++){
            const id=(!count&&eliteType)||(!count?plan.id:plan.lineup[Math.floor(r.next()*plan.lineup.length)]);
            const x=plan.x+r.range(-spread,spread),y=plan.y+r.range(-spread,spread);
            if((s.zoneForPoint(x,y,330)?.id??'wilds')!==territory||!s.forestPool(x,y)?.includes(id)||
               !s.forestSpawnHidden(id,x,y,16)||!s.forestSpawnClear(x,y,ENEMY_DEFS[id].radius))continue;
            const m=s.enemies.spawn(id,x,y,{directedEncounter:true,forceElite:!!eliteType&&!count,homeZone:territory,
                homeX:plan.x,homeY:plan.y,territoryLeash:leash,encounterId:sequence});
            if(m.elite)elites++;
            types[id]=(types[id]??0)+1;count++;
        }
        if(count){
            this.sequence=sequence;
            this.peak=Math.max(this.peak,active+count);
            const report={sequence,time:+s.time.toFixed(2),territory,count,elites,types,pressure};
            this.history.push(report);s.bus.emit('forestEncounter',report);
            s.enemies.rebuildGrid();
        }
        return count;
    }
};
