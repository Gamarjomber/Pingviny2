// Render-only contact cues. Definitions name existing event fields and VFX keys.
function worldSurfaceAt(arena,x,y){
    const zone=arena?.zones?.find(z=>Math.hypot(x-z.x,y-z.y)<(z.r??0));
    const id=zone?.pack??zone?.id??'';
    if(/cemeter|graveyard|monast|ruin|castle|crypt/i.test(id))return 'stone';
    if(/river|swamp|bog/i.test(id))return 'mud';
    if(/village|post|camp/i.test(id))return 'dirt';
    if(/tree|wolf|forest/i.test(id))return 'leaves';
    return arena?.procedural?'grass':'dirt';
}
var COMBAT_FOUNDATION_CUES=[
    {event:'dash',art:'landing',anchor:'ground',surfaces:['grass','leaves','dirt','mud'],size:20,opacity:.48,duration:145,depth:8.2,interval:155},
    {event:'transfer',kind:'rejoin',art:'landing',anchor:'ground',surfaces:['leaves','dirt','mud'],size:13,opacity:.32,duration:130,depth:8.2,interval:160},
];
var CombatVisualTrack=class{
    constructor(scene,sim,definitions){
        this.scene=scene;this.sim=sim;this.entries=[];this.layers=new Map();this.last=new Map();
        const off=[];
        for(const def of definitions){
            off.push(sim.bus.on(def.event,event=>this.start(def,event)));
            if(def.stopEvent)off.push(sim.bus.on(def.stopEvent,event=>{
                const id=event.attackerId??event.unitId;
                this.entries=this.entries.filter(entry=>entry.def!==def||(id!=null&&entry.id!==id));
            }));
        }
        scene.events.once('shutdown',()=>{off.forEach(remove=>remove());this.entries.length=0;this.last.clear();});
    }
    start(def,event){
        if(this.entries.length>=24||!Number.isFinite(event.x)||!Number.isFinite(event.y))return;
        if(def.classId&&event.classId!==def.classId)return;
        if(def.kind&&event.kind!==def.kind)return;
        if(def.surfaces&&!def.surfaces.includes(worldSurfaceAt(this.sim.arena,event.x,event.y)))return;
        if(!this.scene.textures.exists(vfxFrame(def.art,0)))return;
        const now=this.scene.time.now;
        if(now-(this.last.get(def)??-Infinity)<(def.interval??0))return;
        this.last.set(def,now);
        const angle=event.angle??event.heading??(Number.isFinite(event.tx)&&Number.isFinite(event.ty)?Math.atan2(event.ty-event.y,event.tx-event.x):0);
        const id=event.attackerId??event.unitId;
        const follow=def.follow==='target'?this.sim.enemies.list.find(unit=>unit.id===event.enemyId):
            def.follow==='source'?(event.leaderHit||id==='leader'?this.sim.squad.leader:this.sim.squad.aliveUnits().find(unit=>unit.id===id)):null;
        let art=this.layers.get(def.depth??13);
        if(!art){art=new CombatArtPool(this.scene,24,def.depth??13);this.layers.set(def.depth??13,art);}
        this.entries.push({def,art,angle,follow,id,x:event.x,y:event.y,started:now});
    }
    draw(){
        const now=this.scene.time.now;
        for(const pool of this.layers.values())pool.begin();
        this.entries=this.entries.filter(entry=>{
            const {def,art,angle,follow,x,y,started}=entry;
            const clip=VFX_CLIPS[def.art],ends=clip?.ends;
            const fixedRate=def.fps>0&&ends?.length;
            const duration=def.duration??(fixedRate?ends.length*1000/def.fps:clip?.ms??240);
            const age=now-started;
            if(age>=(def.loop?def.lifetime??duration:duration)||follow?.dead)return false;
            const px=follow?.x??x,py=follow?.y??y;
            const point=def.anchor==='contact'?vfxContactAnchor(def.classId,px,py,angle):
                {x:px,y:def.anchor==='ground'?vfxGroundY(py):py};
            const progress=(age%duration)/duration;
            const index=fixedRate?Math.min(ends.length-1,Math.floor(progress*ends.length)):0;
            const phase=fixedRate?((ends[index-1]??0)+ends[index])/2:progress;
            art.stamp(def.art,point.x,point.y,def.anchor==='ground'?0:angle,def.size??20,def.size??20,
                (def.opacity??1)*(def.loop?1:1-progress*.58),phase);
            return true;
        });
        for(const pool of this.layers.values())pool.end();
    }
};
