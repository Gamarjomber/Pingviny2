// Layout and component styles from Even Falcons Bleed · UI.zip.
function efbText(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
}
function efbFit(stage) {
    const canvas=gameInstance.canvas;
    function fit(){
        const bounds=canvas.getBoundingClientRect();
        stage.style.transform=`translate(${bounds.left}px,${bounds.top}px) scale(${bounds.width/SCREEN_WIDTH},${bounds.height/SCREEN_HEIGHT})`;
    }
    const observer=new ResizeObserver(fit);
    observer.observe(canvas);
    gameInstance.scale.on('resize',fit);
    fit();
    return ()=>{
        observer.disconnect();
        gameInstance.scale.off('resize',fit);
    };
}
function efbMount(scene, id = 'efb-stage') {
    const stage = document.createElement('div');
    stage.id = id;
    document.body.append(stage);
    const stopFit = efbFit(stage);
    scene.events.once('shutdown', () => {
        stopFit();
        stage.remove();
    });
    return stage;
}
function efbPortrait(kind,src='',alt='',mode='portrait'){
    const frame=document.createElement('div');
    frame.className='efb-portrait efb-portrait-'+kind+' efb-portrait-'+mode;
    const image=document.createElement('img');
    image.src=src;image.alt=alt;image.draggable=false;
    frame.append(image);
    if(kind==='dialogue'){
        const bezel=document.createElement('span');
        bezel.className='efb-dialogue-bezel';
        bezel.setAttribute('aria-hidden','true');
        frame.append(bezel);
    }
    return frame;
}
// Insets bound the visible figure in the approved portrait source, including antialiased edges.
function efbFigure(classId,kind,alt=''){
    const profile=HERO_DOSSIERS[classId];
    const frame=efbPortrait(kind,profile.portrait,alt,'full-body');
    frame.querySelector('img').style.setProperty('object-view-box','inset('+profile.figureInset+')');
    return frame;
}
function efbHeroFace(classId){
    const src=REACTION_PORTRAITS['portraits/'+classId+'_neutral.png'];
    return efbPortrait('face',src??HERO_DOSSIERS[classId]?.portrait,'','face');
}
const efbFeedbackAnimations=new WeakMap();
function efbFeedback(node,strength=1.36){
    if(!node||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    if(efbFeedbackAnimations.get(node)?.playState==='running')return;
    efbFeedbackAnimations.set(node,node.animate([{filter:'brightness('+strength+')'},{filter:'brightness(1)'}],{duration:245,easing:'ease-out'}));
}
const EFB_FALLEN_TITLE_MS=1600;
function efbInstallEventTitles(scene,hud){
    const node=lootEl('aside','efb-event-title');
    const title=lootEl('div','efb-event-name');
    const subtitle=lootEl('div','efb-event-subtitle');
    node.setAttribute('role','status');
    node.hidden=true;
    node.append(title,subtitle);
    hud.append(node);
    let active=null,pending=null;
    const stop=()=>{active=null;pending=null;node.hidden=true;};
    const show=(event,now)=>{
        active={...event,until:now+event.duration};
        title.textContent=event.title;
        subtitle.textContent=event.subtitle;
        node.hidden=false;
        node.getAnimations().forEach(animation=>animation.cancel());
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
            node.animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.8},{opacity:0}],
                {duration:event.duration,easing:'ease-in-out',fill:'forwards'});
        }
    };
    const announce=(title,priority,subtitle='',duration=2200)=>{
        if(!title)return;
        const now=performance.now();
        const event={title,subtitle,priority,duration,expires:now+3100};
        if(!active||active.until<=now||active.priority<priority){
            if(pending&&pending.priority<=priority)pending=null;
            show(event,now);
        }else if(active.title!==title&&(!pending||pending.priority<=priority))pending=event;
    };
    const visited=new Set(scene.sim.expeditionVisited);
    const update=()=>{
        if(!scene.sim.gameOver&&scene.sim.expeditionVisited.size>visited.size){
            for(const id of scene.sim.expeditionVisited){
                if(visited.has(id))continue;
                visited.add(id);
                const zone=scene.sim.arena.zones.find(zone=>zone.id===id);
                if(zone?.pack)announce(tr('pv.territory.'+zone.pack),10);
            }
        }
        const now=performance.now();
        if(!active||active.until>now)return;
        const next=pending;
        stop();
        if(next&&next.expires>now)show(next,now);
    };
    const bossName=({defId})=>ENEMY_DEFS[defId]?.bossTier?tr('pv.boss.'+defId):'';
    const off=[
        scene.sim.bus.on('unitDied',({name})=>{
            if(name&&!scene.sim.gameOver)announce(tr('pv.event.fallen',displayReactionName({name})),30);
        }),
        scene.sim.bus.on('enemySpawned',event=>{
            if(!scene.sim.gameOver)announce(bossName(event),20);
        }),
        scene.sim.bus.on('enemyDied',event=>{
            const name=bossName(event);
            if(name&&!scene.sim.gameOver)announce(tr('pv.event.fallen',name),25);
        }),
        scene.sim.bus.on('expeditionTitle',({name,chapter})=>{
            if(!scene.sim.gameOver)announce(name,10,chapter??'');
        }),
        scene.sim.bus.on('gameOver',event=>{
            stop();
            if(event?.reason!=='forestDeadline'&&scene.sim.squad.leader.dead){
                announce(tr('pv.event.wingFallen'),100,'',EFB_FALLEN_TITLE_MS);
            }
        }),
    ];
    scene.events.on('postupdate',update);
    scene.events.once('shutdown',()=>{
        off.forEach(unsubscribe=>unsubscribe());
        scene.events.off('postupdate',update);
    });
    if(scene.sim.arena.procedural)announce(tr('39'),10);
}
function efbInstallHud(scene, pauseButton) {
    const hud = efbMount(scene, 'efb-hud');
    efbInstallEventTitles(scene,hud);
    const chain = document.getElementById('chainbar');
    const originalParent = chain.parentElement;
    const originalNext = chain.nextSibling;
    hud.append(chain);
    pauseButton.className = 'efb-pause';
    pauseButton.setAttribute('aria-label', tr('479'));
    pauseButton.innerHTML = '<img src="@@EFB_UI:ui/p_b_pause.png@@" alt="">';
    hud.append(pauseButton);
    const clock = document.createElement('div');
    clock.className = 'efb-clock';
    const cooldowns = document.createElement('div');
    cooldowns.className = 'efb-cooldowns';
    cooldowns.innerHTML = '<div class="efb-command">⚑<span></span></div><div>✦<span></span></div><div>»<span></span></div>';
    const command = /** @type {HTMLElement} */ (cooldowns.children[0]);
    const ability = /** @type {HTMLElement} */ (cooldowns.children[1]);
    const dash = /** @type {HTMLElement} */ (cooldowns.children[2]);
    dash.setAttribute('aria-label', tr('414'));
    command.append(lootEl('kbd','efb-hud-key','LMB'));
    ability.append(lootEl('kbd','efb-hud-key','F'));
    dash.append(lootEl('kbd','efb-hud-key','Space'));
    const gear = document.createElement('div');
    gear.className = 'efb-equipped-hud';
    gear.append(lootEl('div'));
    const footer=document.createElement('div');footer.className='efb-hud-footer';
    const xpGroup=document.createElement('div');xpGroup.className='efb-hud-xp';
    const actions=document.createElement('div');actions.className='efb-hud-actions';
    const commandGroup=document.createElement('div');commandGroup.className='efb-hud-command';commandGroup.append(command);
    const left=document.createElement('div');left.className='efb-hud-left';left.append(commandGroup,gear);
    scene.efbHudLeft=left;
    if(scene.lootFeed)left.append(scene.lootFeed);
    actions.append(ability,dash);footer.append(left,xpGroup,actions);hud.append(clock,footer);
    command.setAttribute('aria-label',efbSettingText('deploy'));
    command.tabIndex=ability.tabIndex=dash.tabIndex=0;
    efbBindTooltip(ability,()=>{
        const cls=scene.sim.warrior.leaderClass;
        const card=lootEl('div','efb-perk-tooltip');
        card.append(lootEl('strong','',`F · ${tr('rc30.f.'+cls)}`),lootEl('p','',tr('rc30.desc.'+cls)));return card;
    });
    createTranceHud(scene, hud);
    gear.hidden = true;
    const gearSlots=new Map();
    const secondsText=new Intl.NumberFormat(GAME_NUMBER_LOCALE,{style:'unit',unit:'second',unitDisplay:'short'});
    const readyText={en:'Ready',ja:'発動可能',be:'Гатова',pl:'Gotowe',ru:'Готово',uk:'Готово'};
    let gearRevision=-1,hasLoot=false;
    function syncGear(loot){
        if(gearRevision===loot.rev&&hasLoot===loot.enabled)return;
        gearRevision=loot.rev;hasLoot=loot.enabled;
        const active=new Set();
        for(const hero of loot.enabled?loot.heroes():[]){
            for(const item of Object.values(hero.gear??{})){
                // Phoenix is the equipped effect whose trigger has its own recovery clock.
                if(item?.passive!=='phoenix')continue;
                active.add(item);
                let slot=gearSlots.get(item);
                if(!slot){
                    const node=lootEl('span','efb-trigger-item');
                    const label=lootEl('small','efb-trigger-status');
                    const progress=document.createElement('progress');
                    progress.max=LOOT_PASSIVES.phoenix.cooldown;
                    node.append(efbItemArt(item.base),label,progress);
                    node.tabIndex=0;
                    progress.setAttribute('aria-label',lootItemName(item));
                    efbBindTooltip(node,()=>lootItemCard(item));
                    gear.lastElementChild.append(node);
                    slot={node,label,progress,owner:null,lastOwner:null};
                    gearSlots.set(item,slot);
                }
                slot.owner=hero;
            }
        }
        for(const [item,slot] of gearSlots){
            if(active.has(item))continue;
            efbHideTooltip(slot.node);
            slot.node.remove();
            gearSlots.delete(item);
        }
        gear.hidden=!gearSlots.size;
    }
    function renderGear(loot,time){
        syncGear(loot);
        for(const [item,slot] of gearSlots){
            const hero=slot.owner;
            const remaining=Math.max(0,(hero.phoenixReadyAt??0)-time);
            const ready=remaining===0;
            const value=slot.progress.max-remaining;
            if(slot.progress.value!==value)slot.progress.value=value;
            const text=ready?'✓':Math.ceil(remaining).toLocaleString(GAME_NUMBER_LOCALE);
            if(slot.label.textContent!==text||slot.lastOwner!==hero){
                if(ready&&slot.lastOwner===hero&&slot.label.textContent!=='✓')efbFeedback(slot.node);
                slot.lastOwner=hero;
                slot.label.textContent=text;
                slot.node.classList.toggle('ready',ready);
                slot.node.setAttribute('aria-label',`${lootCatName(hero)} · ${lootItemName(item)} · ${ready?readyText[GAME_LANGUAGE]:secondsText.format(Math.ceil(remaining))}`);
            }
        }
    }
    let abilityClass='';
    let last = -1;
    const cooldownNumber=new Intl.NumberFormat(GAME_NUMBER_LOCALE,{minimumFractionDigits:1,maximumFractionDigits:1});
    function renderCooldown(slot, seconds, total) {
        const label = slot.firstElementChild;
        const text = seconds > 0 ? cooldownNumber.format(seconds) : '';
        if (label.textContent === text) return;
        if(!text&&label.textContent){
            efbFeedback(slot);
            slot.querySelector('.efb-ready-label')?.remove();
            const cue=lootEl('small','efb-ready-label',readyText[GAME_LANGUAGE]);
            cue.setAttribute('role','status');
            slot.append(cue);
            scene.time.delayedCall(1000,()=>cue.remove());
        }else if(text)slot.querySelector('.efb-ready-label')?.remove();
        label.textContent = text;
        label.style.background = text ? `conic-gradient(#000b ${Math.min(1, seconds / Math.max(total, .01))}turn, transparent 0)` : '';
    }
    function render() {
        if(!xpGroup.firstElementChild){const xp=document.getElementById('mastery-xp');if(xp)xpGroup.append(xp);}
        const time = Math.max(0, Math.floor(scene.sim.time));
        const { squad, warrior } = scene.sim;
        command.hidden = !squad.tactical;
        renderCooldown(command, squad.sendCd, COMMAND_SEND_COOLDOWN);
        ability.hidden = !warrior.enabled;
        if(abilityClass!==warrior.leaderClass){abilityClass=warrior.leaderClass;ability.setAttribute('aria-label',tr('rc30.f.'+abilityClass));}
        renderCooldown(ability, warrior.abilityCooldownLeft, warrior.abilityCooldown);
        renderCooldown(dash, squad.leader.dashCooldownLeft, squad.cfg.dashCooldown);
        renderGear(scene.sim.loot,scene.sim.time);
        if (time === last) return;
        last = time;
        clock.textContent = `${String(Math.floor(time / 60)).padStart(2, '0')}:${String(time % 60).padStart(2, '0')}`;
    }
    render();
    scene.events.on('postupdate', render);
    scene.events.once('shutdown', () => {
        scene.events.off('postupdate', render);
        scene.efbHudLeft=null;
        efbHideTooltip();
        originalParent.insertBefore(chain, originalNext?.parentNode === originalParent ? originalNext : null);
    });
}
function efbSavedSilhouette(unit) {
    const id = typeof unit === 'string' ? unit : unit.classId;
    const portrait = spriteFrames[id]?.[0];
    if (!portrait) return '';
    const color = hexColor(HERO_CLASSES[id].color);
    return `<div class="cat" style="width:34px;height:40px"><div style="background:${color};mask-image:url('${portrait}')"></div></div>`;
}
function efbShowMenu(scene) {
    const run = campaignState.storage.loadRun();
    const roster = run ? [run.leaderId, ...(run.roster ?? [])].filter(Boolean).slice(0, 4) : [];
    const stage = efbMount(scene);
    stage.innerHTML = `<div class="scr"><img src="@@EFB_UI:img/castle.png@@" style="position:absolute;right:0;top:0;height:1080px;width:1500px;object-fit:cover">
<div style="position:absolute;inset:0;background:url(@@EFB_UI:ui/leather.png@@) 0 0/920px 940px;-webkit-mask-image:linear-gradient(90deg,#000 36%,transparent 58%);mask-image:linear-gradient(90deg,#000 36%,transparent 58%)"></div>

<div style="position:absolute;left:120px;top:60px;bottom:50px;width:640px;display:flex;flex-direction:column">
<img src="@@EFB_UI:img/wordmark.png@@" alt="Even Falcons Bleed" style="width:500px;display:block">
<div style="height:40px"></div>
<button class="fx gold hov" data-ui="continue" ${run ? "" : "disabled"} style="--p:10px 18px;text-align:left"><div style="display:flex;justify-content:space-between;align-items:center"><div><div class="serif g" style="font-size:36px">▸ ${efbText(tr('menu.continue'))}</div><div style="font-size:17px;color:#b8a070;margin-top:2px">${run ? `${run.locationIndex + 1} / ${run.route.length}` : '&nbsp;'}</div></div><div style="display:flex;gap:6px">${roster.map(efbSavedSilhouette).join('')}</div></div></button>
<div class="serif" style="margin-top:30px;display:flex;flex-direction:column;gap:18px;font-size:32px">
<button class="menu-i" data-ui="newGame"><img src="@@EFB_UI:ui/p_arr_r.png@@">${efbText(tr('menu.new'))}</button><button class="menu-i" data-ui="endless"><img src="@@EFB_UI:ui/p_arr_r.png@@">${efbText(tr('menu.endless'))}</button></div>
<div style="height:1px;background:#50463a;margin:26px 0"></div>
<div style="display:flex;flex-direction:column;gap:14px;font-size:25px;color:#b9b2a8">
<button class="menu-i" data-ui="encyclopedia"><img src="@@EFB_UI:ui/p_arr_r.png@@">${efbText(tr('471'))}</button><button class="menu-i" data-ui="settings"><img src="@@EFB_UI:ui/p_arr_r.png@@">${efbText(tr('143'))}</button><button class="menu-i" data-ui="credits"><img src="@@EFB_UI:ui/p_arr_r.png@@">${efbText(tr('144'))}</button></div>
<div style="flex:1"></div><div style="display:flex;justify-content:space-between;font-size:18px"><button class="m hov" data-ui="exit">${efbText(tr('menu.exit'))}</button><span class="dim">Alpha ${efbText(window.__alphaVersion.split('-')[0])}</span></div></div></div>`;
    stage.addEventListener('click', event => {
        const button = (event.target instanceof Element ? event.target : null)?.closest('button[data-ui]');
        if (!(button instanceof HTMLButtonElement) || button.disabled || !scene.input.enabled || document.querySelector('.hero-dossier')) return;
        scene.activate(button.dataset.ui);
    });
}

