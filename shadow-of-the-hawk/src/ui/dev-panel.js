// Дев-панель: клавіша ' (апостроф) або ` (ліворуч від 1; на українській розкладці там апостроф) відкриває налаштування по центру екрана й ставить гру на паузу.
// Вміст — та сама SettingsPanel (#panel), розкладена по вкладках за темами. Лише для розробників, без краси.
var DEV_PANEL_TABS = Object.freeze([
    {id:'main',    label:'Огляд'},
    {id:'move',    label:'Рух'},
    {id:'squad',   label:'Загін'},
    {id:'combat',  label:'Бій'},
    {id:'enemies', label:'Вороги'},
    {id:'stats',   label:'Стати класів'},
    {id:'perks',   label:'Прокачка'},
    {id:'sound',   label:'Sound Lab'},
    {id:'filter',  label:'Filter Lab'},
    {id:'lab',     label:'Лаба'},
    {id:'tuning',  label:debugText('Скиллы и бафы')}
]);
// Групи повзунків (заголовки .group у .fields) → вкладка.
var DEV_PANEL_GROUPS = Object.freeze({squad:['Отделённые коты', 'Коты'], combat:['Воин: атака лидера', 'Защитник: способность F', 'Бой']});
var devPanelState = {open:false};
function isDeveloperMode(){
    const params=new URLSearchParams(location.search);
    return params.get('dev')==='1'||params.has('sandbox');
}
function installCampaignDevPanel(scene){
    const root=document.getElementById('panel');
    const header=document.createElement('header');
    header.className='panel-head';
    header.textContent='Developer Tools';
    const close=document.createElement('button');
    close.type='button';close.textContent='×';close.setAttribute('aria-label',tr('589'));
    close.onclick=()=>root.classList.add('hidden');
    header.append(close);root.replaceChildren(header);root.classList.add('dev-campaign');
    installDevPanel(scene,{root,cfg:scene.sim.squad.cfg},true);
    scene.events.once('shutdown',()=>{root.classList.remove('dev-campaign');root.replaceChildren();});
}
var DEV_PANEL_CODES = Object.freeze(['Quote', 'Backquote']);
var DEV_PANEL_KEYS = Object.freeze(["'", 'ʼ', '’', '`']);
function devPanelTabOfGroup(name) {
    if (/^(Enemy|Lunge|Враги)/.test(name)) return 'enemies';
    for (const [tab, list] of Object.entries(DEV_PANEL_GROUPS)) if (list.includes(name)) return tab;
    return 'move';
}
function devPanelTabOf(el) {
    const c = el.classList;
    if (c.contains('panel-head') || c.contains('dev-tabs') || c.contains('fields')) return null;
    if (c.contains('presets') || c.contains('preset-note') || c.contains('huddle-box')) return 'move';
    if (c.contains('hold-box')) return 'squad';
    if (c.contains('perk-dev')) return 'perks';
    if (c.contains('sound-dev')) return 'sound';
    if (c.contains('filter-dev')) return 'filter';
    if (c.contains('lab-dev')) return 'lab';
    if (c.contains('dev-stats')) return 'stats';
    if (c.contains('skill-tuning')) return 'tuning';
    return 'main';
}
function installDevPanel(scene, panel, labsOnly=false) {
    const root = panel.root, cfg = panel.cfg;
    // Рестарт забігу (R) ставить панель заново: прибираємо рядок вкладок і таблицю від попередньої сцени.
    for (const old of root.querySelectorAll('.dev-tabs, .dev-stats, .skill-tuning')) old.remove();
    document.getElementById('dev-backdrop')?.remove();
    root.classList.add('dev-modal', 'hidden');
    const backdrop = document.createElement('div'); backdrop.id = 'dev-backdrop'; document.body.append(backdrop);
    const bar = document.createElement('div'); bar.className = 'dev-tabs';
    bar.innerHTML = DEV_PANEL_TABS.map(t => `<button type="button" data-devtab-btn="${t.id}">${t.label}</button>`).join('') + `<span class="dev-hint">' або Esc — закрити, гра на паузі</span>`;
    (root.querySelector('.panel-head') ?? root.firstChild)?.after(bar);
    const statsBox = document.createElement('div'); statsBox.className = 'dev-stats'; root.append(statsBox);
    // Вкладка «Скіли й бафи» (ui/skill-tuning-panel.js): малюється при першому відкритті, далі зберігає стан секцій.
    const tuningBox = document.createElement('div'); tuningBox.className = 'skill-tuning'; root.append(tuningBox);
    const showTuning = () => { if (!tuningBox.childElementCount) renderSkillTuning(tuningBox); };
    installWorldFilterLab(scene, root);
    installSoundLab(scene, root);
    let active = labsOnly?'filter':'main', tagging = false, onExit=null;
    // Розмічає кожен елемент панелі вкладкою й ховає чужі. Викликається й після перебудови вмісту панелі.
    const retag = () => {
        if (tagging) return; tagging = true;
        // Вкладки — одразу під шапкою, навіть якщо хтось вставив свій блок (HUD) після неї.
        const head = root.querySelector('.panel-head');
        if (head && head.nextElementSibling !== bar) head.after(bar);
        for (const el of /** @type {HTMLElement[]} */ ([...root.children])) {
            const tab = devPanelTabOf(el);
            if (tab) { el.dataset.devtab = tab; el.hidden = tab !== active; }
            if (el.classList.contains('fields')) {
                let tabOfGroup = 'move';
                for (const row of /** @type {HTMLElement[]} */ ([...el.children])) {
                    if (row.classList.contains('group')) tabOfGroup = devPanelTabOfGroup(row.textContent.trim());
                    row.dataset.devtab = tabOfGroup; row.hidden = tabOfGroup !== active;
                }
            }
        }
        for (const b of bar.querySelectorAll('[data-devtab-btn]')) b.classList.toggle('on', /** @type {HTMLElement} */ (b).dataset.devtabBtn === active);
        tagging = false;
    };
    const select = id => { active = id; root.classList.toggle('dev-side',id==='filter'||id==='sound'); if (id === 'stats') renderClassStats(statsBox, cfg); if (id === 'tuning') showTuning(); retag(); };
    bar.addEventListener('click', ev => {
        const id = /** @type {HTMLElement} */ (ev.target).closest?.('[data-devtab-btn]')?.getAttribute('data-devtab-btn');
        if (id) { ev.stopPropagation(); select(id); }
    });
    const observer = new MutationObserver(() => retag());
    observer.observe(root, {childList:true, subtree:true});
    // Відкрита панель = пауза сцени (через клас hidden, тож працює й кнопка × у шапці).
    const sync = () => {
        const open = !root.classList.contains('hidden');
        if (open === devPanelState.open) return;
        devPanelState.open = open; backdrop.style.display = open ? 'block' : 'none';
        if (open) { if (active === 'stats') renderClassStats(statsBox, cfg); if (active === 'tuning') showTuning(); retag(); if (scene.scene.isActive()) scene.scene.pause(); }
        else {
            const callback=onExit;onExit=null;
            if(callback)scene.events.once('resume',()=>requestAnimationFrame(callback));
            if(scene.scene.isPaused())scene.scene.resume();
            else if(callback)requestAnimationFrame(callback);
        }
    };
    const classObserver = new MutationObserver(sync);
    classObserver.observe(root, {attributes:true, attributeFilter:['class']});
    const toggle = () => root.classList.toggle('hidden');
    backdrop.addEventListener('click', () => root.classList.add('hidden'));
    const typing = t => ['INPUT', 'SELECT', 'TEXTAREA'].includes(/** @type {HTMLElement} */ (t)?.tagName);
    const onKey = ev => {
        // Апостроф на будь-якій розкладці: англійська — клавіша біля Enter (Quote); українська — клавіша ліворуч від 1
        // (Backquote), де апостроф буває ' або ʼ. Обидві фізичні клавіші відкривають панель.
        const quote = DEV_PANEL_CODES.includes(ev.code) || DEV_PANEL_KEYS.includes(ev.key);
        if (quote && !typing(ev.target)) { ev.preventDefault(); ev.stopImmediatePropagation(); toggle(); return; }
        if (!devPanelState.open) return;
        if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); root.classList.add('hidden'); return; }
        // Поки панель відкрита, гарячі клавіші гри (L, F, пробіл…) не спрацьовують; у полях вводу друкуємо як звичайно.
        if (!typing(ev.target)) ev.stopImmediatePropagation();
    };
    window.addEventListener('keydown', onKey, true);
    scene.openDeveloperLab=(id,done)=>{
        onExit=done;select(id);root.classList.remove('hidden');
        const tab=bar.querySelector(`[data-devtab-btn="${id}"]`);
        /** @type {HTMLElement} */(tab)?.focus();
    };
    if(labsOnly)select(active);
    retag(); sync();
    scene.events.once('shutdown', () => {
        window.removeEventListener('keydown', onKey, true); observer.disconnect(); classObserver.disconnect(); root.classList.remove('dev-side'); backdrop.remove(); bar.remove(); statsBox.remove(); tuningBox.remove();
        scene.openDeveloperLab=null;onExit=null;
        if (devPanelState.open) devPanelState.open = false;
    });
}
