// Shared ground-contact shadow; no per-enemy objects.
function drawGroundShadow(graphics,x,y,width,height,opacity=1) {
    const left=x-width*.43,right=x+width*.43,step=Math.max(1,height*.52);
    graphics.fillStyle(0x15181e,Math.min(.52,.22*opacity)).fillPoints([
        {x:left,y:y-step*.4},{x:right,y:y-step*.4},{x:right+step,y:y+step*.60},{x:left+step*.60,y:y+step*.60}
    ],true);
    graphics.fillStyle(0x121418,Math.min(.68,.35*opacity)).fillRoundedRect(left,y-step*.45,right-left,step,Math.min(step*.5,2));
}

// All sizes are world-space visible-content bounds, not PNG canvas sizes.
function vfxLayout(key,width,height,override=undefined) {
    const m=VFX_LAYOUT[key];
    const art=override===undefined?(typeof animationLabProfile==='undefined'?null:animationLabProfile.current().effects[key]):override;
    const scale=art?.scale??1, pivot=art?.pivot;
    if(!m)return {width:width*scale,height:height*scale,ox:pivot?.[0]??.5,oy:pivot?.[1]??.5};
    const fit=Math.min(width/m.w,height/m.h)*scale;
    return {width:m.tw*fit,height:m.th*fit,ox:pivot?.[0]??m.ox,oy:pivot?.[1]??m.oy};
}
function applyVfxSprite(img,key,width,height){
    const l=vfxLayout(key,width,height);
    // Smooth supplied VFX only; keep character and environment pixels sharp.
    if(VFX_CLIPS[key]?.smooth && img.texture?.setFilter && !img.texture._vfxLinear){img.texture.setFilter(0);img.texture._vfxLinear=true;}
    return img.setOrigin(l.ox,l.oy).setDisplaySize(l.width,l.height);
}
function vfxHeroScale(){return rosterVisual.scale/1.4;}
function vfxGroundY(y){return y+9*rosterVisual.scale;}
function vfxWeaponAnchor(cls,x,y,dir){
    const reach=({gunner:11,archer:8,mage:6,priest:6,bard:5,knight:6,warrior:7,swordsman:7,rogue:5})[cls]??6;
    const scale=vfxHeroScale();return {x:x+Math.cos(dir)*reach*scale,y:y+Math.sin(dir)*reach*scale-3*scale};
}
// Contact art is right-facing / mirrored, not an eight-direction rotated sprite.
function vfxContactAnchor(cls,x,y,dir){
    const offset=({gunner:[11,-4.5],archer:[11,0],mage:[8,-7],priest:[6,-3],bard:[5,-3]})[cls];
    if(!offset)return vfxWeaponAnchor(cls,x,y,dir);
    const scale=vfxHeroScale(),face=Math.cos(dir)>=0?1:-1;
    return {x:x+face*offset[0]*scale,y:y+offset[1]*scale};
}
function vfxMeteorPhase(f,p){
    // Damage is authoritative: do not show the explosion until the simulated impact.
    return f.landed ? .24+Math.max(0,p-.24) : Math.min(.239999,p);
}
// One reused graphics layer, bounded effects; no particles or tweens per enemy.
function drawFormationSkills(g, skills, art = null, fieldsArt = null) {
    if (!skills) return;
    for (const f of skills.fields) {
        if(f.kind==='trap'){
            for(const t of f.traps??[])if(!t.spent)fieldsArt?.stamp('field_trap',t.x,vfxGroundY(t.y),0,25,25,.9);
            continue;
        }
        if(f.kind==='bastion'){
            const a=f.angle,nx=Math.cos(a),ny=Math.sin(a);
            // Physical shield is already in the knight sprite. No duplicate magical shield.
            continue;
        }
        if(f.kind==='fire'){
            const clock=fieldsArt?.scene.time.now??0;
            fieldsArt?.stamp('field_fire',f.x,vfxGroundY(f.y),0,f.r*2.15,f.r*1.35,.95, .19+((clock/2000)%1)*.17);
        }else if(f.kind==='song'){
            const now=fieldsArt?.scene.time.now??0, wave=(1+Math.sin(now/360))/2;
            // Source aura at a stable luminous phase, not the low-res square regen texture.
            const phase=VFX_CLIPS.field_song.peak;
            fieldsArt?.stamp('field_song',f.x,vfxGroundY(f.y),0,f.r*2*(1+.025*wave),f.r*1.15,.55+.15*wave,phase);
        }else if(f.kind==='holy'){const phase=VFX_CLIPS.field_holy.peak;fieldsArt?.stamp('field_holy',f.x,vfxGroundY(f.y),0,f.r*2.05,f.r*1.25,.62,phase); }else fieldsArt?.stamp('field_'+f.kind,f.x,vfxGroundY(f.y),0,f.r*2.05,f.r*1.25,.92);
    }
    // Fresh casts take precedence over overlapping fading remnants.
    const density=new Map();
    for (let index = skills.effects.length - 1; index >= 0; index--) {
        const f = skills.effects[index];
        const p=clamp(1-f.life/f.duration,0,1),a=1-p;
        const length=Math.hypot(f.tx-f.x,f.ty-f.y);
        if(f.kind==='pathSlash'){
            const dir=Math.atan2(f.ty-f.y,f.tx-f.x),key=f.cls==='warrior'?'warrior_spin':'samurai_arc';
            if(length>1)for(const sign of [-1,1])art?.stamp(key,f.tx-Math.sin(dir)*sign*16,f.ty+Math.cos(dir)*sign*16,dir+sign*Math.PI/2,66,52,1,vfxPresentationPhase(key,p));
            continue;
        }
        const atTarget = f.kind === 'cross' || f.kind === 'duel' || f.kind === 'shadow';
        const cell = Math.floor((atTarget ? f.tx : f.x) / 32) + ':' + Math.floor((atTarget ? f.ty : f.y) / 32);
        const n=density.get(cell)??0;
        density.set(cell,n+1);
        // Keep all effects in simulation; only lower decorative opacity where they pile up.
        const visibility = Math.max(.55, 1 / (1 + n * .26));
        const pool=['holy','fire','song','bossStomp','bossWall','perkWave'].includes(f.kind)?fieldsArt:art;
        pool?.paint(f, p, visibility);
        if(["shot","pierce"].includes(f.kind)&&length>1){
            const dir=Math.atan2(f.ty-f.y,f.tx-f.x),origin=vfxContactAnchor('gunner',f.x,f.y,dir);
            const span=Math.min(length,190),phase=vfxPresentationPhase('rifle_skill',p);
            art?.stamp('rifle_skill',origin.x,origin.y,dir,span,32,visibility,phase);
            // Actual sprite streak with the leading pivot at the end of the shot, never a debug line.
            if(p<.68){const travel=Math.min(span,Math.max(12,p*span*5));const x=origin.x+Math.cos(dir)*travel,y=origin.y+Math.sin(dir)*travel;art?.stamp('tracer',x,y,dir,Math.min(104,Math.max(24,travel)),24,visibility*Math.min(1,(.68-p)*5),VFX_CLIPS.tracer.peak); }
        }
    }
}