const efbSettingsText = {
    sound: ['Sound','サウンド','Гук','Dźwięk','Звук','Звук'],
    gameplay: ['Gameplay','ゲームプレイ','Гульня','Rozgrywka','Игра','Гра'],
    controls: ['Controls','操作','Кіраванне','Sterowanie','Управление','Керування'],
    move: ['Move / aim','移動・照準','Рух і прыцэльванне','Ruch i celowanie','Движение и прицел','Рух і приціл'],
    deploy: ['Deploy a hero','仲間を派遣','Выслаць героя','Wyślij bohatera','Выслать героя','Вислати героя'],
    detach: ['Detach the last hero','最後尾の仲間を分離','Аддзяліць апошняга героя','Odłącz ostatniego bohatera','Отделить последнего бойца','Відділити останнього бійця'],
    ability: ['Leader ability','リーダーの能力','Здольнасць лідара','Zdolność dowódcy','Способность лидера','Здібність лідера'],
    dash: ['Dash','ダッシュ','Рывок','Zryw','Рывок','Ривок'],
    slow: ['Slow time','時間を遅くする','Запаволіць час','Zwolnij czas','Замедлить время','Сповільнити час'],
    highlight: ['Highlight deployed heroes','派遣した仲間を強調','Вылучыць высланых герояў','Podświetl wysłanych bohaterów','Подсветить высланных героев','Підсвітити висланих героїв'],
    squad: ['Squad','部隊','Атрад','Oddział','Отряд','Загін'],
    display: ['Display','画面','Экран','Ekran','Экран','Екран'],
    windowed: ['Windowed','ウィンドウ','У акне','W oknie','В окне','У вікні'],
    fullscreen: ['Fullscreen','全画面','На ўвесь экран','Pełny ekran','На весь экран','На весь екран'],
    pause: ['Pause / back','一時停止・戻る','Паўза / назад','Pauza / wstecz','Пауза / назад','Пауза / назад'],
};
function efbSettingText(key) {
    return efbSettingsText[key][LANGUAGE_ORDER.indexOf(GAME_LANGUAGE)];
}
function efbDisplaySlider(label, value) {
    const control = `<div class="bar efb-slider" style="--position:${value}%"><i style="width:${value}%;--t:#e3c25a"></i><img class="efb-slider-thumb" src="@@EFB_UI:ui/p_diamond.png@@" alt=""><input aria-label="${efbText(label)}" data-ui="effects-volume" type="range" min="0" max="100" value="${value}"></div>`;
    return `<div style="display:grid;grid-template-columns:280px 1fr 100px;align-items:center;gap:30px;margin-top:24px"><span>${efbText(label)}</span>${control}<span class="g" style="text-align:right">${value}%</span></div>`;
}
function efbRenderSettings(stage, back, allowLanguageChange) {
    function render() {
        stage.innerHTML = `<div class="scr"><div class="top"><span class="ttl">${efbText(tr("143"))}</span><span></span></div>
<div style="display:grid;grid-template-columns:minmax(0,1fr) 640px;gap:40px;padding:10px 140px 0">
<div class="efb-settings-leather" style="padding:6px 36px 30px"><div class="h">${efbText(efbSettingText('sound').toLocaleUpperCase(GAME_LANGUAGE))}</div>${efbDisplaySlider(tr("582"), Math.round(getCombatEffectsVolume()*100))}
<div class="h" style="margin-top:40px">${efbText(efbSettingText('gameplay').toLocaleUpperCase(GAME_LANGUAGE))}</div>
<div style="display:grid;grid-template-columns:280px 1fr;align-items:center;margin-top:16px"><span>${efbText(tr("585", "").trim())}</span><button data-ui="hints" style="display:flex;align-items:center;gap:18px"><img src="${campaignState.meta.hints?'@@EFB_UI:ui/p_tg_on.png@@':'@@EFB_UI:ui/p_tg_off.png@@'}" style="height:54px"><span class="${campaignState.meta.hints?'g':'m'}">${campaignState.meta.hints?efbText(tr('586')):efbText(tr('587'))}</span></button></div>
<div class="h" style="margin-top:40px">${efbText(tr('menu.language'))}</div>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;font-size:22px;text-align:center">${LANGUAGE_ORDER.map(language=>`<button class="fx ${language===GAME_LANGUAGE?'gold':'dk'} hov" data-language="${language}" ${allowLanguageChange?'':'disabled'} style="--p:4px;${language===GAME_LANGUAGE?'color:#e3c25a':''}">${language===GAME_LANGUAGE?'✓ ':''}${efbText(GAME_LANGUAGES[language])}</button>`).join('')}</div></div>
<div class="efb-settings-leather" style="padding:6px 30px 20px;height:fit-content"><div class="h">${efbText(efbSettingText('controls').toLocaleUpperCase(GAME_LANGUAGE))}</div>
<div class="efb-control-list">${[['Mouse','move'],['LMB','deploy'],['RMB','detach'],['F','ability'],['Space','dash'],['Shift','slow'],['Alt','highlight'],['L','squad'],['Esc','pause']].map(([k,d])=>`<span><span class="kc">${k}</span></span><span style="color:#b9b2a8">${efbText(efbSettingText(d))}</span>`).join('')}</div>
<div class="h" style="margin-top:22px">${efbText(efbSettingText('display'))}</div>
<div style="display:flex;gap:12px">${['windowed','fullscreen'].map(mode=>`<button class="fx dk hov" data-display="${mode}" aria-pressed="${mode===(document.fullscreenElement?'fullscreen':'windowed')}" ${mode==='fullscreen'&&!document.fullscreenEnabled?'disabled':''}>${efbText(efbSettingText(mode))}</button>`).join('')}</div>
<div class="dim" style="margin-top:26px;font-size:17px;border-top:1px solid #2b2927;padding-top:16px">${efbText(tr("588"))}</div></div></div>
<button class="hov" data-ui="back" style="position:absolute;left:64px;bottom:40px;font-size:22px"><span class="kc">Esc</span> ${efbText(tr("589"))}</button></div>`;
    }
    stage.oninput = event => {
        if (event.target.dataset.ui !== 'effects-volume') return;
        const control = event.target;
        setCombatEffectsVolume(Number(control.value)/100);
        const fill = /** @type {HTMLElement} */ (control.parentElement.firstElementChild);
        fill.style.width = control.value + '%';
        control.parentElement.style.setProperty('--position',control.value+'%');
        control.parentElement.nextElementSibling.textContent = control.value + '%';
    };
    stage.onclick = event => {
        const button = (event.target instanceof Element ? event.target : null)?.closest('button');
        if (!(button instanceof HTMLButtonElement) || button.disabled) return;
        if (button.dataset.display) {
            void setGameDisplayMode(button.dataset.display).then(()=>{
                if(!stage.querySelector('[data-display]'))return;
                const current=document.fullscreenElement?'fullscreen':'windowed';
                for(const option of stage.querySelectorAll('[data-display]'))option.setAttribute('aria-pressed',String(option.getAttribute('data-display')===current));
            });
        }
        if (button.dataset.language) chooseGameLanguage(button.dataset.language);
        if (button.dataset.ui === 'back') back();
        if (button.dataset.ui === 'hints') {
            campaignState.meta.hints = !campaignState.meta.hints;
            campaignState.saveMeta();
            render();
            (/** @type {HTMLElement} */ (stage.querySelector('[data-ui="hints"]')))?.focus();
        }
    };
    render();
}
function efbShowSettings(scene) {
    const stage = efbMount(scene);
    const back = () => {
        if (scene.input.enabled) transitionForAction(scene, 'Settings', 'back');
    };
    efbRenderSettings(stage, back, true);
    scene.input.keyboard.once('keydown-ESC', back);
}

