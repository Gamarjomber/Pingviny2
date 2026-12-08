// Щит від жерця: тонкий світлий бар'єр-серп перед котом (опуклістю за напрямком руху), а не загальний barrier.
function stampPriestWard(pool, u, x, y) {
    if (!(u.priestWardTime > 0)) return false;
    const hs = vfxHeroScale(), dir = u.heading ?? 0;
    return stampVfxScaled(pool, 'priest_barrier', x + Math.cos(dir) * 9 * hs, y - 3 * hs + Math.sin(dir) * 5 * hs, dir, .42 * hs, .9);
}
var SquadView = class {
    squad;
    warrior;
    scene;
    renderAlpha = 1;
    interp(u) {
        const p = u === this.squad.leader ? this.squad.prevHead : this.squad.motionOrigins?.get(u);
        const a = this.renderAlpha;
        if (!p || !Number.isFinite(a))
            return u;
        return { x: p.x + (u.x - p.x) * a, y: p.y + (u.y - p.y) * a };
    }
    g;
    dbg;
    sprites = new Map;
    seen = new Set;
    natSeen = new Set;
    nat = new Map;
    shadow;
    shieldArt;
    transferArt;
    debug = false;
    /** Alt: підсвітити висланих котів (кільце й стрілка над головою). */
    deployAlt = false;
    drawDeployHighlight(x, y, color, radius = 12) {
        const g = this.g, pulse = .78 + .22 * Math.sin(this.scene.time.now / 120), halo = radius * 1.45;
        g.fillStyle(color, .10 * pulse).fillCircle(x, y, halo + 8);
        g.lineStyle(6, color, .18 * pulse).strokeCircle(x, y, halo + 3);
        g.lineStyle(2.5, color, .96).strokeCircle(x, y, halo - 1);
        g.lineStyle(1.2, 0xffffff, .50 * pulse).strokeCircle(x, y, halo - 1);
        const ay = y - radius * 2.45;
        g.fillStyle(color, .18 * pulse).fillTriangle(x, ay - 16, x - 13, ay + 4, x + 13, ay + 4);
        g.fillStyle(color, .98).fillTriangle(x, ay - 12, x - 8, ay, x + 8, ay);
        g.fillStyle(0xffffff, .36 * pulse).fillTriangle(x, ay - 7, x - 3, ay - 1, x + 3, ay - 1);
        g.lineStyle(2, color, .35 * pulse).lineBetween(x, ay + 4, x, y - Math.max(12, radius * .9));
    }
    constructor(e, t, n) {
        this.squad = t;
        this.warrior = n;
        this.scene = e;
        this.g = e.add.graphics().setDepth(11);
        this.dbg = e.add.graphics().setDepth(20);
        this.shadow = e.add.graphics().setDepth(7.8);
        this.shieldArt = new CombatArtPool(e,48,11.2);
        this.transferArt = new CombatArtPool(e,96,11.1);
        this.bodyReactions=new Map();
        const healFlashes=new Map();
        this.healFlashes=healFlashes;
        const keyFor=id=>id===t.leader?.id||id==='leader'?0:id;
        const cue=(id,angle,travel,ms,hurt=false)=>{
            if(id==null)return;
            this.bodyReactions.set(keyFor(id),{angle,travel,ms,hurt,at:e.time.now});
        };
        if(t.bus){
            const off=[
                t.bus.on('attack',event=>{
                    if(!['melee','projectile'].includes(event.kind))return;
                    const aim=Math.atan2(event.ty-event.y,event.tx-event.x);
                    const weight=event.kind==='projectile'?(event.classId==='gunner'?-2.6:-.6):
                        event.classId==='knight'?3.1:event.classId==='warrior'?3.4:2.1;
                    cue(event.unitId,aim,weight,weight>2.5?155:103);
                }),
                t.bus.on('damage',event=>{
                    if(event.kind!=='enemy')cue(event.kind==='unit'?event.unitId:0,
                        Number.isFinite(event.direction)?event.direction:Math.PI+(t.leader?.heading??0),
                        .8+heroHitAccent(event)*2.1,95+heroHitAccent(event)*90,true);
                }),
                t.bus.on('heal',event=>{
                    if(event.amount<1)return;
                    const id=keyFor(event.unitId);
                    if(e.time.now>=(healFlashes.get(id)??-Infinity)+220)healFlashes.set(id,e.time.now);
                }),
            ];
            e.events.once('shutdown',()=>off.forEach(remove=>remove()));
        }
    }
    heroDepth(groundY, id) {
        // Keep the hero layer above ground shadows (7.8) and below UI (11).
        // World-space ground anchor, not head, weapon, animation bob, or roster index.
        const h = Math.max(1, this.squad.world.height || 4000);
        return 9.2 + 1.6 * clamp(groundY / h, 0, 1) + (id % 1024) * 1e-10;
    }
    natPose(e, t, n) {
        const dt = clamp(this.scene.game.loop.delta / 1000, .001, .05), p = this.interp(e);
        let st = this.nat.get(e.id);
        if (!st) {
            st = {
                px: p.x, py: p.y, speed: 0, phase: e.id * .37, flip: Math.cos(e.heading) > 0, flipLeft: 0, heading: e.heading, ox: 0, oy: 0, bob: 0
            };
            this.nat.set(e.id, st);
        }
        this.natSeen.add(e.id);
        if (st.transferSerial !== e.transferSerial) {
            st.px = p.x;
            st.py = p.y;
            st.speed = 0;
            st.transferSerial = e.transferSerial;
        }
        const raw = Math.hypot(p.x - st.px, p.y - st.py) / dt;
        st.speed += (Math.min(raw, Math.max(220, this.squad.followCap || 0)) - st.speed) * (1 - Math.exp(-dt / .12));
        st.px = p.x;
        st.py = p.y;
        // Corridor displacement is already in the physical position. Never offset twice.
        const k = 1 - Math.exp(-dt / .19);
        st.ox = 0;
        st.oy = 0;
        st.phase += st.speed * dt * .13;
        const targetBob = rosterVisual.walk ? 0 : -Math.min(n.naturalBob, .8) * Math.abs(Math.sin(st.phase * Math.PI)) * clamp(st.speed / 25, 0, 1);
        st.bob += (targetBob - st.bob) * k;
        // Face the direction of actual motion, with a dead zone near vertical movement.
        const face = Math.cos(e.heading);
        st.flipLeft = Math.max(0, st.flipLeft - dt);
        if (st.flipLeft === 0 && Math.abs(face) > .50 && (face > 0) !== st.flip) {
            st.flip = face > 0;
            st.flipLeft = .65;
        }
        return {
            x: p.x + st.ox, y: p.y + st.oy + st.bob, gy: p.y + st.oy, frame: st.speed > 6 ? Math.floor(st.phase) : 0, flip: st.flip, speed: st.speed
        };
    }
    shadowAt(x,y,opacity=1,fallen=false) {
        const scale=rosterVisual.scale;
        drawGroundShadow(this.shadow,x,y+(fallen?2:9*scale),(fallen?22:17)*scale,(fallen?7:6)*scale,opacity*(this.scene.worldLabGrade?.contact??1));
    }
    draw() {
        let { squad: e, g: t } = this, n = e.cfg;
        t.clear();
        this.shadow.clear();
        this.shieldArt.begin();
        this.seen = new Set;
        this.natSeen = new Set;
        for (let r of e.groups) {
            if(r.transit){
                const u=r.units[0],p=r.destination;t.lineStyle(1,0xbacddd,.55).strokeCircle(p.x,p.y,n.unitRadius+2);
                const d=Math.hypot(p.x-u.x,p.y-u.y),dx=(p.x-u.x)/(d||1),dy=(p.y-u.y)/(d||1);
                for(let k=0;k<d;k+=9)t.lineStyle(1,0xbacddd,.4).lineBetween(u.x+dx*k,u.y+dy*k,u.x+dx*Math.min(d,k+4),u.y+dy*Math.min(d,k+4));
                this.drawCat(u,n,1);continue;
            }
            if(r.ring){
                // Кільце паладина: лише дуга часу, що лишився (ліній між учасниками немає — рішення власника).
                const left=clamp(r.timeLeft/(r.duration||PALADIN_RING.duration),0,1);
                t.lineStyle(2,0xe4ba62,.85).beginPath();t.arc(r.cx,r.cy,this.squad.groupRadius(r),-Math.PI/2,-Math.PI/2+Math.PI*2*left,false);t.strokePath();
                for (let e of r.units)
                    this.drawCat(e, n, 1);
                continue;
            }
            const a = this.squad.groupRadius(r);
            if (!this.squad.tactical) {
                t.lineStyle(1, r.pendingJoin ? 0x9adbb9 : 0xc6b88e, .48).strokeCircle(r.cx, r.cy, a);
                const remaining = Math.max(0, Math.min(1, r.timeLeft / n.holdDuration));
                t.lineStyle(r.pendingJoin ? 3 : 2, r.pendingJoin ? 0x9adbb9 : remaining < .3 ? 14700624 : 14266698, .9);
                t.beginPath();
                t.arc(r.cx, r.cy, a, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remaining, false);
                t.strokePath();
            }
            for (let e of r.units)
                this.drawCat(e, n, 1);
        }
        for (let t of e.fallen)
            this.drawFallen(t);
        for (let t = e.chain.length - 1; t >= 0; t--)
            this.drawCat(e.chain[t], n, this.warrior?.arts?.invisible?.38:1);
        this.drawLeader(n);
        for (const c of this.warrior?.arts?.clones ?? []) this.drawClone(c);
        for (const c of this.squad.perks?.rogue?.doubles ?? []) this.drawShadowDouble(c);
        if(e.tactical){
            // Лідер у Deployment: пунктир і кружок до його точки, як у висланого кота.
            if(e.leaderDeploy&&e.leader.mode!=='hold'){const h=e.leader,p=e.leaderDeploy,d=Math.hypot(p.x-h.x,p.y-h.y),dx=(p.x-h.x)/(d||1),dy=(p.y-h.y)/(d||1);t.lineStyle(1.5,0xffe08a,.7).strokeCircle(p.x,p.y,n.leaderRadius+3);for(let k=0;k<d;k+=9)t.lineStyle(1.2,0xffe08a,.55).lineBetween(h.x+dx*k,h.y+dy*k,h.x+dx*Math.min(d,k+4),h.y+dy*Math.min(d,k+4));}
            else if(e.leaderDeploy){const p=e.leaderDeploy;t.lineStyle(1,0xffe08a,.35).strokeCircle(p.x,p.y,n.leaderRadius+3);}
            if(e.stunLeft>0)this.shieldArt.stamp('stun',e.leader.x,e.leader.y-18,0,12,10,.95,(1.5-e.stunLeft)*4%1);
            if(e.focus){const p=e.focus.target??e.focus;t.lineStyle(2,0xed7777,.8).strokeCircle(p.x,p.y,e.focus.target?ENEMY_DEFS[e.focus.target.defId].radius+5:64);t.lineBetween(p.x-5,p.y,p.x+5,p.y).lineBetween(p.x,p.y-5,p.x,p.y+5);}
            const h=e.leader;t.fillStyle(0x22212a,.8).fillRect(h.x-13,h.y+14,26,5);// Ліва шкала — ЛКМ: КД висилки кота (і КД Deployment хвостового кота — 6 с після повернення у стрій); коли котів у ланцюзі нема — КД Deployment лідера (золота).
            const lead=!e.chain.length,lcd=lead?Math.max(e.sendCd/COMMAND_SEND_COOLDOWN,(e.leaderDeployCd??0)/LEADER_DEPLOY_COOLDOWN):Math.max(e.sendCd/COMMAND_SEND_COOLDOWN,(()=>{const tail=e.chain.at(-1);return tail?.deployLock?1:(tail?.deployCd??0)/CAT_DEPLOY_COOLDOWN;})());t.fillStyle(lead?0xffe08a:0xbacddd,.9).fillRect(h.x-12,h.y+15,12*(1-Math.min(1,lcd)),3);t.fillStyle(0xed7777,.9).fillRect(h.x+1,h.y+15,12*(1-e.focusCd/10),3);
        }
        this.drawTransfers();
        this.shieldArt.end();
        for (let [e, t] of this.sprites)
            this.seen.has(e) || (t.destroy(), this.sprites.delete(e));
        for (let e of this.nat.keys())
            this.natSeen.has(e) || this.nat.delete(e);
        this.drawDebug(n);
    }
    drawCat(e, t, n) {
        let r = this.g, i = HERO_CLASSES[e.classId]?.color ?? 16777215, a = Math.round(t.unitRadius * 1.7), o = Math.floor(a / 2), ip = this.interp(e), s = t.naturalMode >= .5 && e.mode === `chain` ? this.natPose(e, this.squad.chain.indexOf(e), t) : null, c = Math.round(s ? s.x : ip.x), l = Math.round(s ? s.y : ip.y), u = HERO_CLASSES[e.classId]?.sprite, d = u ? resolveSpriteVariant(u, e.id) : void 0;
        const fx = this.squad.transferEffects.find(f => f.unitId === e.id && f.id === e.transferSerial);
        if (fx) {
            n *= clamp((fx.age + .035) / .24, .15, 1);
            const sprite = this.sprites.get(e.id);
            if (sprite && sprite.__transferSerial !== fx.id) {
                sprite.__walk = null;
                sprite.__transferSerial = fx.id;
            }
            if (s) {
                s.speed = 0;
                s.frame = 0;
            }
        }
        n *= this.squad.passives?.alpha(e) ?? 1;
        // Реакція розбійниці: малюємо її за спиною моба чорним силуетом.
        const strike = this.squad.passives?.strikeView(e) ?? this.squad.perks?.viewOverride?.(e);
        if (strike) { s = null; ip = {x:strike.x, y:strike.y}; if (strike.alpha !== undefined) n *= strike.alpha; }
        const progress = fx ? clamp(fx.age / .24, 0, 1) : 1;
        const leap = fx && (e.classId === `warrior` || e.classId === `knight` || e.classId === `archer`) ? -10 * (1 - progress) * (1 - progress) : 0;
        const dash = fx && e.classId === `swordsman` ? -Math.cos(e.heading) * 9 * (1 - progress) : 0;
        this.shadowAt(s?s.x:ip.x,s?s.gy:ip.y,n);
        if (this.deployAlt && e.mode === `hold` && e.hp > 0) this.drawDeployHighlight((s ? s.x : ip.x) + dash, (s ? s.y : ip.y) + leap, i, Math.max(11, a * .9));
        const bastion=e.classId==='knight'&&e.mode==='hold' ? this.scene.sim?.combat?.skills?.fields.find(f=>f.kind==='bastion'&&f.owner===e.id&&f.life>0) : null;
        const moving=heroGaits.get(e)?.moving??((e.mode==='chain'||e.mode==='travel')&&(s?.speed??this.sprites.get(e.id)?.__walk?.speed??0)>5);
        const attack = !fx ? pixelHuntPose(e,this.squad.perks?.rogue?.huntPose?.(e)) ?? gunnerPose(e,moving,this.scene.time.now/1000+e.id*.37) ?? scheduledBasicPose(e,moving) ?? pixelSkillPose(e) ?? deployedCastPose(e) ?? (bastion?(pixelPose(e,'skill_hold',5,bastion.angle)??{frame:5,aim:bastion.angle,art:'deployed_'}):null) ?? pixelBasicPose(e,moving) ?? heroAttackPose(e,moving) ?? (e.mode==='hold'?pixelMeditatePose(e):null) ?? (e.mode==='hold'?pixelLoop(e,'idle',this.scene.time.now/1000+e.id*.37,6):null) ?? samuraiStancePose(e,moving,this.scene.time.now/1000+e.id*.37) : null;
        const castPose = !attack && (e.skillPose ?? 0) > 0 ? Math.sin(Math.PI * clamp(e.skillPose / .36,0,1)) : 0;
        const castAim = e.skillAim ?? e.heading;
        const recoil=e.classId==='gunner'?Math.round(2*clamp((e.recoilLeft??0)/.11,0,1)):0;
        const castX = -Math.sign(Math.cos(e.recoilAim??e.heading))*recoil, castY = 0;
        d && this.placeSprite(e.id, d, (s ? s.x : ip.x) + dash + castX, (s ? s.y : ip.y) + leap + castY, strike ? strike.angle : castPose > 0 ? castAim : e.heading, s ? {
            attack, gait:fx?undefined:heroGaits.get(e), hairColorId:e.hairColorId, alpha: n, angle: 0, depth: this.heroDepth(s.gy, e.id), frame: s.frame, flip: s.flip, bob: false, walkX: ip.x, walkY: ip.y, walkSpeed: fx ? 0 : undefined, tint: strike?.tint??((e.hitFlash??0)>.045?0xff9f92:undefined)
        } : {
            attack, gait:fx?undefined:heroGaits.get(e), hairColorId:e.hairColorId, alpha: n, angle: 0, depth: this.heroDepth(ip.y, e.id), walkX: ip.x, walkY: ip.y, walkSpeed: fx ? 0 : undefined, tint: strike?.tint??((e.hitFlash??0)>.045?0xff9f92:undefined)
        }) || (r.fillStyle(SHADOW_COLOR, n).fillRect(c - o - 1, l - o - 1, a + 2, a + 2), r.fillStyle(i, n).fillRect(c - o, l - o, a, a), r.fillStyle(shadeColor(i, .7), n), r.fillRect(c - o, l - o - 2, 3, 3).fillRect(c + o - 2, l - o - 2, 3, 3), this.drawEyes(c, l, e.heading, n));
        if ((e.skillRally ?? 0) > 0 || (e.songCharge??0)>0) this.shieldArt.stamp('song_buff',c,l-10,0,12,7,.75);
        // Безсмертя після підбору: золоте кільце, що блимає.
        if ((e.reviveGuard ?? 0) > 0) this.g.lineStyle(1.5, 0xffe08a, .45 + .35 * Math.sin(this.scene.time.now / 90)).strokeCircle(c, l - 3, 12);
        (e.shield+(e.fieldShield??0)) > 0 && (stampPriestWard(this.shieldArt,e,c,l) || this.shieldArt.stamp('barrier',c,l-2,0,22*vfxHeroScale(),27*vfxHeroScale(),.5));
    }
    placeSprite(e, t, n, r, i, a) {
        let o = countSpriteFrames(this.scene, t);
        if (o === 0)
            return false;
        this.seen.add(e);
        let s = this.sprites.get(e);
        s || (s = this.scene.add.image(0, 0, spriteTextureKey(t, 0)), this.sprites.set(e, s));
        let c = this.scene.time.now / 1e3, l = a.fps ?? 7, u = Math.floor(c * l + e * .37);
        let d = spriteScale(t), f = o === 1 && a.bob !== false && l > 0 && u % 2 == 1 ? d < 1 ? -2 * d : -1 : 0;
        let wm = walkInfo[t], active = false, frame = 0, desiredClip = t, desiredFrame = 0;
        if (wm && rosterVisual.walk) {
            f = 0;
            if (a.walkX !== void 0) {
                let now = this.scene.time.now, st = s.__walk;
                if (!st || st.key !== t || now - st.now > 250) {
                    st = s.__walk = {
                        key: t, x: a.walkX, y: a.walkY, now: now, ms: 0, speed: 0, frame: 0
                    };
                }
                let dt = Math.max(0, Math.min(100, now - st.now));
                if (dt > 0) {
                    let raw = a.walkSpeed ?? Math.hypot(a.walkX - st.x, a.walkY - st.y) * 1000 / dt;
                    raw = Math.min(220, raw);
                    st.speed = st.speed + (raw - st.speed) * (1 - Math.exp(-dt / 85));
                    st.active = st.active ? st.speed > 2 : st.speed > 5;
                    active = st.active;
                    if (active) {
                        let rate = Math.max(.45, Math.min(2.1, st.speed / 63)) * rosterVisual.walkRate;
                        st.ms = (st.ms + dt * rate) % wm.total;
                        let rem = st.ms;
                        for (frame = 0; frame < wm.times.length - 1 && rem >= wm.times[frame]; frame++)
                            rem -= wm.times[frame];
                        st.frame = frame;
                    }
                    else {
                        st.frame = 0;
                    }
                    st.x = a.walkX;
                    st.y = a.walkY;
                    st.now = now;
                }
                else {
                    active = !!st.active;
                    frame = st.frame;
                }
            }
            if(a.gait&&rosterVisual.walkRate===1){active=a.gait.moving;frame=Math.floor(a.gait.phase)%wm.times.length;}
            if (active && this.scene.textures.exists(spriteTextureKey(`walk_` + t, frame))) {
                const key = spriteTextureKey(`walk_` + t, frame);
                desiredClip="walk_"+t;desiredFrame=frame;
                s.setOrigin(wm.ox, wm.oy);
                d *= wm.ratio;
            }
            else {
                const idleClip=t==='knight'?'idle_knight':t, idleFrame=t==='knight'?Math.floor(c*6+e*.37)%8:0;
                if(this.scene.textures.exists(spriteTextureKey(idleClip,idleFrame))){desiredClip=idleClip;desiredFrame=idleFrame;}
                s.setOrigin(.5, .5);
            }
        }
        else {
            s.__walk = null;
            desiredFrame=o > 1 ? (a.frame ?? u) % o : 0;
            s.setOrigin(.5, .5);
        }
        if (a.attack) {
            const guardWalking=a.attack.guardWalk && active && wm;
            const art=guardWalking?'walk_':(a.attack.art??'attack_');
            const key=spriteTextureKey(art+t,guardWalking?frame:a.attack.frame);
            if(this.scene.textures.exists(key)) {
                desiredClip=art+t;desiredFrame=guardWalking?frame:a.attack.frame;s.setOrigin(guardWalking?wm.ox:.5,guardWalking?wm.oy:.5);d=spriteScale(t)*(guardWalking?wm.ratio:1);f=0;
                // RC37.23 native 128px attack art. Preserve the standing footprint and match the PixelLab body scale.
                if(t==='warrior' && (a.attack.art??'attack_')==='attack_') { d*=3.65; s.setOrigin(.5,(125-186/3.65)/128); }
                // Original 128px cells have the same centered pivot as the existing 3x walk art.
                if(art.startsWith('pl_')) {d*=3;s.setOrigin(.5,.5);}
                i=a.attack.aim;a.flip=undefined;
            }
        }
        const visual=animationLabProfile.current().clips[desiredClip];
        const shown=visual?.fps?heroPresentationFrame(desiredClip,desiredFrame,spriteFrames[desiredClip]?.length??0):desiredFrame;
        let desiredKey=spriteTextureKey(desiredClip,shown);
        if(shown!==desiredFrame&&!this.scene.textures.exists(desiredKey))desiredKey=spriteTextureKey(desiredClip,desiredFrame);
        if(visual?.pivot)s.setOrigin(visual.pivot[0],visual.pivot[1]);
        d*=visual?.scale??1;
        const renderKey=hairTexture(this.scene,desiredKey,a.hairColorId);
        if(s.texture.key!==renderKey)s.setTexture(renderKey);
        if(renderKey!==desiredKey)d*=this.scene.textures.get(desiredKey).getSourceImage().width / this.scene.textures.get(renderKey).getSourceImage().width;
        const cue=this.bodyReactions.get(e),age=cue?(this.scene.time.now-cue.at)/cue.ms:1;
        if(cue&&age>=1)this.bodyReactions.delete(e);
        const drive=cue&&age<1?cue.travel*Math.pow(1-age,2):0;
        s.setPosition(n+Math.cos(cue?.angle??0)*drive,r+f+Math.sin(cue?.angle??0)*drive*.65);
        let p = Math.cos(i), newArt = rosterKeys.has(t);
        if (newArt) {
            if (a.flip === void 0) {
                if (Math.abs(p) > .05)
                    s.setFlipX(p < 0);
            }
            else
                s.setFlipX(!a.flip);
        }
        else {
            if (a.flip === void 0) {
                if (p < -.05)
                    s.setFlipX(false);
                else if (p > .05)
                    s.setFlipX(true);
            }
            else
                s.setFlipX(a.flip);
        }
        s.setAlpha(a.alpha).setDepth(a.depth??10).setAngle(a.angle??0).setScale(d);
        const hurtFill=!!cue?.hurt&&age<.40;
        const healedAt=this.healFlashes.get(e);
        const healAge=this.scene.time.now-(healedAt??-Infinity);
        if(healAge>220&&healedAt!==undefined)this.healFlashes.delete(e);
        const fill=hurtFill||(!a.tint&&healAge<65);
        const tint=hurtFill?0xffac9e:fill?0xe0f3cb:a.tint??worldActorTint(this.scene,n,r);
        if(s.__worldTint!==tint||s.__worldFill!==fill){
            s.tintMode=fill?PhaserEngine.TintModes.FILL:PhaserEngine.TintModes.MULTIPLY;
            if(tint===undefined)s.clearTint();else s.setTint(tint);
            s.__worldTint=tint;s.__worldFill=fill;
        }
        return true;
    }
    // Копія мага: напівпрозорий вогняний двійник лідера.
    drawClone(c) {
        const fade = clamp(c.life / .4, 0, 1) * clamp((c.duration - c.life + .05) / .3, 0, 1);
        this.shadowAt(c.x, c.y, .5 * fade);
        const moving = (c.speed ?? 0) > 5;
        this.placeSprite(c.id, HERO_CLASSES.mage.sprite, c.x, c.y, c.heading, {attack: heroAttackPose(c, moving), hairColorId: c.hairColorId, alpha: .6 * fade, depth: this.heroDepth(c.y, 600 - c.id), walkX: c.x, walkY: c.y, tint: 0xffb27a});
        const k = clamp(c.hp / c.maxHp, 0, 1);
        this.g.fillStyle(0x22212a, .7 * fade).fillRect(c.x - 8, c.y + 12, 16, 2);
        this.g.fillStyle(0xff9a4a, .9 * fade).fillRect(c.x - 8, c.y + 12, 16 * k, 2);
    }
    // Тінь розбійниці (баф «Двійник»): її спрайт чорним силуетом, без смужки ХП.
    drawShadowDouble(c) {
        // Поява — за віком (у двійника Deploy час Infinity: max − left дав би NaN і невидиму тінь).
        const fade = clamp(c.left / .4, 0, 1) * clamp(((c.age ?? 0) + .05) / .25, 0, 1);
        this.shadowAt(c.x, c.y, .5 * fade);
        this.placeSprite(c.id, HERO_CLASSES.rogue.sprite, c.x, c.y, c.heading, {attack: heroAttackPose(c, (c.speed ?? 0) > 5), hairColorId: c.hairColorId, alpha: .9 * fade, depth: this.heroDepth(c.y, 600 - c.id), walkX: c.x, walkY: c.y, tint: 0x000000});
    }
    drawTransfers() {
        this.transferArt.begin();
        for (const fx of this.squad.transferEffects) {
            const phase=clamp(fx.age/fx.duration,0,1);
            const alpha=phase>.84?Math.max(0,(1-phase)*5):.82;
            const key=({rogue:'smoke',priest:'cast_holy',mage:'cast_fire',swordsman:'quickdraw',bard:'cast_song',gunner:'landing',archer:'landing',warrior:'landing',knight:'landing'})[fx.classId]??(fx.kind==='split'?'split':'rejoin');
            // Independent departure and landing. No teleport streak or gameplay change.
            this.transferArt.stamp(key,fx.fromX,fx.fromY+3,0,18,18,alpha*.45,phase);
            this.transferArt.stamp(key,fx.x,fx.y+3,0,23,23,alpha*.85,phase);
        }
        this.transferArt.end();
    }
    drawFallen(e) {
        let t = this.g, n = this.squad.cfg, r = HERO_CLASSES[e.classId]?.color ?? 16777215, i = Math.round(n.unitRadius * 1.7), a = Math.round(e.x), o = Math.round(e.y), s = HERO_CLASSES[e.classId]?.sprite, c = s ? resolveSpriteVariant(s, e.id) : void 0;
        this.shadowAt(e.x,e.y,.8,true);
        const downAge=Math.max(0,(DOWN_TIMERS[Math.max(0,e.downs-1)]??1)-e.downTimeLeft);
        const fall=pixelPose(e,'down',downAge*14,e.heading);
        c && this.placeSprite(e.id, c, e.x, e.y, e.heading, {
            attack:fall,hairColorId:e.hairColorId, alpha: .75, tint: fall?undefined:6974074, angle: fall?0:90, bob: false, depth: 9
        }) || (t.fillStyle(SHADOW_COLOR, .9).fillRect(a - i / 2 - 1, o - 2, i + 2, 7), t.fillStyle(shadeColor(r, .45), 1).fillRect(a - i / 2, o - 1, i, 5), t.fillStyle(14700624, 1).fillRect(a - 2, o, 1, 1).fillRect(a + 1, o, 1, 1));
        let l = DOWN_TIMERS[Math.max(0, e.downs - 1)] ?? 1, u = Math.max(0, e.downTimeLeft / l);
        t.lineStyle(2, u < .35 ? 14700624 : 14266698, .95).beginPath();
        t.arc(a, o + 1, n.unitRadius + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * u, false);
        t.strokePath();
    }
    drawLeader(e) {
        let t = this.g, n = this.squad.leader, r = Math.round(e.leaderRadius * 1.7), i = Math.floor(r / 2), a = Math.round(n.x), o = Math.round(n.y), s = n.dashTimeLeft > 0;
        let ip = this.interp(n);
        const strike = this.squad.passives?.strikeView(n) ?? this.squad.perks?.viewOverride?.(n);
        if (strike) ip = {x:strike.x, y:strike.y};
        this.shadowAt(ip.x,ip.y);
        const recoil=n.classId===`gunner`?Math.round(2*clamp((n.recoilLeft??0)/.11,0,1)):0;
        let c = this.placeSprite(0, n.classId??`knight`, ip.x-Math.sign(Math.cos(n.recoilAim??n.heading))*recoil, ip.y, strike ? strike.angle : n.heading, {
            attack: pixelLeaderPose(this.warrior) ?? pixelHuntPose(n,this.squad.perks?.rogue?.huntPose?.(n)) ?? gunnerPose(n,heroGaits.get(n)?.moving??n.speed>5,this.scene.time.now/1000) ?? this.warrior?.leaderArtPose() ?? scheduledBasicPose(n,heroGaits.get(n)?.moving??n.speed>5) ?? pixelSkillPose(n) ?? pixelBasicPose(n,n.speed>5) ?? heroAttackPose(n,n.speed>5) ?? (n.mode==='hold'?pixelMeditatePose(n)??pixelLoop(n,'idle',this.scene.time.now/1000,6):null) ?? samuraiStancePose(n,heroGaits.get(n)?.moving??n.speed>5,this.scene.time.now/1000), gait:heroGaits.get(n), hairColorId:n.hairColorId, alpha: (this.warrior?.arts?.invisible?.38:1)*(this.squad.passives?.alpha(n)??1)*(strike?.alpha??1), depth: this.heroDepth(ip.y, 0), flash: false, fps: n.speed > 5 ? 8 : 0, walkX: ip.x, walkY: ip.y, tint: strike?.tint??((n.hitFlash??0)>.045?0xff9f92:undefined)
        });
        if (c || (t.fillStyle(s ? 16777215 : SHADOW_COLOR, 1).fillRect(a - i - 2, o - i - 2, r + 4, r + 4), t.fillStyle(HERO_COLOR, 1).fillRect(a - i - 1, o - i - 1, r + 2, r + 2), t.fillStyle(15916170, 1).fillRect(a - i, o - i, r, r), t.fillStyle(12160814, 1), t.fillRect(a - i - 1, o - i - 3, 3, 3).fillRect(a + i - 1, o - i - 3, 3, 3), this.drawEyes(a, o, n.heading, 1)), (n.shield+(n.fieldShield??0)) > 0 && !(n.classId==='knight'&&this.warrior?.abilityActive) && (stampPriestWard(this.shieldArt,n,a,o) || this.shieldArt.stamp('barrier',a,o-2,0,25*vfxHeroScale(),29*vfxHeroScale(),.5))) {}
        if (n.dashCooldownLeft > 0) {
            let r = 1 - n.dashCooldownLeft / e.dashCooldown;
            t.lineStyle(1, 9425407, .8).beginPath();
            t.arc(a, o, e.leaderRadius + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * r, false);
            t.strokePath();
        }
    }
    drawEyes(e, t, n, r) {
        let i = Math.cos(n), a = Math.sin(n), o = -a, s = i;
        this.g.fillStyle(SHADOW_COLOR, r);
        for (let n of [-1, 1])
            this.g.fillRect(Math.round(e + i * 2 + o * 2 * n), Math.round(t + a * 2 + s * 2 * n), 1, 1);
    }
    drawDebug(e) {
        let t = this.dbg;
        if (t.clear(), !this.debug)
            return;
        let { squad: n } = this, r = n.leader, i = Math.max(1, Math.round(e.splitFirstDetachableIndex) - 1), a = n.headPath;
        if (a.length > 1) {
            t.lineStyle(1, 8947848, .6);
            t.beginPath();
            t.moveTo(a[0].x, a[0].y);
            for (let e = 1; e < a.length; e++)
                t.lineTo(a[e].x, a[e].y);
            t.strokePath();
        }
        let o = n.trail.points();
        t.lineStyle(1, 16772659, .95);
        t.beginPath();
        t.moveTo(r.x, r.y);
        for (let e = o.xs.length - 1; e >= 0 && e >= o.xs.length - 400; e--)
            t.lineTo(o.xs[e], o.ys[e]);
        t.strokePath();
        t.lineStyle(1, 3399167, .8).strokeCircle(r.x, r.y, n.lazyRadius());
        t.fillStyle(3399167, 1).fillRect(Math.round(n.pen.x) - 1, Math.round(n.pen.y) - 1, 2, 2);
        n.chain.forEach(e => t.fillStyle(16777215, 1).fillRect(Math.round(e.x), Math.round(e.y), 1, 1));
        t.lineStyle(1, 16777215, .9).strokeCircle(r.x, r.y, e.leaderRadius);
        t.lineStyle(1, 16733559, .6).strokeCircle(r.x, r.y, e.leaderRadius + e.splitLinkHitRadius);
        t.lineStyle(1, 16777215, .5).lineBetween(r.x, r.y, r.x + Math.cos(r.heading) * 30, r.y + Math.sin(r.heading) * 30);
        let s = r;
        n.chain.forEach((n, r) => {
            t.lineStyle(1, 16777215, .35).strokeCircle(n.x, n.y, e.unitRadius);
            let a = r >= i;
            t.lineStyle(a ? 2 : 1, a ? 5635976 : 16733525, a ? .9 : .5).lineBetween(s.x, s.y, n.x, n.y);
            s = n;
        });
        for (let e of n.groups)
            e.slots.forEach(n => t.lineStyle(1, 5614335, .8).strokeCircle(e.cx + n.x, e.cy + n.y, 2));
        for (let e of n.world.solids)
            t.lineStyle(1, 16755200, .6), e.kind === `rect` ? t.strokeRect(e.x, e.y, e.w, e.h) : t.strokeCircle(e.x, e.y, e.r);
    }
};
