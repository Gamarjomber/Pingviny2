var EnemyView = class {
    sim;
    g;
    /** @type {any[]} слід великої кулі */
    shotTrail = [];
    art;
    missileArt;
    fieldsArt;
    xpArt;
    xpSprites;
    ambientArt;
    /** @type {any} */
    scene;
    xpClock = 0;
    constructor(scene, sim) {
        this.sim = sim;
        this.scene = scene;
        this.g = scene.add.graphics().setDepth(12);
        this.cues=new CombatVisualTrack(scene,sim,COMBAT_FOUNDATION_CUES);
        this.xpArt = scene.add.graphics().setDepth(8.0);
        this.xpSprites = new CombatArtPool(scene,512,8.05);
        this.ambientArt = new CombatArtPool(scene,16,8.1);
        this.art = new CombatArtPool(scene, 192);
        this.fieldsArt = new CombatArtPool(scene, 96, 8.7);
        this.missileArt = new CombatArtPool(scene, 512, 14);
    }
    draw() {
        let e = this.g;
        e.clear();
        this.art.begin();
        this.fieldsArt.begin();
        drawFormationSkills(e, this.sim.combat.skills,this.art,this.fieldsArt);
        drawPerkEffects(e, this.sim.perks, this.fieldsArt, this.art);
        drawLeaderArts(e, this.sim.warrior, this.fieldsArt, this.art);
        drawClassPassives(e, this.sim.passives, this.fieldsArt);
        this.drawCommand();
        this.drawPath();
        this.fieldsArt.end();
        this.drawWarriorStrikes();
        this.art.end();
        this.drawProjectiles();
        this.drawExperience();
        this.cues.draw();
        this.drawAmbient();
    }
    drawExperience() {
        const g=this.xpArt;g.clear();this.xpSprites.begin();this.xpClock=this.scene.time.now/1000;
        for(const o of this.sim.mastery.orbs){
            if(!this.art.inView(o.x,o.y,8))continue;
            // RC37.90: кульки в стилі Minecraft (номінал = розмір), переливаються й підстрибують.
            const orb=xpOrbTexture(o.value,this.xpClock,o.phase??((o.x*.013+o.y*.007)%1)),size=XP_ORB_DISPLAY[orb.tier],bob=Math.sin(this.xpClock*4+(o.phase??0)*6)*1.2;
            if(this.scene.textures.exists(orb.key)){if(!this.xpSprites.stampTexture(orb.key,o.x,o.y-2+bob,0,size,size,1))continue;}
            else if(!this.xpSprites.stamp('xp',o.x,o.y,0,8,8,.95))g.fillStyle(0x50cbe5,1).fillCircle(o.x,o.y,2.4);
        }
        this.xpSprites.end();
    }
    drawAmbient() {
        this.ambientArt.begin();
        const zones=this.sim.arena?.zones??[];
        for(const z of zones)if(!z.pack&&(z.id==='village'||z.id==='abandonedPost')){
            this.ambientArt.stamp('campfire',z.x+32,z.y-24,0,20,24,.9);
            this.ambientArt.stamp('embers',z.x+32,z.y-39,0,14,16,.5);
        }
        this.ambientArt.end();
    }
    drawCommand() {
        const e = this.g;
        const command=this.sim.warrior.commandArt,h=this.sim.squad.leader;
        if(command?.cls==='rogue'){
            this.art.stampTexture(hairTexture(this.art.scene,'spr_rogue_0',command.owner?.hairColorId??this.sim.squad.leader.hairColorId),command.x,command.y,0,20,20,.42);
            this.art.stamp('shadow',command.x,command.y+4,0,25,17,.32);
        }else if(command?.cls==='gunner'){
            // Exact line-of-sight aiming aid, not decorative VFX.
            const nx=Math.cos(command.angle),ny=Math.sin(command.angle);let range=190;
            for(let d=4;d<=190;d+=4)if(!this.sim.enemies.lineClear(h.x,h.y,h.x+nx*d,h.y+ny*d)){range=d-4;break;}
            const origin=vfxContactAnchor('gunner',h.x,h.y,command.angle);this.art.stamp('bullet_impact',origin.x,origin.y,command.angle,24,20,.85,Math.min(.22,command.charge*.35));
        }else if(command?.cls==='priest'){
            this.fieldsArt.stamp('field_holy',h.x,vfxGroundY(h.y),0,180,108,.85);
        }else if(command?.cls==='bard'){
            const living = this.sim.squad.aliveUnits();
            for (const unit of command.eligible) {
                if (!command.used.has(unit) && unit.hp > 0 && unit.mode !== 'down' && living.includes(unit)) {
                    this.art.stamp('song_buff', unit.x, unit.y - 10, 0, 12, 7, .75);
                }
            }
        }
    }
    drawPath() {
        const e = this.g;
        const art=this.sim.warrior.pathArt;
        // Samurai's path is invisible until the actual double cut; no debug rope.
        for(const p of this.sim.warrior.pathEffects){
            const fade=Math.min(1,p.life*2);
            if(p.art.cls==='archer')this.fieldsArt.stamp('field_trap',p.x,vfxGroundY(p.y),0,38,28,fade*.95);
            else this.fieldsArt.stamp('field_fire',p.x,vfxGroundY(p.y),0,p.art.def.r*2.1,p.art.def.r*1.45,fade*.95);
        }
    }
    drawWarriorStrikes() {
        for(const fx of this.sim.warrior.sweeps){
            const progress=clamp(1-fx.life/.24,0,1);
            this.art.stamp('cleave',fx.x+Math.cos(fx.dir)*fx.range*.48,fx.y+Math.sin(fx.dir)*fx.range*.48-3,fx.dir,Math.min(52,fx.range*1.05),Math.min(64,fx.range*1.6),.94,vfxPresentationPhase('cleave',progress));
        }
        for(const w of this.sim.warrior.waves){
            const progress=clamp(w.traveled/w.range,0,.99),width=w.length*(1-Math.cos(WAVE_ARC))+w.halfWidth*2,height=2*(w.length*Math.sin(WAVE_ARC)+w.halfWidth);
            const offset=(width/2-w.halfWidth);
            this.art.stamp('cleave',w.x-Math.cos(w.dir)*offset,w.y-Math.sin(w.dir)*offset,w.dir,width,height,.85,progress);
        }
    }
    drawProjectiles() {
        this.missileArt.begin();
        // Слід великої кулі (ЗЛ мушкетерки): швидко розсіюється.
        const now=this.missileArt.scene.time.now;this.shotTrail=(this.shotTrail??[]).filter(p=>now-p.born<220);
        for(let i=1;i<this.shotTrail.length;i++){const a=this.shotTrail[i-1],b=this.shotTrail[i];if(Math.hypot(b.x-a.x,b.y-a.y)>60)continue;const k=1-(now-a.born)/220;this.g.lineStyle(a.w*k*1.8,0xffc87a,.18*k).lineBetween(a.x,a.y,b.x,b.y);this.g.lineStyle(Math.max(.5,a.w*k*.6),0xfff4dc,.6*k).lineBetween(a.x,a.y,b.x,b.y);}
        for (const projectile of this.sim.combat.projectiles) {
            const magnitude = Math.hypot(projectile.vx, projectile.vy) || 1;
            const dx = projectile.vx / magnitude, dy = projectile.vy / magnitude;
            let {x, y, visual} = projectile;
            // Молот паладина малює rendering/perk-effects.js (обертовий силует).
            if (visual === 'hammer' || visual === 'axe') continue;   // малюють perk-effects.js
            // Do not render flight inside the firing character. The simulation still owns collisions.
            if(projectile.origin&&projectile.sourceClass){
                const traveled=Math.hypot(x-projectile.origin.x,y-projectile.origin.y);
                const muzzle=vfxContactAnchor(projectile.sourceClass,projectile.origin.x,projectile.origin.y,Math.atan2(dy,dx));
                const launch=Math.hypot(muzzle.x-projectile.origin.x,muzzle.y-projectile.origin.y);
                // Converge from the visible weapon to the authoritative flight path.
                const blend=clamp(1-traveled/Math.max(1,launch*1.5),0,1);
                if(traveled<launch*.45)continue;
                x+=(muzzle.x-projectile.origin.x-dx*launch)*blend;
                y+=(muzzle.y-projectile.origin.y-dy*launch)*blend;
            }
            let key = 'orb';
            if (visual === 'arrow') key = projectile.infused ? 'fire_arrow' : 'arrow';
            else if (visual === 'bullet') key = 'fire_bullet';   // постріл мушкетерки — вогняна куля
            else if (visual === 'note') key = 'sound';
            else if (visual === 'holy') key = 'holy_bolt';
            const textures = this.missileArt.scene.textures;
            if (!this.missileArt.inView(x, y, 32) || !textures.exists('vfx_' + key)) continue;
            const size = visual === 'arrow' ? 27 : visual === 'bullet' ? 30 : visual==='fire'?34:visual==='note'?32:22;
            const height=visual==='fire'?19:visual==='bullet'?8:visual==='arrow'?10:visual==='note'?20:14;
            // The projectile's leading pivot follows its actual collision coordinate.
            const sc=projectile.scale??1;
            this.missileArt.stamp(key,x,y,Math.atan2(dy,dx),size*sc,height*sc,.95);
            if(projectile.trail)this.shotTrail.push({x,y,born:this.missileArt.scene.time.now,w:height*sc*.7});
        }
        this.missileArt.end();
    }
};
// Weapon silhouettes and contact durations are presentation only. All damage has already resolved.
const CONTACT_FEEL={
    edge:{flash:.038,recovery:.102,lean:9,slide:2.6,hold:0,color:0xffe6cc,art:'hit',size:15},
    blunt:{flash:.056,recovery:.18,lean:14,slide:4,hold:.065,color:0xffc299,art:'hit',size:23},
    shot:{flash:.040,recovery:.131,lean:9,slide:3.2,hold:.047,color:0xffdda8,art:'bullet_impact',size:18},
    spell:{flash:.050,recovery:.14,lean:5,slide:1.55,hold:.040,color:0xd9c8ef,art:'control',size:20},
};
function contactFamily(event){
    if(event.classId==='gunner')return CONTACT_FEEL.shot;
    if(['mage','priest','bard'].includes(event.classId))return CONTACT_FEEL.spell;
    if(event.classId==='knight'||event.source==='sweep'||event.source==='leaderArt'||event.classId==='warrior')return CONTACT_FEEL.blunt;
    return CONTACT_FEEL.edge;
}
function isWeaponContact(event){
    return ['melee','ranged','classSkill','sweep','leaderArt'].includes(event.source);
}
// Ground marks sit beneath characters. The dark keyline preserves the silhouette
// of the warning on both lit stone and forest soil.
function threatArea(ink,outline,fill,accent){
    const path=points=>{
        ink.beginPath();ink.moveTo(points[0].x,points[0].y);
        for(const point of points.slice(1))ink.lineTo(point.x,point.y);
        ink.closePath();
    };
    if(fill.length){path(fill);ink.fillStyle(accent,.24).fillPath();}
    path(outline);
    ink.lineStyle(1.7,0x211710,.84).strokePath();
    ink.lineStyle(.65,accent,.95).strokePath();
}
function threatArc(x,y,angle,arc,radius,blocked=null){
    const full=arc>=Math.PI,points=full?[]:[{x,y}],steps=full?40:Math.max(8,Math.ceil(arc*12));
    for(let i=0;i<=(full?steps-1:steps);i++){
        const a=angle-arc+2*arc*i/steps,dx=Math.cos(a),dy=Math.sin(a);
        const r=blocked?blocked(dx,dy,radius):radius;
        points.push({x:x+dx*r,y:y+dy*r});
    }
    return points;
}
function threatLane(x,y,dx,dy,length,radius,projectile){
    const points=[];
    for(let i=0;i<=8;i++){
        const a=Math.PI/2+Math.PI*i/8;
        if(!projectile&&i>0&&i<8)continue;
        points.push({x:x+radius*(dx*Math.cos(a)-dy*Math.sin(a)),y:y+radius*(dy*Math.cos(a)+dx*Math.sin(a))});
    }
    for(let i=0;i<=8;i++){
        const a=-Math.PI/2+Math.PI*i/8;
        points.push({x:x+dx*length+radius*(dx*Math.cos(a)-dy*Math.sin(a)),
                     y:y+dy*length+radius*(dy*Math.cos(a)+dx*Math.sin(a))});
    }
    return points;
}
function drawEnemyThreat(ink,enemies,m,def){
    if(m.state!=='windup'||!def.lunge||m.returningHome||m.dropLeft>0)return;
    const attack=m.bossAttack,windup=attack?.windup??def.lunge.windup;
    const progress=clamp(m.stateTime/windup,0,1);
    const accent=0xd4916f,{x,y,dirx:dx,diry:dy}=m;
    const cfg=enemies.squad.cfg,heroRadius=Math.max(cfg.leaderRadius,cfg.unitRadius);
    if(attack&&attack.kind!=='charge'){
        const radius=attack.range+heroRadius,angle=Math.atan2(dy,dx);
        const clip=(rx,ry,r)=>{
            if(enemies.lineClear(x,y,x+rx*r,y+ry*r))return r;
            let near=0,far=r;
            for(let i=0;i<5;i++){
                const middle=(near+far)/2;
                if(enemies.lineClear(x,y,x+rx*middle,y+ry*middle))near=middle;
                else far=middle;
            }
            return near;
        };
        const area=threatArc(x,y,angle,attack.arc,radius,clip);
        const fill=progress>0?area.map(point=>({
            x:x+(point.x-x)*Math.sqrt(progress),y:y+(point.y-y)*Math.sqrt(progress)
        })):[];
        threatArea(ink,area,fill,accent);
        return;
    }
    const projectile=!!def.ranged;
    const speed=def.ranged?.speed??attack?.speed??enemies.chaseSpeed(m,def)*def.lunge.speedMult;
    const duration=projectile?1-FIXED_DT:attack?.duration??def.lunge.duration;
    const slowed=projectile?0:clamp(m.slowTime-(windup-m.stateTime),0,duration);
    let length=speed*(duration-slowed*(1-(m.slowMult??1)));
    const clearance=projectile?1:def.radius;
    const solids=solidsAlongSegment(enemies.world.solids,x,y,x+dx*length,y+dy*length,clearance);
    if(solids.length){
        for(let distance=0;distance<=length;distance+=Math.min(3,clearance)){
            if(solidContact(solids,x+dx*distance,y+dy*distance,clearance)){
                length=Math.max(0,distance-Math.min(3,clearance));break;
            }
        }
    }
    if(length<=0)return;
    const radius=heroRadius+(projectile?1.5:def.radius);
    const lane=distance=>threatLane(x,y,dx,dy,distance,radius,projectile);
    threatArea(ink,lane(length),progress>0?lane(progress*length):[],accent);
}
var CombatView = class {
    scene;
    sim;
    images = new Map;
    tele;
    shadow;
    bossTele;
    statusArt;
    constructor(e, t) {
        this.scene = e;
        this.sim = t;
        this.tele = e.add.graphics().setDepth(9);
        this.bossTele=e.add.graphics().setDepth(7.72);
        this.shadow = e.add.graphics().setDepth(7.7);
        this.statusArt = new CombatArtPool(e,640,11.5);
        this.contacts=new Map();
        const off=t.bus.on('damage',hit=>{
            if(hit.kind!=='enemy'||!isWeaponContact(hit)||hit.enemyId==null)return;
            const now=t.enemies.clock,previous=this.contacts.get(hit.enemyId);
            const target=t.enemies.list.find(unit=>unit.id===hit.enemyId);
            if(!target)return;
            const style=contactFamily(hit), def=ENEMY_DEFS[hit.enemyDefId];
            const mass=def?.bossTier?.34:clamp((def?.knockResist??1)*10/Math.max(8,def?.radius??10),.28,1);
            const significant=hit.crit||hit.lethal||style.hold>=.047||hit.source==='leaderArt';
            const held=significant&&now-(previous?.lastHold??-Infinity)>=.13;
            this.contacts.set(hit.enemyId,{
                style,mass,at:now,lastHold:held?now:previous?.lastHold,
                hold:held?Math.min(.072,Math.max(style.hold,hit.crit?.058:0)*(.68+.32*mass)):0,
                dx:hit.impactX??0,dy:hit.impactY??0,anim:target.anim,state:target.state,stateTime:target.stateTime,moving:target.moving,
            });
        });
        e.events.once('shutdown',off);
    }
    draw() {
        let e = new Set;
        this.tele.clear();
        this.bossTele.clear();
        this.shadow.clear();
        this.statusArt.begin();
        const view = this.scene.cameras.main.worldView;
        const cfg=this.sim.squad.cfg;
        const fieldReach=Math.max(cfg.leaderRadius,cfg.unitRadius)*.5;
        for(const field of this.sim.enemies.fields??[]){
            if(field.done||field.t>=field.delay)continue;
            const radius=field.r+fieldReach;
            if(field.x<view.x-radius||field.x>view.right+radius||field.y<view.y-radius||field.y>view.bottom+radius)continue;
            const progress=clamp(field.t/field.delay,0,1);
            const circle=r=>threatArc(field.x,field.y,0,Math.PI,r);
            threatArea(this.bossTele,circle(radius),progress>0?circle(radius*Math.sqrt(progress)):[],0xb9a0bb);
        }
        const clock=this.sim.enemies.clock;
        for(const [id,hit] of this.contacts)if(clock-hit.at>hit.style.recovery)this.contacts.delete(id);
        for (let t of [...this.sim.enemies.list.filter(m=>!m.dead),...this.sim.enemies.corpses]) {
            const corpse=t.age!==undefined, hit=this.contacts.get(t.id);
            const age=hit?Math.max(0,clock-hit.at):Infinity;
            const frameState=hit&&age<hit.hold?hit:t;
            const deathProgress=corpse?Math.min(1,t.age/t.duration):0;
            const fade=corpse?Math.min(1,(1-deathProgress)/.24):1;
            e.add(t.id);
            let n = this.images.get(t.id);
            const def = ENEMY_DEFS[t.defId];
            const visual = forestEnemyVisuals[t.defId];
            const reach=t.state==='windup'&&def.lunge
                ?Math.max(def.ranged?.speed??0,t.bossAttack?.range??0,
                    (t.bossAttack?.speed??def.speed*def.lunge.speedMult)*def.lunge.duration)+def.radius+Math.max(cfg.leaderRadius,cfg.unitRadius)
                :0;
            const margin = Math.max(48,(visual?.height??0)*1.5,reach);
            if (t.x < view.x-margin || t.x > view.right+margin || t.y < view.y-margin || t.y > view.bottom+margin) {
                if (n?.visible) n.setVisible(false);
                continue;
            }
            const flying=def.sprite==='eagle';
            drawGroundShadow(this.shadow,t.x,t.y+(flying?11:Math.max(3,def.radius*.6)),def.radius*(flying?2.5:2.15),def.radius*.72,(flying?.78:1)*fade*(this.scene.worldLabGrade?.contact??1));
            if (!n) {
                let e = ENEMY_DEFS[t.defId]?.sprite;
                n = e && countSpriteFrames(this.scene, e) > 0 ? this.scene.add.image(0, 0, spriteTextureKey(e, 0)) : this.scene.add.image(0, 0, `enemy_${t.defId}`, 0);
                n.setData(`sprite`, e ?? null);
                this.images.set(t.id, n);
            }
            if (!n.visible) n.setVisible(true);
            let r = n.getData(`sprite`);
            if (r && n.texture.key.startsWith(`spr_`)) {
                let e = countSpriteFrames(this.scene, r);
                const preparing=frameState.state==='windup'||frameState.state==='cast';
                const clip=r+`_attack`, attacking=countSpriteFrames(this.scene,clip)>0 && (preparing||[`lunge`,`recover`,`recoil`].includes(frameState.state));
                const preparation=t.bossAttack?.windup??def.lunge?.windup??def.edgeCaster?.castTime??.3;
                const af=preparing?(frameState.stateTime<preparation*.5?0:1):frameState.state===`lunge`?2:3;
                let key = attacking?spriteTextureKey(clip,af):spriteTextureKey(r, Math.floor(frameState.anim * 7) % e);
                // Чаклун: каст — кадри за прогресом касту; стоїть — idle; іде — хода.
                if(def.edgeCaster){
                    const cast=countSpriteFrames(this.scene,r+`_cast`),idle=countSpriteFrames(this.scene,r+`_idle`);
                    if(frameState.state===`cast`&&cast>0)key=spriteTextureKey(r+`_cast`,Math.min(cast-1,Math.floor(frameState.stateTime/def.edgeCaster.castTime*cast)));
                    else if(!frameState.moving&&idle>0)key=spriteTextureKey(r+`_idle`,Math.floor(frameState.anim*8)%idle);
                    else key=spriteTextureKey(r,Math.floor(frameState.anim*10)%e);
                }
                if (n.texture.key !== key) n.setTexture(key);
            }
            else {
                const frame = Math.floor(frameState.anim * 7) % 2;
                if (n.frame.name !== frame) n.setFrame(frame);
            }
            const x = Math.round(t.x), y = Math.round(t.y-(t.dropLeft??0)*70), flip = t.faceX < 0, depth = this.sim.arena.pack ? arenaSortDepth(this.sim.arena, t.y) : 8 + t.y / 1e5;
            const scale=visual?visual.scale * rosterVisual.scale/1.4:1;
            if (visual) n.setOrigin(flip?1-visual.ox:visual.ox,visual.oy);
            const fall=corpse?Math.min(1,deathProgress*2.5):0;
            n.setScale(scale*(t.visualScale??1));
            // Preserve the original pixels and proportions. Only the terminal fallen pose is rotated.
            const fallen=corpse&&fall>=.7&&!def.bossTier&&!flying;
            const style=hit?.style, slide=hit?Math.pow(1-clamp(age/style.recovery,0,1),2)*hit.mass:0;
            const settle=hit?Math.sin(Math.PI*Math.min(1,(age+.022)/style.recovery))*slide:0;
            n.setAngle(fallen?t.fallDir*90:(hit?.dx??0)*(style?.lean??0)*settle);
            n.setAlpha(fade);
            const rx=x+(hit?.dx??0)*(style?.slide??0)*slide,ry=y+(hit?.dy??0)*(style?.slide??0)*slide;
            n.setPosition(rx,ry).setFlipX(flip).setDepth(corpse?7.85+t.y/1e5:depth);
            const fill=!!style&&age<style.flash;
            const tint=fill?style.color:corpse?0:(t.samuraiMarkUntil??0)>clock?0xff5050:worldActorTint(this.scene,t.x,t.y)??0;
            if(n.__enemyTint!==tint||n.__enemyFill!==fill){
                n.tintMode=fill?PhaserEngine.TintModes.FILL:PhaserEngine.TintModes.MULTIPLY;
                if(tint)n.setTint(tint);else n.clearTint();
                n.__enemyTint=tint;n.__enemyFill=fill;
            }
            if(corpse){if(fallen)n.setOrigin(.5,.5);continue;}
            const iconY=t.y-Math.max(12,(visual?.height??24)*.5);
            if(t.elite||def.bossTier){
                const y=iconY-8,g=this.tele,r=def.bossTier?3.5:2.5;
                const insignia=[{x,y:y-r},{x:x+r,y},{x,y:y+r},{x:x-r,y}];
                g.fillStyle(0x231e19,.94).fillPoints(insignia,true);
                g.lineStyle(.85,0xc7af83,.95).strokePoints(insignia,true);
            }
            const key=Object.keys(t.catalysts??{}).find(k=>t.catalysts[k].until>clock);
            if(key){
                const stagger=key==='stagger';
                this.statusArt.stamp(stagger?'stun':key,t.x+4,iconY,0,9,8,.9,stagger?(clock*2+t.id*.13)%1:null);
            }
            if((t.markUntil??0)>clock)this.statusArt.stamp('exposed',t.x-5,iconY-1,0,8,8,.9);
            if((t.leaderVulnUntil??0)>clock)this.statusArt.stamp('fracture',t.x+6,iconY-1,0,8,8,.9);
            // Мітка мушкетерки: червоний приціл.
            if(t.gunMark){const r=def.radius+4,p=.5+.5*Math.sin(clock*6+t.id);this.tele.lineStyle(1.2,0xff3b3b,.65+.3*p).strokeCircle(t.x,t.y,r).lineBetween(t.x-r-3,t.y,t.x-r+3,t.y).lineBetween(t.x+r-3,t.y,t.x+r+3,t.y).lineBetween(t.x,t.y-r-3,t.x,t.y-r+3).lineBetween(t.x,t.y+r-3,t.x,t.y+r+3);}
            if((t.burnUntil??0)>clock&&key!=='heat')this.statusArt.stamp('heat',t.x-def.radius*.45,t.y-4,0,9,10,.88);
            if(t.slowTime>0&&key!=='pin')this.statusArt.stamp('pin',t.x+def.radius*.44,t.y+4,0,9,6,.72);
            drawEnemyThreat(this.bossTele,this.sim.enemies,t,def);
        }
        for(const m of this.sim.enemies.missiles){if(m.spear){const a=Math.atan2(m.vy,m.vx);this.statusArt.stamp('spear',m.x,m.y,a,17,6,.95);}else{this.statusArt.stamp('bullet',m.x,m.y,Math.atan2(m.vy,m.vx),9,4,.9);}}
        this.statusArt.end();
        for (let [t, n] of this.images)
            e.has(t) || (n.destroy(), this.images.delete(t));
    }
    clear() {
        this.statusArt.begin();this.statusArt.end();
        this.shadow.clear();this.tele.clear();this.bossTele.clear();
        for (let e of this.images.values())
            e.destroy();
        this.images.clear();
    }
};
// Цифри шкоди від крита — червоні.
// Прямі удари: цифри ділять канал обмеження «hit»; решта джерел — проки, їхні цифри вище на PROC_TEXT_RISE.
var DIRECT_HIT_SOURCES = new Set([`melee`,`ranged`,`sweep`,`classSkill`,`leaderArt`,`other`]);
var PROC_TEXT_RISE = 9;
var HEAL_TEXT_FLUSH_MS = 450;
var CRIT_DAMAGE_TEXT_COLOR = `#ff2a2a`;
const combatNumberFormat=new Intl.NumberFormat(GAME_NUMBER_LOCALE,{maximumFractionDigits:1,useGrouping:false});
function heroHitAccent(hit){
    return clamp((hit.amount/Math.max(1,hit.maxHp??100)-.035)*4,.08,1);
}
var COMBAT_TEXT_STYLE = {
    fontFamily: `monospace`, fontSize: `9px`, stroke: `#120d1a`, strokeThickness: 2
};
function spawnHitParticles(e, t, n) {
    const eScene=e;
    let active = 0;
    const reserve = () => { if (active >= 120)
        return false; active++; return true; };
    const release = obj => { active = Math.max(0, active - 1); obj.destroy(); };
    let hitActive=0,numberActive=0;
    const recentEnemyText=new Map(),recentFlash=new Map();
    const bucket=(map,x,y,ms,channel='generic')=>{
        const now=e.time.now,key=channel+':'+Math.floor(x/18)+':'+Math.floor(y/18);
        if((map.get(key)??-Infinity)>now-ms)return false;
        if(map.size>=256)map.clear();map.set(key,now);return true;
    };
    const flash=(key,x,y,size,ms,angle=0,alpha=.85,flipX=false,contact=false)=>{
        if(hitActive>=48 || !e.textures.exists('vfx_'+key+'_0') || !reserve())return;
        hitActive++;
        const clip=VFX_CLIPS[key],start=contact?(clip?.peak??.18):clip?.smooth?0:(['hit','control','cleave','holy','crit','dagger','quickdraw','shield'].includes(key)?.14:0);
        if(clip?.smooth&&!contact){ms=Math.min(1100,Math.max(ms,clip.ms*.60));alpha=1;}
        const v=e.cameras?.main?.worldView;if(v?.width>0&&(x<v.x-size||x>v.right+size||y<v.y-size||y>v.bottom+size)){hitActive--;active--;return;}
        const img=applyVfxSprite(e.add.image(x,y,vfxFrame(key,clip?.smooth&&!contact?vfxPresentationPhase(key,0):start)).setDepth(13).setRotation(angle).setAlpha(alpha),key,size,size);
        if(flipX)img.setFlipX?.(true);
        img.setData('transientVfx',true);
        const phase={p:0};
        e.tweens.add({targets:phase,p:1,duration:ms,onUpdate:()=>{img.setTexture(vfxFrame(key,clip?.smooth&&!contact?vfxPresentationPhase(key,phase.p):start+phase.p*(1-start)));img.setAlpha(alpha*(contact?1-phase.p:clip?.smooth?1:(phase.p>.85?(1-phase.p)/.15:1)));if(clip?.smooth&&!img.texture._vfxLinear){img.texture.setFilter(0);img.texture._vfxLinear=true;}},onComplete:()=>{hitActive--;release(img);}});
    };
    let r = (x, y, color, startRadius, radius, ms) => {
        flash([6737151,9425407,16733559].includes(color)?'control':color===8257456?'holy':'hit',x,y,Math.min(84,radius*2),ms);
    }, i = (x,y,text,color,accent=0) => {
        // Keep room for critical and other high-priority feedback in crowded fights.
        if(numberActive>=(accent>=.7?42:32)||!reserve())return;
        numberActive++;
        const fontSize=9+Math.round(6*accent);
        const rise=15+7*accent;
        const node=e.add.text(x,y-9,text,{
            ...COMBAT_TEXT_STYLE,color,fontSize:fontSize+'px',fontStyle:accent>=.7?'bold':'normal',
        }).setOrigin(.5).setDepth(40).setScale(accent>0?.80:1);
        const duration=530+Math.round(90*accent);
        if(accent>0)e.tweens.add({
            targets:node,scale:1,duration:135,ease:'Back.easeOut',
        });
        e.tweens.add({targets:node,y:y-9-rise,duration,ease:'Sine.easeOut'});
        e.tweens.add({targets:node,alpha:0,delay:260,duration:duration-260,
            ease:'Quad.easeIn',onComplete:()=>{numberActive--;release(node);}});
    }, a = (x,y,color,count) => {
        if(bucket(recentFlash,x,y,90))flash('death',x,y,count>5?24:18,280,0,.7);
    }, o = (x,y,tx,ty,cls=null,style=null) => {
        const angle=Math.atan2(ty-y,tx-x);
        // Воїн — pixelfx: важкий півмісяць hawk_cleave, у стилі Шаленство — подвійний червоний розріз hawk_frenzy.
        const key=cls==='warrior'?(style==='frenzy'?'hawk_frenzy':'hawk_cleave'):({knight:'mace_smash',rogue:'rogue_slash',swordsman:'quickdraw'})[cls]??'cleave';
        const melee=meleeReachScale(cls),distance=Math.hypot(tx-x,ty-y),reach=Math.min(distance*.65,14*melee*vfxHeroScale());
        // Паладин: удар булавою об землю в точці цілі (mace_smash не крутиться — земля лишається пласкою, лише дзеркало вліво).
        if(cls==='knight'){
            flash('mace_smash',tx,ty+2*vfxHeroScale(),55*melee*vfxHeroScale(),300,0,1,Math.cos(angle)<0);
            return;
        }
        // Воїн — важкий півмісяць (cleave), самурай — довгий розріз іайдо (quickdraw), розбійниця — кинджал.
        const size=(cls==='rogue'?43:cls==='swordsman'?39:cls==='warrior'?(style==='frenzy'?44:54):39)*melee*vfxHeroScale();
        if(bucket(recentFlash,x,y,65,'swing'))flash(key,x+Math.cos(angle)*reach,y+Math.sin(angle)*reach-3*vfxHeroScale(),size,cls==='rogue'?150:cls==='warrior'?(style==='frenzy'?220:300):230,angle,cls==='warrior'?1:.95);
    };
    t.on(`abilityStart`, e => {
        // Skill-specific effects are emitted by the actual cast, not a generic activation overlay.
        if(e.classId==='rogue')flash('cast_rogue',e.x,e.y+4,36,420,0,.75);
    });
    // No generic dust / rejoin effect at ability expiry.
    t.on(`blocked`, e => {
        e.kind === `front` ? (i(e.x, e.y, tr("227"), `#66ccff`), flash('parry',e.x,e.y-3,16,160)) : Math.round(e.amount) >= 1 && i(e.x, e.y, `-${Math.round(e.amount)}`, `#8fd1ff`);
    });
    t.on(`bounce`, e => {
        flash('landing',e.x-e.nx*6,e.y-e.ny*6+5,19,190,0,.6);
    });
    // Deployment and rejoin feedback is local to the unit; no camera displacement.
    t.on(`holdExpired`, e => r(e.x, e.y, 7829367, 10, 40, 500));
    t.on(`dash`, e => flash("dash",e.x,e.y+4,24,150,e.heading??0,.63));
    t.on(`damage`, e => {
        const t=combatNumberFormat.format(e.amount);
        // Цифри проків (Надріз, Кат, ефекти бафів) мають свій канал обмеження і зсув угору, щоб не ховатися за цифрою удару, який їх викликав.
        const proc = e.kind === `enemy` && !DIRECT_HIT_SOURCES.has(e.source), textY = proc ? e.y - PROC_TEXT_RISE : e.y;
        // Нульові цифри (дрібні тіки) не показуємо.
        if(e.amount<.05)return;
        if(e.kind==='enemy'){
            const base=HERO_CLASSES[e.classId]?.attack.damage??Math.max(1,e.amount);
            const accent=e.crit?1:clamp((e.amount/Math.max(1,base)-.65)*.34,.1,.78);
            if(e.crit||e.crossfire||(!proc&&bucket(recentEnemyText,e.x,textY,60,String(e.enemyId??'hit'))))
                i(e.x,textY,e.crossfire?'✦ '+t:t,e.crit?CRIT_DAMAGE_TEXT_COLOR:e.crossfire?'#e7c789':'#fff3df',accent);
            if(isWeaponContact(e)&&bucket(recentFlash,e.x,e.y,65,'impact')){
                const style=contactFamily(e),dx=e.impactX??0,dy=e.impactY??0;
                const edge=Math.min(9,(ENEMY_DEFS[e.enemyDefId]?.radius??10)*.65);
                flash(style.art,e.x-dx*edge,e.y-dy*edge-5,style.size+(e.crit?5:0),style===CONTACT_FEEL.blunt?124:91,
                    Math.atan2(dy,dx),.96,false,true);
            }
        }else{
            i(e.x-12,e.y,'−'+t,'#ffb09c',heroHitAccent(e));
        }
    });
    // Лікування за тік (медитація, регенерація) дає дробові «+0»: накопичуємо на кота й показуємо, коли набереться хоча б 1, не частіше HEAL_TEXT_FLUSH_MS.
    const pendingHeal=new Map();
    t.on(`heal`, hit => {
        const key=hit.unitId??'?';
        const entry=pendingHeal.get(key)??{amount:0,at:-Infinity};
        entry.amount+=hit.amount;
        pendingHeal.set(key,entry);
        const now=eScene.time.now;
        if(entry.amount>=1&&(hit.amount>=1||now-entry.at>=HEAL_TEXT_FLUSH_MS)){
            const shown=Math.floor(entry.amount*10+1e-8)/10;
            entry.amount=Math.max(0,entry.amount-shown);
            entry.at=now;
            i(hit.x+12,hit.y,'+'+combatNumberFormat.format(shown),'#cde9a1',.24);
        }
    });
    t.on(`attack`, e => {
        // Вихор і Розлом воїна малюють власний арт (perk-effects.js) — без звичайного замаху поверх.
        if(e.kind==='melee'&&e.style!=='whirl'&&e.style!=='rupture')o(e.x,e.y,e.tx,e.ty,e.classId,e.style);
        else if(e.kind==='heal'){} // actual HP restoration owns the healing visual
        else if(e.kind==='projectile'&&e.classId==='gunner'&&!e.moving){const dir=Math.atan2(e.ty-e.y,e.tx-e.x),m=vfxContactAnchor('gunner',e.x,e.y,dir);flash('shot',m.x,m.y,24*vfxHeroScale(),140,dir,.86);}
    });
    t.on('projectileImpact', e=>{
        if(!bucket(recentFlash,e.x,e.y,65,'projectile'))return;
        const key=e.infused?'fire_impact':({fire:'fire_impact',arrow:'arrow_impact',bullet:'bullet_impact',holy:'holy_impact',note:'song_impact'})[e.visual]??'hit';
        flash(key,e.x,e.y,e.visual==='fire'?26:19,e.visual==='fire'?315:225,e.angle,.82);
    });
    t.on('xpCollected',e=>{if(bucket(recentFlash,e.x,e.y,110))flash('xp_pickup',e.x,e.y,10,180,0,.65);});
    t.on('masteryUp',e=>{const q=eScene.sim?.squad;if(!q)return;const u=[q.leader,...q.aliveUnits()].find(u=>u.id===e.unitId);if(u)flash('levelup',u.x,u.y+6,30,450,0,.8);});
    // The corpse is the death cue; don't cover its silhouette with a generic flash.
    t.on(`unitDown`, e => {
        flash('landing',e.x,e.y,16,200,0,.55);
    });
    t.on(`unitRevived`, e => {if(Number.isFinite(e.x)&&Number.isFinite(e.y))flash("revive",e.x,e.y+6,30,480,0,.8);});
    t.on(`unitDied`, e => a(e.x, e.y, 7829367, 8));
}