function efbShowDefeat(scene,title,retries){
    if(title==='ui.defeat'&&scene.sim.squad.leader.dead){
        scene.time.delayedCall(EFB_FALLEN_TITLE_MS,()=>efbOpenDefeatCard(scene,title,retries));
    }else efbOpenDefeatCard(scene,title,retries);
}
function efbOpenDefeatCard(scene,title,retries){
    const overlay=document.getElementById('gameover');
    const card=lootEl('div','efb-defeat-card');
    const art=lootEl('img');art.src='@@EFB_UI:img/logo.png@@';art.alt='';
    const actions=lootEl('div','efb-defeat-actions');
    const menu=[tr('595'),()=>transitionTo(scene,'MainMenu')];
    for(const [label,action] of [...retries,menu]){
        actions.append(lootButton(label,action,false,label===retries[0][0]?'primary':''));
    }
    card.append(art,lootEl('h1','',tr(title)),actions);
    if(!overlay.classList.contains('show'))scene.events.once('shutdown',()=>{
        overlay.classList.remove('show');
        overlay.replaceChildren();
    });
    overlay.replaceChildren(card);
    overlay.classList.add('show');
    const focus=/** @type {HTMLElement} */ (actions.firstElementChild);
    focus.focus();
}
function efbOpenPause(scene) {
    if (scene.sim.gameOver || document.querySelector('#efb-pause-dialog') || dossierDialog || scene.sim.mastery.pending || scene.sim.loot.blocking || devPanelState.open || !scene.scene.isActive()) return;
    const dialog = document.createElement('dialog');
    dialog.id = 'efb-pause-dialog';
    dialog.setAttribute('aria-label', tr('479'));
    const stage = document.createElement('div');
    stage.id = 'efb-stage';
    dialog.append(stage);
    document.body.append(dialog);
    const previousFocus = document.activeElement;
    const stopFit = efbFit(stage);
    let settings = false, tools = false;
    const toolsLabel=({en:'Developer Tools',ja:'開発ツール',be:'Інструменты распрацоўшчыка',pl:'Narzędzia deweloperskie',ru:'Инструменты разработчика',uk:'Інструменти розробника'})[GAME_LANGUAGE];
    let armedAt = -Infinity;
    function remove() {
        stopFit();
        scene.events.off('shutdown', remove);
        dialog.close();
        dialog.remove();
    }
    function resume() {
        remove();
        scene.input.keyboard?.resetKeys();
        scene.scene.resume();
        if (previousFocus instanceof HTMLElement) previousFocus.focus();
    }
    function launchTool(key){
        remove();
        const back=()=>efbOpenPause(scene);
        if(key==='animation'){
            scene.events.once('wake',()=>requestAnimationFrame(back));
            scene.scene.launch('AnimationLab',{returnScene:scene.scene.key});
            scene.scene.sleep();
        }else scene.openDeveloperLab(key,back);
    }
    function renderTools(){
        tools=true;
        const card=dossierElement('div','efb-pause-card efb-dev-menu');
        card.append(dossierElement('h1','',toolsLabel));
        const nav=dossierElement('nav');
        for(const [key,label] of [['filter','Filter Lab'],['sound','Sound Lab'],['animation','Animation Lab']]){
            const button=dossierButton(label,()=>launchTool(key));button.dataset.pause=key;nav.append(button);
        }
        const back=dossierButton(tr('589'),renderPause);back.dataset.pause='back';nav.append(back);
        card.append(nav);
        const box=dossierElement('div','ov');box.append(card);stage.replaceChildren(box);
        stage.onclick=null;
        /** @type {HTMLElement} */ (nav.firstElementChild)?.focus();
    }
    function renderPause() {
        settings = tools = false;
        const links = [['resume',tr('474').replace(/\s*[·・]\s*Esc$/,'')], ['squad',tr('470')], ['settings',tr('143')], ...(isDeveloperMode()&&scene.openDeveloperLab?[['dev',toolsLabel]]:[]), ...(['Endless','SnakeDemo'].includes(scene.scene.key) ? [['menu',tr('472')]] : [])];
        stage.innerHTML = `<div class="ov"><div class="efb-pause-card">
<img src="@@EFB_UI:img/logo.png@@" alt=""><h1>${({en:'Pause',ja:'一時停止',be:'Паўза',pl:'Pauza',ru:'Пауза',uk:'Пауза'})[GAME_LANGUAGE]}</h1>
<nav>${links.map(([action,label])=>`<button data-pause="${action}"><span>${efbText(label)}</span>${action==='resume'?'<kbd>Esc</kbd>':''}</button>`).join('')}</nav></div></div>`;
        stage.onclick = event => {
            const target = event.target instanceof Element ? event.target.closest('button[data-pause]') : null;
            const action = target instanceof HTMLButtonElement ? target.dataset.pause : undefined;
            if (action === 'resume') resume();
            if (action === 'dev') renderTools();
            if (action === 'squad') {
                remove();
                scene.scene.resume();
                scene.events.emit('efb-open-squad');
            }
            if (action === 'settings') {
                settings = true;
                efbRenderSettings(stage, renderPause, false);
                if (stage.querySelector('[data-ui=back]') instanceof HTMLElement) /** @type {HTMLElement} */ (stage.querySelector('[data-ui=back]')).focus();
            }
            if (action === 'menu') {
                const now = performance.now();
                const button = target;
                if (now - armedAt > 3000) {
                    armedAt = now;
                    button.firstElementChild.textContent = tr('rc3747.menuConfirm');
                    const armed = armedAt;
                    setTimeout(() => { if (armedAt === armed && button.isConnected) button.firstElementChild.textContent = tr('472'); }, 3000);
                    return;
                }
                remove();
                scene.scene.start('MainMenu');
            }
        };
        (/** @type {HTMLElement} */ (stage.querySelector('[data-pause=resume]')))?.focus();
    }
    dialog.addEventListener('cancel', event => {
        event.preventDefault();
        if (settings||tools) renderPause();
        else resume();
    });
    dialog.addEventListener('keydown',event=>{
        event.stopPropagation();
        if(settings||!['ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
        const buttons=Array.from(stage.querySelectorAll('button[data-pause]'));
        const current=buttons.findIndex(button=>button===document.activeElement);
        const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:
            (current+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;
        event.preventDefault();
        /** @type {HTMLElement} */ (buttons[next])?.focus();
    });
    dialog.addEventListener('keyup',event=>event.stopPropagation());
    try { dialog.showModal(); }
    catch (error) { remove(); throw error; }
    renderPause();
    scene.input.keyboard?.resetKeys();
    scene.events.once('shutdown', remove);
    scene.scene.pause();
}

function efbEncyclopediaTabs(roster, detail) {
    const tabs = dossierElement('nav', 'tabs efb-enc-tabs');
    const panel = dossierElement('section', 'efb-enc-panel');
    const names = {
        classes: ['Classes','クラス','Класы','Klasy','Классы','Класи'], runs: ['Runs','ラン','Забегі','Rozgrywki','Забеги','Забіги'],
        chron: ['Chronicle','年代記','Хроніка','Kronika','Хроника','Хроніка'], items: ['Items','アイテム','Прадметы','Przedmioty','Предметы','Предмети'], best: ['Bestiary','怪物図鑑','Бестыярый','Bestiariusz','Бестиарий','Бестіарій']
    };
    const local = words => words[LANGUAGE_ORDER.indexOf(GAME_LANGUAGE)];
    const label = key => names[key][LANGUAGE_ORDER.indexOf(GAME_LANGUAGE)];
    let opened = false;
    let selectedItem = Object.keys(LOOT_ITEM_BASES)[0];
    function runs() {
        const checkpoint=campaignState.storage.loadRun();
        panel.replaceChildren();
        if(!checkpoint){panel.append(dossierElement('p','efb-enc-empty',tr('ui.noSavedJourney')));return;}
        const entry=dossierButton('',()=>{opened=!opened;runs();panel.querySelector('[data-checkpoint]')?.focus();},'efb-journal-entry');
        entry.dataset.checkpoint='';
        entry.setAttribute('aria-expanded',String(opened));
        const formation=dossierElement('span','efb-journal-formation');
        formation.innerHTML=[checkpoint.leaderId,...checkpoint.roster].filter(Boolean).map(efbSavedSilhouette).join('');
        entry.append(dossierElement('strong','',tr('menu.continue')),formation,
            dossierElement('span','',`${checkpoint.locationIndex+1} / ${checkpoint.route.length}`));
        panel.append(entry);
        if(opened)panel.append(dossierElement('p','efb-enc-empty',tr('196',checkpoint.locationIndex+1,checkpoint.route.length)));
    }
    function items() {
        const keys = [...Object.keys(LOOT_ITEM_BASES), ...Object.keys(LOOT_ARTIFACTS)];
        const cells = keys;
        panel.innerHTML = `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,35%);gap:26px;padding:20px 0"><div><div style="display:grid;grid-template-columns:repeat(10,1fr);gap:10px">${cells.map(key => `<button class="slot hov" data-item="${key}" aria-label="${efbText(lootItemName({base:key}))}" style="font-size:34px;${key===selectedItem?'outline:3px solid #e3c25a;outline-offset:-3px':''}"></button>`).join('')}</div></div><div class="fx" style="--p:30px;height:fit-content"><div style="display:flex;flex-direction:column;align-items:center;text-align:center"><div class="slot" style="width:150px;font-size:76px"></div><div class="serif" style="font-size:44px;margin-top:20px">${efbText(lootItemName({base:selectedItem}))}</div></div><div style="margin:28px 0;padding:16px 20px;background:#0006;border-left:4px solid #8fd18f;font-size:24px">${efbText(lootItemDesc({base:selectedItem}))}</div></div></div>`;
        for(const cell of panel.querySelectorAll('button[data-item]'))cell.append(efbItemArt(cell.getAttribute('data-item')));
        panel.querySelector('.fx .slot').append(efbItemArt(selectedItem));
        panel.querySelector('.fx').append(efbCatalogStats(selectedItem));
    }
    const views = {
        runs, items,
        chron: () => { panel.innerHTML = '<figure class="efb-chronicle-art"><img alt="" src="@@EFB_UI:img/castle.png@@"></figure>'; },
        best: () => { panel.innerHTML = `<div class="serif m" style="display:flex;align-items:center;justify-content:center;height:700px;font-size:40px">${local(['No entries','記録なし','Запісаў няма','Brak wpisów','Нет записей','Записів немає'])}</div>`; },
    };
    function select(key) {
        tabs.dataset.active = key;
        for (const button of tabs.children) {
            button.classList.toggle('on',button.dataset.enc===key);
            button.setAttribute('aria-selected',String(button.dataset.enc===key));
            button.tabIndex=button.dataset.enc===key?0:-1;
        }
        roster.hidden = detail.hidden = key !== 'classes';
        panel.hidden = key === 'classes';
        if (key !== 'classes') views[key]();
    }
    tabs.setAttribute('role','tablist');
    for (const key of Object.keys(names)) {
        const button = dossierButton(label(key), () => select(key));
        button.dataset.enc = key;
        button.setAttribute('role','tab');
        tabs.append(button);
    }
    tabs.addEventListener('keydown',event=>{
        const keys=Object.keys(names),i=keys.indexOf(tabs.dataset.active);
        const next=event.key==='Home'?0:event.key==='End'?keys.length-1:
            event.key==='ArrowRight'?(i+1)%keys.length:event.key==='ArrowLeft'?(i+keys.length-1)%keys.length:-1;
        if(next<0)return;
        event.preventDefault();event.stopPropagation();select(keys[next]);
        (/** @type {HTMLElement} */ (tabs.children[next])).focus();
    });
    panel.onclick = event => {
        const button = (event.target instanceof Element ? event.target : null)?.closest('button');
        if (!(button instanceof HTMLButtonElement)) return;
        if (button.dataset.item) {selectedItem = button.dataset.item; items(); (/** @type {HTMLElement} */ (panel.querySelector(`[data-item="${selectedItem}"]`)))?.focus();}
    };
    select('classes');
    return [tabs,panel];
}
