// Loaded game textures and presentation profiles. Combat simulation and run saves remain independent.
var LAB_EFFECTS = {
 knight:'knight_bash shield control parry barrier field_bastion cast_knight aegis hammer_spin plasma_barrier paladin_barrier', warrior:'warrior_spin cleave cast_warrior stagger', swordsman:'samurai_arc cross parry dash cast_swordsman', rogue:'rogue_flurry dagger shadow smoke wound cast_rogue bomb_black bomb_red bomb_green bomb_blue bomb_blast', archer:'hunter_volley arrow fire_arrow arrow_impact snare field_trap pin cast_archer signal_flare', mage:'mage_tornado mage_breath orb fire fire_impact field_fire meteor heat cast_fire flame_pillar meteor_strike wax_pentagram fire_shield', priest:'holy_pillar holy holy_bolt holy_impact field_holy heal_plus revive aegis cast_holy light_dome priest_barrier', gunner:'rifle_skill bullet fire_bullet tracer shot bullet_impact quickdraw cast_gunner', bard:'bard_burst sound song song_impact field_song song_buff cast_song'
};
function animationLabCatalog(){
    const heroes=rosterOrder.flatMap(cls=>Object.entries(spriteFrames).filter(([key])=>key===cls||key.endsWith('_'+cls)).map(([key,frames])=>{
        const kind=key===cls?'standing':key.slice(0,-cls.length-1), native=PIXEL_CLIPS[key];
        return {id:key,cls,kind,count:frames.length,contact:native&&/(basic|skill|f_fire|f_finish|f_trap)/.test(kind)?native.contact:null,ms:frames.length*(kind==='walk'?100:native?75:100),vfx:false};
    }));
    const effects=Object.entries(VFX_CLIPS).map(([id,c])=>({id,cls:'',kind:'effect',count:c.ends.length,contact:null,ms:c.ms,vfx:true}));
    return {heroes,effects};
}
function heroLabPivot(key){
    if(key==='attack_warrior')return [.5,(125-186/3.65)/128];
    const walk=key.startsWith('walk_')?walkInfo[key.slice(5)]:null;
    return walk?[walk.ox,walk.oy]:[.5,.5];
}
var AnimationLabScene = class extends PhaserEngine.Scene {
    constructor(){super('AnimationLab');}
    closeLab(data){
        if(!data?.returnScene){this.scene.start('MainMenu');return;}
        this.scene.stop();
        this.scene.wake(data.returnScene);
    }
    create(data){
        if(!data?.gallery){this.createCombatLab(data);return;}
        const catalog=animationLabCatalog();
        const root=document.createElement('section');root.id='animation-lab';root.lang='en';
        root.innerHTML=`<header class="al-header"><div><small>VUPLINE STUDIO / RC37.68</small><h1>Animation Lab</h1><p>Original in-game frames · no combat simulation</p></div><button data-al="combat">Combat preview</button><button data-al="exit">Back / Esc</button></header>
        <nav class="al-toolbar"><label>View <select data-al="view"><option value="roster">All 9 classes</option><option value="clips">All character clips</option><option value="effects">All VFX</option></select></label><label>Class <select data-al="class"><option value="all">All classes</option></select></label><label>Compare <select data-al="compare"><option value="custom">Individual clips</option><option value="walk">Walk</option><option value="idle">Idle</option><option value="basic_move">Attack moving</option><option value="basic_hold">Attack standing</option><option value="skill_move">Skill moving</option><option value="skill_hold">Skill standing</option><option value="down">Downed</option><option value="leader">Leader</option></select></label><label>Speed <select data-al="speed"><option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label><label>Scale <select data-al="scale"><option value="4">Game ×4</option><option value="6" selected>Game ×6</option><option value="1">Game ×1</option><option value="raw">Source fit</option></select></label><label>Ground <select data-al="ground"><option value="forest">Forest</option><option value="dark">Dark</option><option value="checker">Alpha grid</option></select></label><button data-al="flip">Face left</button><button data-al="pause">Pause</button><button data-al="prev" title="Previous frame">← Frame</button><button data-al="next" title="Next frame">Frame →</button><button data-al="restart">Restart</button></nav><div class="al-summary" aria-live="polite"></div><div class="al-grid"></div><footer>Space: play/pause · ←/→: frame step · Esc: back. Clip IDs and frame counts match loaded assets. Character timing and VFX size are inspection defaults; VFX uses source frame timing. Compare uses available fallback art; the exact clip ID is always shown.</footer>`;
        document.body.append(root);
        const get=(key)=>/** @type {HTMLSelectElement} */(root.querySelector(`[data-al="${key}"]`));
        const inspector=document.createElement('div');inspector.className='al-toolbar al-inspector';
        inspector.innerHTML='<label>Edit clip <select data-al="target"></select></label><label>Preview loop <input data-al="loop" type="checkbox" checked></label><label>FPS <input data-al="fps" type="number" min="0" max="60" value="0" title="0 uses the source timing"></label><label>Custom pivot <input data-al="pivot" type="checkbox"></label><label>Pivot X % <input data-al="pivotx" type="number" min="0" max="100" value="50"></label><label>Pivot Y % <input data-al="pivoty" type="number" min="0" max="100" value="50"></label><label>Scale × <input data-al="size" type="number" min=".25" max="3" step=".05" value="1"></label><label>VFX X <input data-al="anchorx" type="number" min="-180" max="180" value="0"></label><label>VFX Y <input data-al="anchory" type="number" min="-180" max="180" value="0"></label><label>Preview contact VFX <select data-al="contactfx"><option value="">None</option></select></label><button data-al="contact">Go to contact</button>';
        root.querySelector('.al-toolbar').after(inspector);
        const effects=get('contactfx'),target=get('target');
        for(const [type,clips] of Object.entries(catalog)){
            const group=document.createElement('optgroup');group.label=type==='heroes'?'Character clips':'Effects';
            for(const clip of clips){
                group.append(new Option(clip.id,type+':'+clip.id));
                if(clip.vfx)effects.add(new Option(clip.id,clip.id));
            }
            target.append(group);
        }
        let draft=structuredClone(animationLabProfile.current());
        const field=key=>Number(get(key).value)||0;
        const checkbox=key=>/** @type {HTMLInputElement} */(inspector.querySelector(`[data-al="${key}"]`));
        const checked=key=>checkbox(key).checked;
        const mapFor=d=>d.vfx?draft.effects:draft.clips;
        const profileFor=d=>mapFor(d)[d.id];
        const targetClip=()=>{
            const [type,id]=target.value.split(':');
            return catalog[type].find(d=>d.id===id);
        };
        const fps=d=>profileFor(d)?.fps??0;
        const duration=d=>fps(d)?d.count*1000/fps(d):d.ms;
        const grid=root.querySelector('.al-grid'),summary=root.querySelector('.al-summary');
        for(const cls of rosterOrder){const opt=document.createElement('option');opt.value=cls;opt.textContent=HERO_CLASSES[cls].name;get('class').append(opt);}
        let paused=false,flip=false,active=true,raf=0,last=performance.now();
        /** @type {Array<any>} */ let cards=[];
        const selected=new Map();
        const compareKinds={walk:['walk'],idle:['pl_idle','idle','standing'],basic_move:['pl_basic_move','attack_move','attack'],basic_hold:['pl_basic_hold','attack'],skill_move:['pl_skill_move','attack_move','attack'],skill_hold:['pl_skill_hold','deployed'],down:['pl_down','grave'],leader:['leader']};
        const bg=()=>get('ground').value;
        const frameKey=(d,i)=>d.vfx?'vfx_'+d.id+'_'+i:spriteTextureKey(d.id,i);
        const draw=(card)=>{
            const {d,canvas,ctx}=card,frame=card.frame;
            const key=frameKey(d,frame);
            const tex=this.textures.exists(key)?this.textures.get(key):null;
            ctx.clearRect(0,0,canvas.width,canvas.height);
            if(tex){
                const im=tex.getSourceImage(),w=im.width,h=im.height,zoom=get('scale').value;
                let factor=zoom==='raw'?Math.min((canvas.width-14)/w,(canvas.height-14)/h,1):Number(zoom);
                const profile=profileFor(d);
                if(zoom!=='raw'){
                    if(d.vfx){const l=vfxLayout(d.id,54,54,profile??null);factor*=l.width/w;}
                    else {factor*=(profile?.scale??1)*spriteScale(d.cls)*(d.id.startsWith('pl_')?3:d.id==='attack_warrior'?3.65:1);}
                }
                // A constant fit cap per clip preserves frame-to-frame scale and avoids clipped art.
                factor=Math.min(factor,(canvas.width-6)/card.maxW,(canvas.height-6)/card.maxH);
                const dw=Math.max(1,Math.round(w*factor)),dh=Math.max(1,Math.round(h*factor));
                ctx.imageSmoothingEnabled=!!(d.vfx&&VFX_CLIPS[d.id]?.smooth);
                ctx.save();ctx.translate(canvas.width/2,canvas.height/2);if(flip&&!d.vfx)ctx.scale(-1,1);
                const layout=d.vfx?vfxLayout(d.id,54,54,profile??null):null;
                const origin=profile?.pivot??(layout?[layout.ox,layout.oy]:heroLabPivot(d.id));
                const anchor=d.vfx?profile?.attachment??[0,0]:[0,0];
                ctx.drawImage(im,Math.round(anchor[0]-dw*origin[0]),Math.round(anchor[1]-dh*origin[1]),dw,dh);
                const fxId=effects.value,fx=VFX_CLIPS[fxId],age=card.elapsed-frameTime(d,d.contact??0);
                if(!d.vfx&&fx&&age>=0&&age<fx.ms){
                    const index=fx.ends.findIndex(end=>age/fx.ms<end),k='vfx_'+fxId+'_'+index;
                    if(this.textures.exists(k)){
                        const image=this.textures.get(k).getSourceImage(),fxProfile=draft.effects[fxId];
                        const size=vfxLayout(fxId,54,54,fxProfile??null),[x,y]=fxProfile?.attachment??[0,0];
                        ctx.drawImage(image,x-size.width*size.ox,y-size.height*size.oy,size.width,size.height);
                    }
                }
                ctx.strokeStyle='#c9a464';ctx.lineWidth=1;
                for(const [x,y] of [[0,0],anchor]){
                    ctx.beginPath();ctx.moveTo(x-5,y+.5);ctx.lineTo(x+5,y+.5);ctx.moveTo(x+.5,y-5);ctx.lineTo(x+.5,y+5);ctx.stroke();
                }
                ctx.restore();
            }
            card.counter.textContent=`${frame+1} / ${d.count}${d.contact===frame?' · CONTACT':''}${tex?'':' · MISSING TEXTURE'}`;
            card.counter.classList.toggle('contact',d.contact===frame);card.slider.value=String(frame);
        };
        const pause=(value)=>{paused=value;get('pause').textContent=paused?'Play':'Pause';};
        const makeCard=(d,choices)=>{
            const el=document.createElement('article');el.className='al-card';
            el.style.setProperty('--class-color',d.cls?'#'+HERO_CLASSES[d.cls].color.toString(16).padStart(6,'0'):'#baaa8c');
            const title=document.createElement('h2');title.textContent=d.cls?HERO_CLASSES[d.cls].name:d.id;el.append(title);
            if(choices){const sel=document.createElement('select');sel.setAttribute('aria-label',`${d.cls} clip`);for(const entry of choices){const opt=document.createElement('option');opt.value=entry.id;opt.textContent=entry.kind+' ('+entry.count+')';sel.append(opt);}sel.value=d.id;el.append(sel);sel.onchange=()=>{selected.set(d.cls,sel.value);get('compare').value='custom';card.d=choices.find(e=>e.id===sel.value);resetCard(card);};}
            const label=document.createElement('div');label.className='al-id';el.append(label);
            const edit=document.createElement('button');edit.type='button';edit.textContent='Edit this clip';el.append(edit);
            edit.onclick=()=>{target.value=(card.d.vfx?'effects:':'heroes:')+card.d.id;syncTarget();target.focus();};
            const canvas=document.createElement('canvas');canvas.width=440;canvas.height=224;canvas.dataset.ground=bg();el.append(canvas);
            const meta=document.createElement('div');meta.className='al-meta';const counter=document.createElement('span');const slider=document.createElement('input');slider.type='range';slider.min='0';slider.setAttribute('aria-label','Frame');meta.append(counter,slider);el.append(meta);
            const card={d,canvas,ctx:canvas.getContext('2d'),counter,slider,label,frame:0,elapsed:0};
            slider.oninput=()=>{pause(true);card.frame=Number(slider.value);card.elapsed=frameTime(card.d,card.frame);draw(card);};
            grid.append(el);cards.push(card);resetCard(card);
        };
        const frameTime=(d,i)=>d.vfx&&!fps(d)?(i?VFX_CLIPS[d.id].ends[i-1]*d.ms:0):i*duration(d)/d.count;
        const resetCard=(c)=>{c.maxW=1;c.maxH=1;for(let i=0;i<c.d.count;i++){const k=frameKey(c.d,i);if(this.textures.exists(k)){const im=this.textures.get(k).getSourceImage();c.maxW=Math.max(c.maxW,im.width);c.maxH=Math.max(c.maxH,im.height);}}c.frame=0;c.elapsed=0;c.label.textContent=c.d.id+(c.d.contact!==null?` · contact ${c.d.contact+1}`:'');c.slider.max=String(c.d.count-1);draw(c);};
        const render=()=>{
            cards=[];grid.replaceChildren();const mode=get('view').value,cls=get('class').value;
            const heroes=catalog.heroes.filter(d=>cls==='all'||d.cls===cls);
            grid.className='al-grid '+(mode==='roster'?'roster':'catalog');
            get('compare').disabled=mode!=='roster';
            if(mode==='roster')for(const c of rosterOrder){const choices=heroes.filter(d=>d.cls===c).sort((a,b)=>a.kind.localeCompare(b.kind));if(!choices.length)continue;const comparison=get('compare').value;const match=(compareKinds[comparison]??[]).map(kind=>choices.find(d=>d.kind===kind)).find(Boolean);const fallback=choices.find(d=>d.id===selected.get(c))??choices.find(d=>d.kind==='walk')??choices[0];makeCard(match??fallback,choices);if(comparison!=='custom'&&!match){const card=cards[cards.length-1];card.label.textContent+=' · no dedicated '+comparison+' clip';}}
            else if(mode==='clips')for(const d of heroes)makeCard(d,null);
            else for(const d of catalog.effects.filter(d=>cls==='all'||(LAB_EFFECTS[cls]??'').split(' ').includes(d.id)))makeCard(d,null);
            summary.textContent=`${cards.length} visible · ${catalog.heroes.length} character clips · ${catalog.effects.length} animated VFX`;
        };
        const step=(dir)=>{pause(true);for(const c of cards){c.frame=(c.frame+dir+c.d.count)%c.d.count;c.elapsed=frameTime(c.d,c.frame);draw(c);}};
        const update=now=>{
            if(!active)return;
            const dt=Math.min(100,now-last);last=now;
            if(!paused){
                for(const c of cards){
                    const d=c.d,ms=duration(d),next=c.elapsed+dt*Number(get('speed').value);
                    c.elapsed=checked('loop')?next%ms:Math.min(ms-.001,next);
                    const i=d.vfx&&!fps(d)?VFX_CLIPS[d.id].ends.findIndex(end=>c.elapsed/ms<end):Math.floor(c.elapsed/ms*d.count);
                    const frame=clamp(i,0,d.count-1);
                    if(frame!==c.frame||effects.value){c.frame=frame;draw(c);}
                }
            }
            raf=requestAnimationFrame(update);
        };
        const refresh=()=>{for(const card of cards){card.elapsed=frameTime(card.d,card.frame);draw(card);}};
        const syncTarget=()=>{
            const clip=targetClip(),profile=profileFor(clip);
            const defaultPivot=clip.vfx?vfxLayout(clip.id,54,54,null):null;
            const pivot=profile?.pivot??(defaultPivot?[defaultPivot.ox,defaultPivot.oy]:heroLabPivot(clip.id));
            get('fps').value=String(profile?.fps??0);get('size').value=String(profile?.scale??1);
            checkbox('pivot').checked=!!profile?.pivot;
            for(const [key,value] of [['pivotx',pivot[0]*100],['pivoty',pivot[1]*100],
                ['anchorx',profile?.attachment?.[0]??0],['anchory',profile?.attachment?.[1]??0]]){
                get(key).value=String(value);
                get(key).disabled=key.startsWith('pivot')?!checked('pivot'):!clip.vfx;
            }
        };
        target.onchange=syncTarget;
        inspector.oninput=event=>{
            const key=/** @type {HTMLElement} */(event.target)?.dataset.al;
            if(['fps','size','pivot','pivotx','pivoty','anchorx','anchory'].includes(key)){
                const clip=targetClip(),pivot=checked('pivot');
                mapFor(clip)[clip.id]={fps:clamp(field('fps'),0,60),scale:clamp(field('size'),.25,3),
                    pivot:pivot?[clamp(field('pivotx')/100,0,1),clamp(field('pivoty')/100,0,1)]:null,
                    attachment:clip.vfx?[clamp(field('anchorx'),-180,180),clamp(field('anchory'),-180,180)]:null};
                if(key==='pivot')syncTarget();
            }
            refresh();
        };
        get('contact').onclick=()=>{pause(true);for(const card of cards){card.frame=card.d.contact??0;card.elapsed=frameTime(card.d,card.frame);draw(card);}};
        const actions=document.createElement('div');actions.className='al-toolbar lab-actions';inspector.after(actions);
        labAction(actions,'Preview',()=>{cards.forEach(resetCard);pause(false);});
        installLabProfileActions(actions,animationLabProfile,'efb-animation-presentation.json',()=>draft,value=>{
            draft=structuredClone(value);syncTarget();refresh();
        });
        syncTarget();
        const exit=()=>this.closeLab(data);
        get('combat').onclick=()=>this.scene.restart({gallery:false,returnScene:data?.returnScene});get('exit').onclick=exit;get('view').onchange=render;get('class').onchange=render;get('compare').onchange=render;
        get('scale').onchange=()=>cards.forEach(draw);get('ground').onchange=()=>cards.forEach(c=>c.canvas.dataset.ground=bg());
        get('flip').onclick=()=>{flip=!flip;get('flip').textContent=flip?'Face right':'Face left';cards.forEach(draw);};
        get('pause').onclick=()=>pause(!paused);get('prev').onclick=()=>step(-1);get('next').onclick=()=>step(1);get('restart').onclick=()=>cards.forEach(resetCard);
        const onKey=(e)=>{if(e.key==='Escape'){e.preventDefault();exit();return;}if(['INPUT','SELECT','BUTTON'].includes(/** @type {HTMLElement} */(e.target)?.tagName))return;if(e.code==='Space'){e.preventDefault();pause(!paused);}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1);}};
        window.addEventListener('keydown',onKey);
        this.events.once('shutdown',()=>{active=false;cancelAnimationFrame(raf);window.removeEventListener('keydown',onKey);root.remove();});
        render();raf=requestAnimationFrame(update);
    }
    // A separate, disposable simulation drives the actual production renderers and event VFX.
    createCombatLab(data){
        const cls=rosterOrder.includes(data?.cls)?data.cls:rosterOrder[0];
        const actions={skill_hold:'Skill · deployed',skill_move:'Skill · moving',basic_hold:'Basic attack · standing',basic_move:'Basic attack · moving',leader:'Leader ability · F',passive:'Passive',walk:'Walk',idle:'Idle',down:'Fall / downed',death:'Final death',revive:'Fall / revive'};
        const action=Object.hasOwn(actions,data?.action)?data.action:'skill_hold';
        const face=data?.face===-1?-1:1, dir=face===1?0:Math.PI;
        const root=document.createElement('section');root.id='combat-animation-lab';
        root.innerHTML=`<header><div><small>VUPLINE STUDIO / RC37.68</small><h1>Animation Lab · Combat</h1><p>Actual combat sprites, hit effects, projectiles, fields and audio</p></div><button data-cal="gallery">Raw clips / VFX gallery</button><button data-cal="exit">Back · Esc</button></header><nav><label>Class <select data-cal="class"></select></label><label>Action <select data-cal="action"></select></label><label>Speed <select data-cal="speed"><option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label><label>Zoom <select data-cal="zoom"><option value="1.4">1.4×</option><option value="2.5">2.5×</option><option value="4" selected>4×</option><option value="6">6×</option></select></label><button data-cal="flip">Face ${face===1?'left':'right'}</button><button data-cal="pause">Pause</button><button data-cal="restart">Replay</button></nav><aside><strong data-cal="status"></strong><div data-cal="events"></div><p data-cal="note"></p></aside>`;
        document.body.append(root);
        const get=k=>/** @type {HTMLSelectElement} */(root.querySelector(`[data-cal="${k}"]`));
        for(const c of rosterOrder){const o=document.createElement('option');o.value=c;o.textContent=HERO_CLASSES[c].name;get('class').append(o);}
        for(const [k,v] of Object.entries(actions)){const o=document.createElement('option');o.value=k;o.textContent=v;get('action').append(o);}
        get('class').value=cls;get('action').value=action;
        if(data?.speed)get('speed').value=data.speed;if(data?.zoom)get('zoom').value=data.zoom;
        const x=700,y=400, arena={...createSandboxArena(),solids:[],spawn:{x:x-105*face,y:y+48,heading:dir}};
        drawArena(this,arena);createEnemyTextures(this);
        const sim=this.sim=new Simulation(loadMovementSettings(),arena,2026),q=sim.squad,h=q.leader;
        sim.autoSpawn=false;q.tactical=true;q.godMode=false;
        const isLeader=action==='leader', passive=action==='passive', held=action==='skill_hold'||action==='basic_hold'||action==='idle', moving=action==='walk'||action.endsWith('_move')||(isLeader&&['knight','warrior','swordsman','archer','mage','rogue'].includes(cls));
        sim.warrior.setEnabled(isLeader);
        // Пасивка — на лідері: мобы в лабі завжди цілять у лідера, тож так видно, як вона спрацьовує.
        const u=isLeader||passive?h:q.addUnit(cls);if(isLeader||passive){h.classId=cls;h.id='leader';}
        Object.assign(u,{x,y,heading:dir,speed:0,atkCd:action.startsWith('basic')?0:999,skillCd:action.startsWith('skill')?0:999,skillProbe:0,hurtGrace:0,unsettled:false});
        if(!isLeader&&!passive){h.atkCd=999;h.skillCd=999;h.speed=0;}
        if(held){q.sendTail(x,y);const group=q.groups.at(-1);if(group){Object.assign(u,{x,y,heading:dir});q.deployTravel(group);group.launchLocked=false;group.leftContact=true;}}
        let rescueAlly=null;
        if(cls==='priest'||cls==='bard'||isLeader){const ally=q.addUnit(cls==='knight'?'warrior':'knight');if(ally)Object.assign(ally,{x:x-26*face,y:y+24,atkCd:999,skillCd:cls==='bard'&&isLeader?1.1:999,hp:Math.round(ally.maxHp*.45),unsettled:false});if(ally&&isLeader&&cls==='priest'){rescueAlly=ally;q.damageUnit(ally,ally.hp+100,'lab');}}
        Object.assign(u,{x,y,heading:dir});
        const fight=action.startsWith('basic')||action.startsWith('skill')||isLeader||passive;
        // Пасивка розбійниці: 2 каменометники стріляють у неї; «Реакція» готова одразу й знову за 1.5 с після кожного удару.
        const roguePassive=passive&&cls==='rogue';
        if(roguePassive){Object.assign(u,{atkCd:999,rogueReact:true,rogueStealth:true,rogueTimer:99});
            for(const [dx,dy] of [[70,-22],[64,26]]){const e=sim.enemies.spawn('koboldSlinger',x+face*dx,y+dy);if(e){e.hp=e.maxHp=400;e.hitCd=0;}}
            sim.enemies.rebuildGrid();}
        else if(fight){const ranged=['archer','mage','gunner','bard','priest'].includes(cls),near=action==='skill_hold'?18:action.startsWith('basic')&&ranged?55:action.startsWith('basic')?14:25;
            for(let i=0;i<(action.startsWith('basic')?1:4);i++){const e=sim.enemies.spawn('gnollRaider',x+face*(near+i*11),y+(i%2?10:0));if(e){e.hp=e.maxHp=action.startsWith('basic')?120:180;e.hitCd=999;}}
            sim.enemies.rebuildGrid();
        }
        // Same production renderer stack, not a recreated canvas preview.
        const view=new SquadView(this,q,sim.warrior),ev=new CombatView(this,sim),cv=new EnemyView(this,sim);
        this.cameras.main.setBackgroundColor('#3b3421').setZoom(Number(get('zoom').value)).centerOn(x+20*face,y);
        spawnHitParticles(this,sim.bus,null);bindCombatAudio(this,sim.bus);
        let elapsed=0,acc=0,paused=false,finished=false,didFall=false,didRevive=false,events=[];
        let rearm=0;
        const deathAction=['down','death','revive'].includes(action), duration=passive?12:action==='death'?4.2:action==='revive'?4:action==='down'?3:isLeader?7:action.startsWith('skill')?6:action==='walk'||action==='idle'?3:4;
        this.labEvents=[];
        for(const name of ['attack','classSkill','abilityStart','abilityEnd','projectileImpact','unitDown','unitDied','unitRevived','heal','damage','sweepHit','meteorImpact'])sim.bus.on(name,e=>{this.labEvents.push({name,cls:e.classId,unitId:e.unitId});events.push(`${elapsed.toFixed(2)}s ${name}${e.classId?' · '+e.classId:''}`);if(events.length>7)events.shift();});
        const redraw=()=>{view.renderAlpha=1;view.draw();ev.draw();cv.draw();const sprite=view.sprites.get(isLeader?0:u.id);get('status').textContent=`${HERO_CLASSES[cls].name} · ${actions[action]} · ${elapsed.toFixed(2)} / ${duration}s`;get('events').textContent=(sprite?.texture?.key??'No living sprite')+' | '+events.slice(-4).join(' | ');};
        const note=roguePassive?'Rogue passive: 2 kobold slingers shoot the rogue. Reaction negates the stone → teleport behind the thrower as a black silhouette → 0.5 s → empowered AA (crit ×2) → 0.5 s → teleport back. Reaction re-arms 1.5 s later.':deathAction?(!pixelClip(u,'down')?'No native down clip: showing existing in-game fallback. ':'')+(action==='death'?'Fall, then shortened downed timer and actual death event. No separate death clip exists.':action==='revive'?'Fall then actual pickup/revive.':'Native fall and persistent downed pose.'):(action.startsWith('skill')&&!PIXEL_CLIPS['pl_'+(held?'skill_hold':'skill_move')+'_'+u.classId]?'No dedicated skill clip in assets: showing actual in-game cast fallback and VFX.':'Uses the live game animation and effect pipeline.');
        get('note').textContent=note;
        const step=()=>{const dt=FIXED_DT;elapsed+=dt;sim.time=elapsed;
            if(moving&&!didFall){const before={x:u.x,y:u.y};u.x+=face*63*dt*(elapsed<2.4?1:0);u.speed=elapsed<2.4?63:0;if(isLeader)q.prevHead=before;else q.motionOrigins.set(u,before);}
            else{if(isLeader)q.prevHead={x:u.x,y:u.y};else q.motionOrigins.set(u,{x:u.x,y:u.y});}
            if(deathAction&&!didFall&&elapsed>=.45){didFall=true;q.damageUnit(u,u.hp+100,'lab');}
            if(action==='death'&&didFall&&elapsed>2.15&&q.fallen.includes(u))u.downTimeLeft=Math.min(u.downTimeLeft,dt);
            if(action==='revive'&&didFall&&!didRevive&&elapsed>1.65){didRevive=true;h.x=u.x;h.y=u.y;}
            if(rescueAlly){if(elapsed>1.25&&!didRevive){didRevive=true;h.x=rescueAlly.x;h.y=rescueAlly.y;}q.updateFallen(dt);}
            if(deathAction)q.updateFallen(dt);
            if(fight){sim.enemies.update(dt);sim.combat.update(dt);sim.warrior.update(dt,{ability:isLeader&&elapsed<.3});if(passive){sim.passives.update(dt);u.hurtGrace=Math.max(0,(u.hurtGrace??0)-dt);}}
            if(roguePassive&&!u.rogueReact&&!(u.rogueGone>0)){rearm+=dt;if(rearm>=1.5){rearm=0;u.rogueReact=true;u.rogueStealth=true;u.rogueTimer=99;}}
            else if(!deathAction)advanceHeroGait(q,u,dt);
        };
        const pause=v=>{paused=v;get('pause').textContent=v?'Play':'Pause';this.tweens.timeScale=v?0:Number(get('speed').value);};
        const tick=(time,delta)=>{if(!paused&&!finished){acc+=Math.min(delta,100)/1000*Number(get('speed').value);while(acc>=FIXED_DT&&elapsed<duration){step();acc-=FIXED_DT;}redraw();if(elapsed>=duration){finished=true;pause(true);get('pause').textContent='Replay';}}};
        this.labAdvance=(seconds)=>{pause(true);while(elapsed<Math.min(duration,seconds))step();redraw();};
        const restart=(over={})=>this.scene.restart({cls:get('class').value,action:get('action').value,face,speed:get('speed').value,zoom:get('zoom').value,returnScene:data?.returnScene,...over});
        get('class').onchange=()=>restart();get('action').onchange=()=>restart();get('speed').onchange=()=>{this.tweens.timeScale=paused?0:Number(get('speed').value);};get('zoom').onchange=()=>this.cameras.main.setZoom(Number(get('zoom').value)).centerOn(x+20*face,y);get('flip').onclick=()=>restart({face:-face});get('restart').onclick=()=>restart();get('pause').onclick=()=>finished?restart():pause(!paused);get('gallery').onclick=()=>this.scene.restart({gallery:true,returnScene:data?.returnScene});get('exit').onclick=()=>this.closeLab(data);
        const key=e=>{if(e.key==='Escape'){e.preventDefault();this.closeLab(data);}else if(e.code==='Space'&&!['INPUT','SELECT','BUTTON'].includes(e.target?.tagName)){e.preventDefault();finished?restart():pause(!paused);}};
        window.addEventListener('keydown',key);this.events.on('update',tick);this.events.once('shutdown',()=>{this.events.off('update',tick);window.removeEventListener('keydown',key);root.remove();this.tweens.timeScale=1;this.sim=null;this.labAdvance=null;this.labEvents=null;});
        redraw();
    }
};