// Bounded reusable sprite pool. Artwork follows existing simulation effects only.
var VFX_FRAME_KEYS = new Set(Object.keys(VFX_CLIPS));
// Normalized clip times are authored from the source manifest, independent of damage clocks.
function vfxFrame(key, phase=null, now=0) {
    const clip=VFX_CLIPS[key];
    if(!clip)return 'vfx_'+key;
    if(phase===null){if(!clip.loop||key==='xp')return 'vfx_'+key;phase=((now%clip.ms)+clip.ms)%clip.ms/clip.ms;if(key==='song_buff')phase=clip.peak;else if(['field_holy','field_fire'].includes(key))phase=.20+phase*.16;else if(key==='barrier')phase=.25+phase*.5;}
    const p=clamp(phase,0,.999999), i=clip.ends.findIndex(end=>p<end);
    const source=i<0?clip.ends.length-1:i;
    return 'vfx_'+key+'_'+(typeof vfxPresentationFrame==='undefined'?source:vfxPresentationFrame(key,p,clip,source));
}
// Preserve the readable contact pose before the source's long particle-only tail.
// Monotone mapping: no backward frames, no skipped impact when p crosses the peak.
function vfxPresentationPhase(key,p){
    p=clamp(p,0,1);const c=VFX_CLIPS[key];
    // The original bullet impact's bright frame is the first frame (not 3% of its long smoke tail).
    if(key==='bullet_impact'){const peak=c.peak??.012;return p<.36?peak:peak+(1-peak)*(p-.36)/.64;}
    if(!c?.smooth||c.loop)return p;
    const peak=clamp(c.peak??.25,.03,.75),start=peak*.30,after=Math.min(.95,peak+.10);
    if(p<.18)return start+(peak-start)*p/.18;
    if(p<.58)return peak+(after-peak)*(p-.18)/.40;
    return after+(1-after)*(p-.58)/.42;
}
var FORMATION_EFFECT_TEXTURE = Object.freeze({hawkCleave:"hawk_cleave",hawkWhirl:"hawk_whirl",hawkExcalCall:"hawk_excal_call",bossStomp:"landing",bossWall:"landing",guardArc:"knight_bash",shield:"knight_bash",cleave:"cleave",impact:"hit",duel:"samurai_arc",cross:"cross",shadow:"rogue_flurry",warriorSpin:"warrior_spin",samuraiF:"samurai_arc",volley:"hunter_volley",inferno:"mage_tornado",flameJet:"mage_breath",holyPillar:"holy_pillar",bardBurst:"bard_burst",rifleHit:"bullet_impact",snare:"snare",fire:"fire",holy:"holy",shot:"shot",pierce:"shot",arrow:"arrow",song:"field_song",meteor:"meteor",smoke:"smoke",aegis:"aegis",quickdraw:"quickdraw",perkLevel:"levelup",perkArc:"electric",perkExposed:"exposed",perkStun:"stun",perkFracture:"fracture",perkRage:"heat",perkWave:"landing"});
var CombatArtPool = class {
    constructor(scene, limit=48, depth=13){this.scene=scene;this.images=[];this.used=0;this.visibleCount=0;this.limit=limit;this.depth=depth;}
    begin(){this.used=0;}
    end(){for(let i=this.used;i<this.visibleCount;i++)this.images[i].setVisible(false);this.visibleCount=this.used;}
    inView(x,y,margin){
        const v=this.scene.cameras.main.worldView;
        return !v || v.width<=0 || (x>=v.x-margin&&x<=v.right+margin&&y>=v.y-margin&&y<=v.bottom+margin);
    }
    // flipY — дзеркало по вертикалі (бічні кадри, повернуті ліворуч, не стають догори дриґом).
    stamp(key,x,y,angle,width,height,alpha,phase=null,flipY=false){
        return this.stampTexture(vfxFrame(key,phase,this.scene.time.now),x,y,angle,width,height,alpha,key,flipY);
    }
    stampTexture(texture,x,y,angle,width,height,alpha,key=null,flipY=false){
        const profile=typeof animationLabProfile==='undefined'?null:animationLabProfile.current();
        const attachment=profile?.effects[key]?.attachment;
        if(attachment){
            const [dx,dy]=attachment, localY=flipY?-dy:dy, cos=Math.cos(angle), sin=Math.sin(angle);
            x+=dx*cos-localY*sin;y+=dx*sin+localY*cos;
        }
        if(!this.inView(x,y,Math.max(width,height)+32) || this.used>=this.limit || !this.scene.textures.exists(texture))return false;
        const idx=this.used++;
        const img=this.images[idx]??(this.images[idx]=this.scene.add.image(x,y,texture).setDepth(this.depth));
        if(img.texture.key!==texture)img.setTexture(texture);
        img.setPosition(x,y).setRotation(angle).setAlpha(alpha).setVisible(true).setFlipY(!!flipY);
        const shape=img.__vfxShape;
        if(!shape||shape.key!==key||shape.width!==width||shape.height!==height||shape.texture!==texture||shape.profile!==profile){
            applyVfxSprite(img,key,width,height);
            img.__vfxShape={key,width,height,texture,profile};
        }
        return true;
    }
    paint(f,p,visibility=1){
        const key = FORMATION_EFFECT_TEXTURE[f.kind];
        if(!key || this.used>=this.limit || !this.scene.textures.exists('vfx_'+key+(VFX_FRAME_KEYS.has(key)?'_0':'')))return false;
        const length=Math.hypot(f.tx-f.x,f.ty-f.y);
        const dir=length>1e-6?Math.atan2(f.ty-f.y,f.tx-f.x):(f.angle??0);
        let x=f.x,y=f.y,angle=0,width=Math.max(10,f.r*2),height=width;
        const hs=vfxHeroScale();
        if(['shield','guardArc','cleave','hawkCleave'].includes(f.kind)){
            angle=dir;width=Math.max(32,Math.min(f.r*2,88));height=Math.max(28,Math.min(f.r*2,82));
            const reach=f.kind==='cleave'||f.kind==='hawkCleave'?Math.max(16,f.r*.55):Math.max(24,f.r*.65);x+=Math.cos(dir)*reach;y+=Math.sin(dir)*reach-3*hs;
        }
        if(['cross','duel','shadow','quickdraw'].includes(f.kind)){
            // Wide samurai cast hits around caster; isolated duels and rogue stabs hit the target.
            const area=f.kind==='cross'&&f.r>=24;
            const reach=area?Math.max(20,f.r*.55):0;
            x=area?f.x+Math.cos(dir)*reach:f.tx;y=(area?f.y+Math.sin(dir)*reach:f.ty)-3*hs;angle=dir;
            width=height=area?Math.min(110,f.r*2):Math.max(42,Math.min(74,f.r*2.6));
        }
        if(f.kind==='shield'||f.kind==='guardArc'){
            return this.stamp('knight_bash',f.x+Math.cos(dir)*22*hs,f.y+Math.sin(dir)*22*hs-4*hs,dir,58*hs,46*hs,visibility,vfxPresentationPhase('knight_bash',p));
        }
        if(f.kind==='shot'||f.kind==='pierce'){
            angle=dir;width=36*hs;height=30*hs;const a=vfxContactAnchor('gunner',x,y,dir);return this.stamp('bullet_impact',a.x,a.y,dir,width,height,visibility,vfxPresentationPhase('bullet_impact',p));
        }
        if(f.kind==='meteor'){width=54;height=62;}
        if(f.kind==='bossStomp'||f.kind==='bossWall'){width=f.r*2;height=f.r*1.2;y+=8;}
        if(f.kind==='snare'&&length>1){x=f.tx;y=f.ty;width=height=Math.min(44,f.r*2.2);}
        if(f.kind==='arrow')return this.stamp('arrow_impact',f.tx,f.ty-2,dir,13,12,.78*(1-p),Math.min(.999,.15+p*.85));
        if(['holy','fire','song'].includes(f.kind)){width=f.r*2.1;height=f.r*1.5;y=vfxGroundY(y);}
        // The sword travels around the body at weapon height, never around the feet.
        if(f.kind==='warriorSpin'){width=f.r*2.2;height=f.r*1.65;y-=5*hs;}
        // Воїн (pixelfx hawk_whirl): кільце радіусом WARRIOR_ART.whirl пікселів кадру = радіус удару.
        if(f.kind==='hawkWhirl'){const m=VFX_LAYOUT.hawk_whirl,sc=f.r/WARRIOR_ART.whirl;width=(m?.w??112)*sc;height=(m?.h??64)*sc;y-=5*hs;}
        // Виклик «Екскалібура»: меч світла (62 px у кадрі) у ~0.8 зросту героя-масштабу, вістря — у землю біля ніг.
        if(f.kind==='hawkExcalCall'){const m=VFX_LAYOUT.hawk_excal_call;width=(m?.w??104)*.8*hs;height=(m?.h??187)*.8*hs;y=vfxGroundY(f.y);}
        if(f.kind==='snare'){width=Math.max(34,f.r*2.2);height=Math.max(20,f.r*1.2);y+=5*hs;}
        if(f.kind==='volley'||f.kind==='flameJet'){angle=dir;width=Math.max(60,length);height=f.kind==='volley'?32:55;x+=Math.cos(dir)*10;y+=Math.sin(dir)*10-3*hs;
            if(f.kind==='volley'&&p<.72){const d=Math.max(12,Math.min(length,length*(.7+p)));this.stamp('arrow',f.x+Math.cos(dir)*d,f.y+Math.sin(dir)*d-2,dir,Math.min(62,Math.max(30,length*.7)),20,visibility*Math.min(1,(.72-p)*4),VFX_CLIPS.arrow.peak);}
        }
        if(f.kind==='inferno'){width=f.r*2;height=f.r*2.5;y+=7*hs;}
        // Нові ефекти бафів: дуга жару — смуга між точками, хвиля — на землі.
        if(f.kind==='perkArc'){angle=dir;width=Math.max(18,length);height=16;x=(f.x+f.tx)/2;y=(f.y+f.ty)/2-3*hs;}
        if(f.kind==='perkWave'){width=f.r*2;height=f.r*1.2;y+=8;}
        if(f.kind==='perkLevel'){width=28*hs;height=40*hs;y-=6*hs;}
        if(f.kind==='holyPillar'){width=38*hs;height=58*hs;y=vfxGroundY(y);}
        if(f.kind==='bardBurst'){width=height=Math.max(36,f.r*1.6);y+=4*hs;}
        if(f.kind==='rifleHit'){x=f.tx;y=f.ty-3;width=height=45;angle=dir;}
        if(f.kind==='samuraiF'){for(const sign of [-1,1])this.stamp('samurai_arc',f.x-Math.sin(dir)*sign*f.r*.6,f.y+Math.cos(dir)*sign*f.r*.6,dir+sign*Math.PI/2,f.r*2,f.r*1.7,visibility,vfxPresentationPhase('samurai_arc',p));return true;}
        if(f.kind==='aegis'){width=height=Math.min(32,f.r*1.3);}
        const alpha=(VFX_CLIPS[key]?.smooth?1:(p>.85?Math.max(0,(1-p)/.15):.95))*visibility;
        const phase=f.kind==='meteor'?vfxMeteorPhase(f,p):f.kind==='song'?Math.min(.999,.08+p*.55):Math.min(.999,vfxPresentationPhase(key,p));
        return this.stamp(key,x,y,angle,width,height,alpha,phase);
    }
};
