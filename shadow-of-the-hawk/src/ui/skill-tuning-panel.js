// Вкладка дев-панелі «Скіли й бафи»: усі числа скілів, F, пасивок і карток з реєстру SKILL_TUNING (gameplay/skill-tuning.js).
// Розкривні секції за класами (HERO_CLASSES) → підгрупи (АА, F, пасивка, перки, старі скіли) → блоки (картка / таблиця).
// Поле = повзунок + число + «↺» до дефолту; зміна пишеться прямо в таблицю гри й діє одразу. Підписи — debugText() (рос.).
var SKILL_TUNING_SUB_ORDER = Object.freeze(['aa', 'f', 'passive', 'perk', 'skill']);
var SKILL_TUNING_INPUT_STYLE = 'background:#120e16;color:#efdfc7;border:1px solid #3a3040;border-radius:4px;padding:2px 4px;font:inherit';
var SKILL_TUNING_BUTTON_STYLE = 'background:#2a2030;color:#efdfc7;border:1px solid #5a4a3a;border-radius:5px;padding:4px 10px;font:inherit;cursor:pointer';
/** Межі повзунка від дефолту: число поле може вийти за них. */
function skillTuningSliderRange(def) {
    const a = Math.abs(def), integer = Number.isInteger(def);
    const step = integer ? (a >= 1000 ? 10 : 1) : a < .1 ? .001 : a < 2 ? .01 : .1;
    const max = def === 0 ? (integer ? 10 : 1) : integer ? Math.max(10, Math.ceil(a * 4)) : Math.max(1, +(a * 4).toFixed(3));
    return {min:def < 0 ? -max : 0, max, step};
}
function skillTuningEscape(s) { return String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[c]); }
function skillTuningClassName(cls) { return cls === '*' ? debugText('Общие бафы и правила') : `${HERO_CLASSES[cls]?.name ?? cls} (${cls})`; }
function skillTuningRowHtml(p) {
    const v = p.obj[p.key], r = skillTuningSliderRange(p.def), changed = v !== p.def;
    const sliderMin = Math.min(r.min, v), sliderMax = Math.max(r.max, v);
    return `<div class="st-row" data-st-id="${skillTuningEscape(p.id)}" data-st-search="${skillTuningEscape((p.label + ' ' + p.id + ' ' + p.blockLabel).toLowerCase())}"
        style="display:grid;grid-template-columns:minmax(180px,1fr) 160px 84px 26px;gap:6px;align-items:center;padding:1px 0" title="${skillTuningEscape(p.id)} · ${debugText('по умолчанию')}: ${p.def}">
        <span style="color:${changed ? '#ffd27a' : '#cfc2b0'};overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${skillTuningEscape(p.label)}</span>
        <input data-st-slider type="range" min="${sliderMin}" max="${sliderMax}" step="${r.step}" value="${v}">
        <input data-st-number type="number" step="any" value="${v}" style="${SKILL_TUNING_INPUT_STYLE};width:80px;box-sizing:border-box;${changed ? 'border-color:#d9b14a' : ''}">
        <button type="button" data-st-reset title="${debugText('Сбросить к')} ${p.def}" style="${SKILL_TUNING_BUTTON_STYLE};padding:1px 4px" ${changed ? '' : 'disabled'}>↺</button></div>`;
}
/** Малює вкладку в box. Повторний виклик перебудовує вміст, зберігаючи пошук і відкриті секції. */
function renderSkillTuning(box) {
    const opened = new Set([...box.querySelectorAll('details[open]')].map(d => /** @type {HTMLElement} */ (d).dataset.stKey));
    const prevQuery = /** @type {HTMLInputElement|null} */ (box.querySelector('[data-st-search-input]'))?.value ?? '';
    const prevOnly = /** @type {HTMLInputElement|null} */ (box.querySelector('[data-st-only]'))?.checked ?? false;
    const classes = [...Object.keys(HERO_CLASSES), '*'];
    const sections = classes.map(cls => {
        const list = SKILL_TUNING.params.filter(p => p.cls === cls);
        if (!list.length) return '';
        const subs = SKILL_TUNING_SUB_ORDER.map(sub => {
            const inSub = list.filter(p => p.sub === sub); if (!inSub.length) return '';
            const blocks = [...new Set(inSub.map(p => p.block))].map(block => {
                const rows = inSub.filter(p => p.block === block);
                return `<div class="st-block" style="margin:4px 0 8px 10px"><div style="color:#e4ba62;margin-bottom:2px">${skillTuningEscape(rows[0].blockLabel)}</div>${rows.map(skillTuningRowHtml).join('')}</div>`;
            }).join('');
            const key = `${cls}/${sub}`;
            return `<details class="st-sub" data-st-key="${key}" ${opened.has(key) ? 'open' : ''} style="margin:2px 0 2px 12px"><summary style="cursor:pointer;color:#d8c8f0">${SKILL_TUNING_SUBS[sub]} <span data-st-count style="color:#8a7f96"></span></summary>${SKILL_TUNING_NOTES[key] ? `<div style="margin:2px 0 4px 10px;color:#9a8c7a">${SKILL_TUNING_NOTES[key]}</div>` : ""}${blocks}</details>`;
        }).join('');
        return `<details class="st-class" data-st-key="${cls}" ${opened.has(cls) ? 'open' : ''} style="border-bottom:1px solid #2e2638;padding:3px 0"><summary style="cursor:pointer;font-size:14px;color:#f3d9a4">${skillTuningEscape(skillTuningClassName(cls))} <span data-st-count style="color:#8a7f96;font-size:12px"></span></summary>${subs}</details>`;
    }).join('');
    box.innerHTML = `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:8px">
            <b style="font-size:16px;color:#f3d9a4">${debugText('Скиллы и бафы')}</b>
            <input data-st-search-input type="search" placeholder="${debugText('Поиск по названию или ключу…')}" value="${skillTuningEscape(prevQuery)}" style="${SKILL_TUNING_INPUT_STYLE};width:240px">
            <label style="color:#cfc2b0"><input data-st-only type="checkbox" ${prevOnly ? 'checked' : ''}> ${debugText('только изменённые')}</label>
            <span style="margin-left:auto;display:flex;gap:6px">
                <button type="button" data-st-act="export" style="${SKILL_TUNING_BUTTON_STYLE}">${debugText('Экспорт JSON')}</button>
                <button type="button" data-st-act="import" style="${SKILL_TUNING_BUTTON_STYLE}">${debugText('Импорт JSON')}</button>
                <button type="button" data-st-act="reset-all" style="${SKILL_TUNING_BUTTON_STYLE}">${debugText('Сбросить всё')}</button></span></div>
        <div style="color:#9a8c7a;margin-bottom:6px">${debugText('Правка действует сразу и хранится в браузере. Дефолты в коде не меняются. Наведи на строку — ключ и значение по умолчанию.')}</div>
        <div data-st-io hidden style="margin-bottom:8px"><textarea data-st-json rows="6" style="${SKILL_TUNING_INPUT_STYLE};width:100%;box-sizing:border-box;font-family:monospace;font-size:11px"></textarea>
            <div style="display:flex;gap:6px;margin-top:4px;align-items:center"><button type="button" data-st-act="apply-json" style="${SKILL_TUNING_BUTTON_STYLE}">${debugText('Применить JSON')}</button>
            <button type="button" data-st-act="download" style="${SKILL_TUNING_BUTTON_STYLE}">${debugText('Скачать файл')}</button>
            <button type="button" data-st-act="open-file" style="${SKILL_TUNING_BUTTON_STYLE}">${debugText('Открыть файл…')}</button><input data-st-file type="file" accept=".json,application/json" hidden>
            <span data-st-note style="color:#9fd1a8"></span></div></div>
        <div data-st-list>${sections}</div>`;
    const io = /** @type {HTMLElement} */ (box.querySelector('[data-st-io]')), json = /** @type {HTMLTextAreaElement} */ (box.querySelector('[data-st-json]'));
    const note = /** @type {HTMLElement} */ (box.querySelector('[data-st-note]'));
    const search = /** @type {HTMLInputElement} */ (box.querySelector('[data-st-search-input]')), only = /** @type {HTMLInputElement} */ (box.querySelector('[data-st-only]'));
    // Фільтр: пошук відкриває секції зі збігами; рядки без збігів ховаються.
    const filter = () => {
        const q = search.value.trim().toLowerCase(), changedOnly = only.checked;
        for (const row of /** @type {HTMLElement[]} */ ([...box.querySelectorAll('.st-row')])) {
            const p = skillTuningParam(row.dataset.stId);
            row.hidden = (!!q && !row.dataset.stSearch.includes(q)) || (changedOnly && p && p.obj[p.key] === p.def);
        }
        for (const block of /** @type {HTMLElement[]} */ ([...box.querySelectorAll('.st-block')])) block.hidden = !block.querySelector('.st-row:not([hidden])');
        for (const d of /** @type {HTMLDetailsElement[]} */ ([...box.querySelectorAll('details')])) {
            const rows = [...d.querySelectorAll('.st-row')], visible = rows.filter(r => !(/** @type {HTMLElement} */ (r)).hidden).length;
            const changed = rows.filter(r => { const p = skillTuningParam(/** @type {HTMLElement} */ (r).dataset.stId); return p && p.obj[p.key] !== p.def; }).length;
            d.hidden = visible === 0;
            const count = d.querySelector(':scope > summary [data-st-count]');
            if (count) count.textContent = `${rows.length}${changed ? ` · ${debugText('изменено')}: ${changed}` : ''}`;
            if ((q || changedOnly) && visible) d.open = true;
        }
    };
    const refreshRow = (row) => {
        const p = skillTuningParam(row.dataset.stId); if (!p) return;
        row.outerHTML = skillTuningRowHtml(p);
    };
    const list = box.querySelector('[data-st-list]');
    list.addEventListener('input', ev => {
        const el = /** @type {HTMLInputElement} */ (ev.target), row = /** @type {HTMLElement} */ (el.closest('.st-row'));
        if (!row || !el.matches('[data-st-slider]')) return;
        setSkillTuning(row.dataset.stId, Number(el.value));
        const num = /** @type {HTMLInputElement} */ (row.querySelector('[data-st-number]')); num.value = el.value;
    });
    list.addEventListener('change', ev => {
        const el = /** @type {HTMLInputElement} */ (ev.target), row = /** @type {HTMLElement} */ (el.closest('.st-row'));
        if (!row || !(el.matches('[data-st-number]') || el.matches('[data-st-slider]'))) return;
        if (el.value.trim() === '' || !Number.isFinite(Number(el.value))) { refreshRow(row); return; }
        setSkillTuning(row.dataset.stId, Number(el.value)); refreshRow(row); filter();
    });
    list.addEventListener('click', ev => {
        const btn = /** @type {HTMLElement} */ (ev.target).closest?.('[data-st-reset]'), row = /** @type {HTMLElement} */ (btn?.closest('.st-row'));
        if (!row) return;
        resetSkillTuning(row.dataset.stId); refreshRow(row); filter();
    });
    search.addEventListener('input', filter); only.addEventListener('change', filter);
    box.querySelector('[data-st-act="reset-all"]').addEventListener('click', () => {
        if (!confirm(debugText('Сбросить все параметры скиллов и бафов к значениям по умолчанию?'))) return;
        resetAllSkillTuning(); renderSkillTuning(box);
    });
    box.querySelector('[data-st-act="export"]').addEventListener('click', () => {
        io.hidden = false; json.value = exportSkillTuning(); json.select();
        note.textContent = `${debugText('Изменено параметров')}: ${Object.keys(SKILL_TUNING.values).length}`;
    });
    box.querySelector('[data-st-act="import"]').addEventListener('click', () => { io.hidden = false; json.value = ''; json.focus(); note.textContent = debugText('Вставь JSON и нажми «Применить JSON» или открой файл.'); });
    const applyText = (text) => {
        try { const r = importSkillTuning(text, true); renderSkillTuning(box); const n = /** @type {HTMLElement} */ (box.querySelector('[data-st-note]'));
            /** @type {HTMLElement} */ (box.querySelector('[data-st-io]')).hidden = false;
            if (n) n.textContent = `${debugText('Применено')}: ${r.applied}${r.unknown.length ? `; ${debugText('неизвестные ключи')}: ${r.unknown.join(', ')}` : ''}`; }
        catch (e) { note.textContent = `${debugText('Ошибка JSON')}: ${e?.message ?? e}`; }
    };
    box.querySelector('[data-st-act="apply-json"]').addEventListener('click', () => applyText(json.value));
    box.querySelector('[data-st-act="download"]').addEventListener('click', () => {
        const blob = new Blob([exportSkillTuning()], {type:'application/json'}), a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'skill-tuning.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    const file = /** @type {HTMLInputElement} */ (box.querySelector('[data-st-file]'));
    box.querySelector('[data-st-act="open-file"]').addEventListener('click', () => file.click());
    file.addEventListener('change', async () => { const f = file.files?.[0]; if (f) applyText(await f.text()); });
    filter();
}
