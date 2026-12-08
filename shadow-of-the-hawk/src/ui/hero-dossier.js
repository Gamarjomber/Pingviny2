var dossierDialog = null;
var dossierNumber = value => Number.isFinite(value) ? Number(value.toFixed(2)).toLocaleString(GAME_NUMBER_LOCALE) : '—';
var dossierSeconds = value => tr("394", dossierNumber(Math.max(0, value)));
var dossierReady = value => value > 0 ? dossierSeconds(value) : tr("395");
var dossierModNames = { damage: tr("396"), speed: tr("397"), turn: tr("398"), critMult: tr("399") };
function dossierEntries(scene) {
    if (!scene.sim) return Object.keys(HERO_DOSSIERS).map(classId => ({ key: classId, classId, state: tr("400") }));
    const q = scene.sim.squad;
    return [
        { key: 'leader', classId: q.leader.classId ?? scene.chainBar?.leaderClass ?? 'knight', state: tr("401"), unit: q.leader, leader: true },
        ...q.chain.map((unit, index) => ({ key: String(unit.id), classId: unit.classId, unit, state: index === 0 ? tr("402") : tr("403", index + 1), index })),
        ...q.groups.flatMap(group => group.units.map(unit => ({ key: String(unit.id), classId: unit.classId, unit, group, state: group.pendingJoin ? tr("405") : group.transit ? (GAME_LANGUAGE==='ru'?'В пути':'En route') : tr("406") }))),
        ...q.fallen.map(unit => ({ key: String(unit.id), classId: unit.classId, unit, state: tr("407") }))
    ];
}
function dossierElement(tag, className = '', text = '') {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
}
function dossierButton(text, callback, className = '') {
    const button = dossierElement('button', className, text);
    button.type = 'button';
    button.addEventListener('click', callback);
    return button;
}
function dossierSection(parent, heading) {
    const section = dossierElement('section', 'dossier-section');
    section.append(dossierElement('h3', '', heading));
    parent.append(section);
    return section;
}
function dossierStat(parent, name, value) {
    const row = dossierElement('div', 'dossier-stat');
    row.append(dossierElement('span', '', name), dossierElement('strong', '', String(value)));
    parent.append(row);
}
function dossierText(parent, text) { parent.append(dossierElement('p', '', text)); }
function unitStatsForDossier(q,entry) { return q && entry.unit && (!entry.leader || entry.unit.classId) && entry.unit.mode !== 'down' ? formationStats(q,entry.unit) : {damage:entry.leader && (entry.unit?.skillRally??0)>0?1.22:1,rate:1,range:1,healing:1}; }
function dossierAttack(parent, entry, scene) {
    const definition = HERO_CLASSES[entry.classId], attack = definition.attack;
    const section = dossierSection(parent, tr("408"));
    const sim = scene.sim, q = sim?.squad, config = q?.cfg ?? DEFAULT_SQUAD_CONFIG;
    const stats = unitStatsForDossier(q,entry);
    const damageMult = (q?.modifiers.get('damage') ?? 1) * stats.damage;
    if (entry.leader) {
        const w = sim.warrior;
        if (!entry.unit.classId || entry.unit.classId===`warrior`) {
        dossierStat(section, tr("409"), w.enabled ? `${dossierReady(w.slashCd)} / ${dossierSeconds(config.warriorWaveInterval)}` : tr("410"));
        dossierStat(section, tr("411"), `${dossierNumber(config.warriorWaveDamage * damageMult)} / ${dossierNumber(w.slashRange(entry.unit))}`);
        dossierStat(section, tr("412"), tr("413"));
        }
        dossierStat(section, tr("414"), entry.unit.dashTimeLeft > 0 ? tr("415", dossierSeconds(entry.unit.dashTimeLeft)) : `${dossierReady(entry.unit.dashCooldownLeft)} / ${dossierSeconds(config.dashCooldown)}`);
        dossierStat(section, 'F · '+tr('rc30.f.'+w.leaderClass), !w.enabled ? tr("417") : w.abilityActive ? tr("418", dossierSeconds(w.arts?.cur?.left??w.pathArt?.left??w.commandArt?.left??w.abilityTimeLeft)) : `${dossierReady(w.abilityCooldownLeft)} / ${dossierSeconds(w.abilityCooldown)}`);
        dossierText(section,tr('rc30.desc.'+w.leaderClass));
        if(!entry.unit.classId || entry.unit.classId===`warrior`){dossierText(section, tr("426"));return;}
    }
    dossierStat(section, tr("427"), attack.kind === 'heal' ? tr("333") : attack.kind === 'melee' ? tr("428") : tr("429"));
    if (attack.kind === 'heal') {
        dossierStat(section, tr("430"), `${dossierNumber(basicHealAmount(entry.unit, attack, null)*stats.healing*healMultOf(entry.unit))} + ${Math.round((attack.healMaxHp ?? 0)*100)}% HP`);
        dossierStat(section, tr("431"), `${dossierNumber(attack.range*stats.range)} / ${dossierSeconds(attack.interval/stats.rate)}`);
        const offense = definition.offense;
        if (offense) dossierStat(section, tr("432"), `${dossierNumber(offense.damage * damageMult)} / ${dossierNumber(offense.range*stats.range)} / ${dossierSeconds(offense.interval/stats.rate)}`);
    } else {
        dossierStat(section, tr("433"), dossierNumber(attack.damage * damageMult));
        dossierStat(section, tr("434"), dossierNumber(attack.range*stats.range));
        dossierStat(section, tr("435"), dossierSeconds(attack.interval/stats.rate));
        if (attack.kind === 'projectile') {
            dossierStat(section, tr("436"), attack.projectileSpeed);
            dossierStat(section, tr("437"), attack.pierce ?? 0);
        } else dossierStat(section, tr("438"), entry.classId === 'warrior' ? 1 : attack.maxTargets ?? 1);
    }
    if (entry.unit) dossierStat(section, tr("439"), entry.unit.mode === 'down' ? tr("440") : dossierReady(entry.unit.atkCd));
    dossierText(section, tr("441"));
}
function dossierBuffs(parent, scene, entry) {
    const section = dossierSection(parent, tr("442"));
    const q = scene.sim?.squad;
    if (!q || !entry.unit) { dossierText(section, tr("443")); return; }
    const list = statSources(q, entry.unit, entry.leader ? (entry.unit.classId || 'knight') : entry.classId);
    for (const s of list) dossierStat(section, s.name, s.text);
    let count = list.length;
    if (entry.leader && q.pickupBoostLeft > 0 && !q.abilitySpeed) { dossierStat(section, tr("hud.pickupBoost"), `+${dossierNumber(q.pickupBonus())} · ${dossierSeconds(q.pickupBoostLeft)}`); count++; }
    if (entry.leader && q.invulnerable) { dossierStat(section, tr("446"), dossierSeconds(q.leader.dashTimeLeft)); count++; }
    if (entry.leader && q.frontGuardHalfArc > 0) { dossierStat(section, tr("447"), `${Math.round(q.frontGuardHalfArc * 360 / Math.PI)}°`); count++; }
    if (entry.unit.hurtGrace > 0) { dossierStat(section, tr("448"), dossierSeconds(entry.unit.hurtGrace)); count++; }
    if (!count) dossierText(section, tr("449"));
}
// Стати класу з урахуванням усіх бафів: «зараз (база)»; змінені — позначені стрілкою.
function dossierClassStats(section, scene, entry) {
    const q = scene.sim?.squad, unit = entry.unit;
    if (!q || !unit || unit.mode === 'down') return;
    const st = effectiveStats(q, unit), fmt = (k, v) => (Math.round(v * 10) / 10) + (CLASS_STAT_UI[k].unit || '');
    for (const k of CLASS_STAT_KEYS) {
        if (k === 'hp') continue;
        const now = st.cur[k], base = st.base[k], diff = Math.abs(now - base) > .05;
        dossierStat(section, CLASS_STAT_UI[k].label, diff ? `${now > base ? '▲' : '▼'} ${fmt(k, now)} (${fmt(k, base)})` : fmt(k, now));
    }
}
function renderDossierDetail(parent, entry, scene) {
    parent.replaceChildren();
    const profile = HERO_DOSSIERS[entry.classId], definition = HERO_CLASSES[entry.classId], unit = entry.unit;
    const art = dossierElement('div', 'dossier-art');
    const img=efbFigure(entry.classId,'ornate',profile.name);
    if(entry.leader)art.append(dossierElement('div','dossier-art-mark',tr("451")));
    art.append(img,dossierElement('p','dossier-quote',`«${profile.motto}»`));
    art.style.setProperty('--hero-accent', `#${definition.color.toString(16).padStart(6,'0')}`);
    const info = dossierElement('div', 'dossier-info');
    if(unit)info.append(dossierElement('div','dossier-eyebrow',entry.state));
    info.append(dossierElement('h2', '', unit?.name ? `${displayReactionName(unit)} · ${profile.name}` : entry.leader ? tr("452") : profile.name), dossierElement('div', 'dossier-role', entry.leader ? tr("453") : profile.role));
    if (!unit) {
        const statsGrid=dossierElement('div','efb-class-stats');
        const attack=definition.attack;
        for (const [label,value,asset] of [
            [LT('stat.hp'),dossierNumber(definition.maxHp),'@@EFB_UI:ui/p_i_hp.png@@'],
            [LT('stat.damage'),dossierNumber(attack.damage ?? attack.healAmount),'@@EFB_UI:ui/p_i_dmg.png@@'],
            [tr('435'),dossierSeconds(attack.interval),'@@EFB_UI:ui/p_i_spd.png@@'],
            [tr('434'),dossierNumber(attack.range),'@@EFB_UI:ui/p_i_def.png@@']
        ]) {
            const tile=dossierElement('div');
            const name=dossierElement('div','m');
            const icon=dossierElement('img');icon.src=asset;icon.alt='';
            name.append(icon,document.createTextNode(label));
            tile.append(name,dossierElement('div','',value));statsGrid.append(tile);
        }
        info.append(statsGrid);
    }
    const stats = dossierSection(info, tr("455"));
    stats.classList.toggle('efb-overview-stats',!unit);
    dossierClassStats(stats, scene, entry);
    dossierStat(stats, unit ? tr("456") : tr("457"), unit ? `${dossierNumber(unit.hp)} / ${unit.maxHp}` : definition.maxHp);
    if (unit) {
        const hp = dossierElement('div', 'dossier-hp'); const fill = dossierElement('div'); fill.style.width = `${clamp(unit.hp / unit.maxHp * 100, 0, 100)}%`; hp.append(fill); stats.append(hp);
        if (entry.group && !scene.sim?.squad.tactical) dossierStat(stats, tr("458"), entry.group.pendingJoin ? tr("459") : entry.group.transit ? (GAME_LANGUAGE==='ru'?'После прибытия':'On arrival') : dossierSeconds(entry.group.timeLeft));
        if (unit.mode === 'down') dossierStat(stats, tr("460"), dossierSeconds(unit.downTimeLeft));
        if (entry.leader) dossierStat(stats, tr("461"), dossierNumber(unit.speed));
    }
    if (unit && scene.sim?.loot.enabled) {
        const gear = dossierElement('div','dossier-equipped');
        for (const slot of LOOT_GEAR_SLOTS) {
            const item = unit.gear?.[slot];
            const card = item ? lootItemCard(item) : dossierElement('div','loot-item empty',LT('none'));
            gear.append(card);
        }
        info.insertBefore(gear,stats);
    }
    const perks = Object.values(PERK_BY_ID).filter(def => def.cls === entry.classId || (def.cls === '*' && !PERK_FULL_CLASSES.has(entry.classId)));
    if (perks.length) {
        const section = dossierSection(info,`${tr('408')} · ${perks.length}`);
        const grid = dossierElement('div','dossier-perks');
        for (const perk of perks) {
            const level = perkRank(unit,perk.id);
            const card = dossierElement('article','fx dk');
            const icon = perkIconElement(perk.id,42);
            if (icon) card.append(icon);
            const body = dossierElement('div');
            body.append(dossierElement('strong','',perkText(perk.name)),dossierElement('small','',unit?`${level} / ${perk.max}`:LT('maxRank',perk.max)),dossierElement('p','',perkDescribe(perk,Math.max(1,level))));
            card.append(body);grid.append(card);
        }
        section.append(grid);
    }
    dossierAttack(info, entry, scene);
    dossierBuffs(info, scene, entry);
    dossierText(info, entry.leader ? tr('454') : profile.description);
    parent.append(art, info);
}
function openHeroDossier(scene) {
    if (dossierDialog) return;
    const entries = dossierEntries(scene);
    if (!entries.length) return;
    const dialog = dossierElement('dialog', 'hero-dossier efb-encyclopedia');
    dialog.setAttribute('aria-label', tr('469'));
    const header = dossierElement('header', 'dossier-header');
    const heading = dossierElement('div');
    const logo = dossierElement('img', 'efb-encyclopedia-logo');
    logo.src = '@@EFB_UI:img/logo.png@@';
    logo.alt = '';
    heading.append(logo,dossierElement('h1', '', tr('471')));
    const close = () => closeHeroDossier(true);
    const actions = dossierElement('div', 'dossier-actions');
    const back = dossierButton('', close, 'hov efb-dossier-back');
    back.append(dossierElement('span','kc','Esc'),document.createTextNode(' '+tr('589')));
    actions.append(back);
    header.append(heading, actions);
    const roster = dossierElement('nav', 'dossier-roster');
    roster.setAttribute('aria-label', tr('478'));
    const detail = dossierElement('main', 'dossier-detail');
    let selected = 0;
    const select = index => {
        selected = index;
        for (const [i, child] of Array.from(roster.children).entries()) child.setAttribute('aria-pressed', String(i === index));
        renderDossierDetail(detail, entries[index], scene);
    };
    entries.forEach((entry, index) => {
        const p = HERO_DOSSIERS[entry.classId];
        const button = dossierButton('', () => select(index), 'dossier-tab');
        const thumb=efbHeroFace(entry.classId);
        button.style.setProperty('--class-ink','#'+HERO_CLASSES[entry.classId].color.toString(16).padStart(6,'0'));
        const labels = dossierElement('div');
        labels.append(dossierElement('strong', '', displayReactionName(entry.unit) || (entry.leader ? tr("401") : p.name)));
        if(entry.unit)labels.append(dossierElement('small','',entry.state));
        button.append(thumb, labels);
        button.dataset.hero = entry.key; roster.append(button);
    });
    const [tabs, panel] = efbEncyclopediaTabs(roster, detail);
    dialog.append(header, tabs, roster, detail, panel);
    // Build the initial detail before pausing: a rendering failure must not strand a run.
    select(0);
    const previousFocus = document.activeElement;
    document.body.append(dialog);
    try { dialog.showModal(); } catch (error) { dialog.remove(); throw error; }
    const shutdown = () => closeHeroDossier(false);
    dossierDialog = { dialog, scene, shutdown, select, previousFocus };
    scene.events.once('shutdown', shutdown);
    scene.input.keyboard?.resetKeys();
    scene.scene.pause();
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('keydown', event => {
        if (!roster.hidden && roster.contains(event.target) && ['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(event.key)) {
            event.preventDefault(); select((selected + (['ArrowRight','ArrowDown'].includes(event.key) ? 1 : entries.length - 1)) % entries.length);
            /** @type {HTMLElement} */ (roster.children[selected]).focus();
        }
    });
    dialog.addEventListener('keydown', event => event.stopPropagation());
    dialog.addEventListener('keyup', event => event.stopPropagation());
    /** @type {HTMLElement} */ (roster.firstElementChild).focus();
}
function closeHeroDossier(resume) {
    if (!dossierDialog) return;
    const {dialog, scene, shutdown, previousFocus} = dossierDialog;
    dossierDialog = null;
    scene.events.off('shutdown', shutdown);
    dialog.close(); dialog.remove();
    if (resume) {
        scene.input.keyboard?.resetKeys();
        scene.scene.resume();
        if (previousFocus instanceof HTMLElement) previousFocus.focus();
    }
}
function installCombatHud(scene) {
    const button = dossierButton(tr("479"), () => efbOpenPause(scene), 'squad-pause-button');
    efbInstallHud(scene, button);
    scene.events.once('shutdown', () => button.remove());
    // Capture before Phaser: no game shortcuts, including restart or F, leak into the modal.
    const onKey = event => {
        if (event.key !== 'Escape' || event.repeat || dossierDialog || document.querySelector('#efb-pause-dialog') || scene.sim.mastery.pending || document.querySelector('#mastery-panel.efb-squad-window:not([hidden])') || scene.sim.loot.blocking || devPanelState.open || !scene.scene.isActive()) return;
        event.preventDefault(); event.stopImmediatePropagation(); efbOpenPause(scene);
    };
    window.addEventListener('keydown', onKey, true);
    scene.events.once('shutdown', () => window.removeEventListener('keydown', onKey, true));
}
// Modal receives keyboard navigation; all other game-level keyboard handlers are isolated.
for (const type of ['keydown', 'keyup']) window.addEventListener(type, (/** @type {KeyboardEvent} */ event) => {
    if (!dossierDialog) return;
    if (event.key === 'Escape') {
        event.preventDefault(); event.stopImmediatePropagation();
        if (type === 'keydown' && !event.repeat) closeHeroDossier(true);
    } else if (!['Tab','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' '].includes(event.key)) {
        const tabBoundary = (event.key === 'Home' || event.key === 'End') &&
            event.target instanceof Element && event.target.matches('.efb-enc-tabs button');
        if (tabBoundary) return;
        event.preventDefault(); event.stopImmediatePropagation();
    }
}, true);
