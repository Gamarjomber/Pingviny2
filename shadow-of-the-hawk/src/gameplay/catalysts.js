// RC36: shared, finite enemy states and terminal, spatially bounded finishers.
// No secondary hit can prepare or activate a catalyst; one proc per attacker/0.75s.
var CATALYST_SETUP = Object.freeze({knight:'stagger',warrior:'fracture',swordsman:'wound',rogue:'exposed',archer:'pin',mage:'heat'});
var CATALYST_FINISH = Object.freeze({
    warrior:[['heat','fireBurst']], rogue:[['stagger','execution'],['wound','execution']],
    gunner:[['fracture','piercingShock'],['exposed','piercingShock']],
    swordsman:[['pin','deepCut'],['stagger','deepCut']],
    knight:[['exposed','shieldWave']], archer:[['wound','bindingVolley']],
    mage:[['pin','flashover']]
});
var CatalystSystem = class {
    constructor(combat){this.combat=combat;this.enemies=combat.enemies;this.skills=combat.skills;this.ready=new Map;}
    clear(){this.ready.clear();for(const e of this.enemies.list){delete e.catalysts;delete e.comboReady;}}
    state(e,key){const s=e.catalysts?.[key];return s&&s.until>this.enemies.clock?s:null;}
    prepare(e,key,a){if(!e.dead&&a?.id!=null)(e.catalysts??={})[key]={id:a.id,detached:!!a.detached,until:this.enemies.clock+3};}
    pick(e,a){if(!LEGACY_COMBAT.catalysts)return null;for(const [key,kind] of CATALYST_FINISH[a.classId]??[]){const s=this.state(e,key);if(s&&s.id!==a.id)return {key,kind,setup:s};}return null;}
    fireField(e,a){if(a.classId!=='swordsman')return null;return this.skills.fields.find(f=>f.kind==='fire'&&f.life>0&&f.owner!==a.id&&this.skills.fieldOwner(f)&&Math.hypot(e.x-f.x,e.y-f.y)<=f.r&&this.enemies.lineClear(e.x,e.y,f.x,f.y));}
    hit(e,a,source){
        if(!LEGACY_COMBAT.catalysts)return;
        if(!a?.classId||a.id==null||!['melee','ranged','classSkill','sweep','leaderArt'].includes(source))return;
        const now=this.enemies.clock;
        if(now>=(e.comboReady??0)&&now>=(this.ready.get(a.id)??0)){
            let c=this.pick(e,a);const field=!c&&this.fireField(e,a);
            if(field)c={key:null,kind:'fireCross',setup:{id:field.owner,detached:true}};
            if(c && this.resolve(e,a,c)){
                if(c.key)delete e.catalysts[c.key];e.comboReady=now+1.5;this.ready.set(a.id,now+.75);
            }
        }
        const key=CATALYST_SETUP[a.classId];if(key)this.prepare(e,key,a);
    }
    resolve(e,a,c){
        const hero=[this.combat.squad.leader,...this.combat.squad.aliveUnits()].find(u=>u.id===a.id&&u.classId===a.classId);
        const advanced=masteryRank(hero)>=3;
        const x=e.x,y=e.y,near=(r,n)=>this.combat.nearestEnemies(x,y,r*(advanced?1.10:1),n+1+(advanced?1:0)).filter(t=>t!==e).slice(0,n+(advanced?1:0));
        const affected=new Set;
        const hit=(t,damage,kick=0)=>{if(t.dead)return;this.enemies.hurt(t,damage,x,y,kick,'catalyst');affected.add(t);};
        const control=(t,mult,time,interrupt=false,kick=0)=>{if(this.skills.control(t,mult,time,interrupt,kick,{x,y}))affected.add(t);};
        let fx='impact',r=24;
        switch(c.kind){
            case 'fireBurst': fx='fire';r=26;for(const t of near(r,7)){hit(t,12,32);if(!t.dead){control(t,.65,.7);this.enemies.burn(t);}}break;
            case 'execution': fx='shadow';r=18;hit(e,12);for(const t of near(r,5))control(t,.45,.9);break;
            case 'piercingShock': {fx='pierce';r=42;const dx=e.x-a.x,dy=e.y-a.y,d=Math.hypot(dx,dy)||1,nx=dx/d,ny=dy/d;
                for(const t of near(r,16).filter(t=>{const px=t.x-x,py=t.y-y;return px*nx+py*ny>0&&Math.abs(px*ny-py*nx)<=9;}).slice(0,5)){hit(t,10,35);if(!t.dead)control(t,.55,.75);}break;}
            case 'deepCut': fx='cross';r=18;hit(e,8);for(const t of near(r,5)){hit(t,6);if(!t.dead)control(t,.6,.8,true);}break;
            case 'shieldWave': fx='impact';r=26;for(const t of near(r,6))control(t,.45,.85,true,65);break;
            case 'bindingVolley': fx='snare';r=24;for(const t of near(r,6))control(t,.4,1.1);break;
            case 'flashover': fx='fire';r=24;for(const t of near(r,6)){hit(t,8);if(!t.dead){control(t,.6,.9);this.enemies.burn(t);}}break;
            case 'fireCross': fx='cross';r=22;for(const t of near(r,6)){hit(t,9);if(!t.dead)control(t,.6,.7);}break;
        }
        const count=affected.size;if(!count)return;
        const color=['fireBurst','flashover','fireCross'].includes(c.kind)?'mage':a.classId;
        const tx=fx==='pierce'?x+(x-a.x)/(Math.hypot(x-a.x,y-a.y)||1)*r:x,ty=fx==='pierce'?y+(y-a.y)/(Math.hypot(x-a.x,y-a.y)||1)*r:y;
        this.skills.fx({classId:color},fx,x,y,r,tx,ty,.38);
        this.combat.bus.emit('catalyst',{kind:c.kind,x,y,count,attackerId:a.id,setupId:c.setup.id,detached:!!(a.detached||c.setup.detached)});
        return true;
    }
};
