// Таблиця «Базові стати» (дев-панель ' → вкладка «Стати класів»): класи × стати. Правка поля одразу йде в бій і зберігається в браузері.
var CLASS_STAT_UI = Object.freeze({
    hp:          {label:'HP',          unit:'',  hint:'Здоров\'я, од.'},
    attack:      {label:'Attack',      unit:'',  hint:'Шкода АА, од. У жриці — сила для F і променя'},
    attackSpeed: {label:'Atk speed',   unit:'%', hint:'% від базової швидкості (100% = базовий інтервал)'},
    critChance:  {label:'Crit',        unit:'%', hint:'Шанс криту'},
    critDamage:  {label:'Crit dmg',    unit:'%', hint:'Шкода криту, % від звичайної (150 = ×1.5)'},
    defence:     {label:'Defence',     unit:'%', hint:'Скільки % вхідної шкоди знімає (до 90)'},
    damage:      {label:'Damage',      unit:'%', hint:'Загальне підсилення шкоди (зазвичай з бафів і вмінь)'},
    range:       {label:'Range',       unit:'',  hint:'Дальність атаки, од.'},
    healing:     {label:'Healing',     unit:'%', hint:'Множник лікування, яке дає цей кіт (100 = ×1): АА жриці, F, вампіризм, бафи'}
});
// Малює таблицю статів у box (вкладка «Стати класів» дев-панелі).
function renderClassStats(box, cfg) {
    const render = () => {
        const classes = Object.keys(CLASS_BASE_STATS);
        const head = CLASS_STAT_KEYS.map(k => `<th title="${CLASS_STAT_UI[k].hint}" style="padding:4px 6px;color:#e4ba62;font-weight:normal;text-align:center;white-space:nowrap">${CLASS_STAT_UI[k].label}${CLASS_STAT_UI[k].unit ? ' ' + CLASS_STAT_UI[k].unit : ''}</th>`).join('');
        const rows = classes.map(cls => {
            const name = HERO_CLASSES[cls]?.name ?? cls, s = CLASS_STATS[cls], base = CLASS_BASE_STATS[cls];
            const cells = CLASS_STAT_KEYS.map(k => {
                const [lo, hi] = CLASS_STAT_LIMITS[k], changed = s[k] !== base[k];
                return `<td style="padding:2px 4px"><input data-cls="${cls}" data-key="${k}" type="number" min="${lo}" max="${hi}" step="1" value="${s[k]}" title="база: ${base[k]}" style="width:64px;box-sizing:border-box;background:${changed ? '#3a2b14' : '#120e16'};color:${changed ? '#ffd27a' : '#efdfc7'};border:1px solid ${changed ? '#a07a32' : '#3a3040'};border-radius:4px;padding:3px 5px;font:inherit;text-align:right"></td>`;
            }).join('');
            const per = (BASE_ATTACK_INTERVAL * 100 / Math.max(1, s.attackSpeed)).toFixed(2);
            return `<tr><td style="padding:2px 8px 2px 0;white-space:nowrap">${name}</td>${cells}<td style="padding:2px 0 2px 6px;color:#9a8c7a;white-space:nowrap" title="секунд між атаками">${per} с</td></tr>`;
        }).join('');
        box.innerHTML = `<div style="display:flex;align-items:baseline;gap:12px;margin-bottom:8px"><b style="font-size:16px;color:#f3d9a4">Базові стати класів</b>
            <span style="color:#9a8c7a">Правка діє одразу й зберігається в браузері. Наведи на назву стовпця — підказка.</span></div>
            <table style="border-collapse:collapse"><thead><tr><th></th>${head}<th style="padding:4px 6px;color:#9a8c7a;font-weight:normal">атака раз на</th></tr></thead><tbody>${rows}</tbody></table>
            <div style="margin-top:8px;color:#9a8c7a">HP лідера окремо (голова змійки):
                <input data-leader-hp type="number" min="1" max="5000" step="1" value="${cfg?.leaderMaxHp ?? 200}" style="width:64px;background:#120e16;color:#efdfc7;border:1px solid #3a3040;border-radius:4px;padding:3px 5px;font:inherit;text-align:right"></div>
            <div style="margin-top:6px;color:#9a8c7a" title="Коти з роллю melee (лицар, самурай, розбійниця, воїн) лікуються на % від завданої шкоди, не частіше раз на КД і не більше заданих ХП за раз. Зберігається в браузері.">Вампіризм ближнього бою:
                <input data-lifesteal="pct" type="number" min="0" max="100" step="0.5" value="${MELEE_LIFESTEAL.pct}" style="width:64px;background:#120e16;color:#efdfc7;border:1px solid #3a3040;border-radius:4px;padding:3px 5px;font:inherit;text-align:right"> % шкоди, КД
                <input data-lifesteal="cd" type="number" min="0" max="60" step="0.5" value="${MELEE_LIFESTEAL.cd}" style="width:64px;background:#120e16;color:#efdfc7;border:1px solid #3a3040;border-radius:4px;padding:3px 5px;font:inherit;text-align:right"> с, не більше
                <input data-lifesteal="cap" type="number" min="0" max="1000" step="1" value="${MELEE_LIFESTEAL.cap}" style="width:64px;background:#120e16;color:#efdfc7;border:1px solid #3a3040;border-radius:4px;padding:3px 5px;font:inherit;text-align:right"> ХП за раз</div>
            <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
                <span data-save-note style="margin-right:auto;color:#9fd1a8"></span>
                <button data-act="default" title="Записати поточні стати у src/data/class-base-stats.js (потім node build.cjs)" style="background:#1e3a2a;color:#c8f0d0;border:1px solid #4a8a5e;border-radius:5px;padding:5px 12px;font:inherit;cursor:pointer">Set as default</button>
                <button data-act="reset" style="background:#2a2030;color:#efdfc7;border:1px solid #5a4a3a;border-radius:5px;padding:5px 12px;font:inherit;cursor:pointer">Скинути до базових</button></div>`;
        for (const input of box.querySelectorAll('input[data-cls]')) input.addEventListener('change', () => {
            const el = /** @type {HTMLInputElement} */ (input);
            setClassStat(el.dataset.cls, el.dataset.key, Number(el.value)); render();
        });
        box.querySelector('[data-leader-hp]')?.addEventListener('change', ev => {
            const v = Math.min(5000, Math.max(1, Number(/** @type {HTMLInputElement} */ (ev.target).value) || 1)), h = classStatsSim?.squad?.leader;
            if (cfg) cfg.leaderMaxHp = v;
            if (h) { h.hp = Math.min(v, h.hp * v / Math.max(1, h.maxHp)); h.maxHp = v; }
        });
        for (const input of box.querySelectorAll('input[data-lifesteal]')) input.addEventListener('change', () => {
            const el = /** @type {HTMLInputElement} */ (input);
            setMeleeLifesteal(String(el.dataset.lifesteal), Number(el.value));
        });
        box.querySelector('[data-act="reset"]')?.addEventListener('click', () => { resetClassStats(); render(); });
        box.querySelector('[data-act="default"]')?.addEventListener('click', async () => {
            const note = box.querySelector('[data-save-note]');
            try { const how = await saveClassBaseStatsFile(classBaseStatsSource(CLASS_STATS, cfg?.leaderMaxHp ?? LEADER_BASE_HP)); if (note) note.textContent = how + ' Перезбери гру: node build.cjs'; }
            catch (e) { if (note) note.textContent = e?.name === 'AbortError' ? 'Скасовано.' : 'Не вдалося зберегти: ' + (e?.message ?? e); }
        });
    };
    render();
}

// Текст файлу src/data/class-base-stats.js із поточних статів (формат як у файлі в репозиторії).
function classBaseStatsSource(stats, leaderHp) {
    const pad = Math.max(...Object.keys(stats).map(k => k.length)) + 1;
    const rows = Object.keys(CLASS_BASE_STATS).map(cls => '    ' + (cls + ':').padEnd(pad + 1) + 'Object.freeze({' + CLASS_STAT_KEYS.map(k => k + ':' + stats[cls][k]).join(', ') + '})');
    return ['// Базові стати класів за замовчуванням.',
        "// Файл перезаписує кнопка «Set as default» у дев-панелі (клавіша ' → вкладка «Стати класів»); можна правити й руками.",
        '// Після зміни — перезібрати гру: node build.cjs. Опис статів — data/class-stats.js і docs/STATS.md.',
        'var CLASS_BASE_STATS = Object.freeze({', rows.join(',\n'), '});',
        '// HP лідера (голова змійки) — окремо від класу.',
        'var LEADER_BASE_HP = ' + Math.round(leaderHp) + ';', ''].join('\n');
}
// Запис у файл гри. Перший раз — вікно збереження (обери src/data/class-base-stats.js); далі браузер пам'ятає файл.
// Без File System Access API (не Chromium) — звичайне завантаження файлу, який треба покласти в src/data/.
var CLASS_BASE_STATS_HANDLE_DB = 'hawk-dev';
function classStatsHandleStore(mode, fn) {
    return new Promise((resolve, reject) => {
        const open = indexedDB.open(CLASS_BASE_STATS_HANDLE_DB, 1);
        open.onupgradeneeded = () => open.result.createObjectStore('handles');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => { const tx = open.result.transaction('handles', mode), req = fn(tx.objectStore('handles')); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); };
    });
}
async function saveClassBaseStatsFile(text) {
    const w = /** @type {any} */ (window);
    if (!w.showSaveFilePicker) {
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type:'text/javascript'})); a.download = 'class-base-stats.js'; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        return 'Завантажено class-base-stats.js — поклади його в src/data/.';
    }
    let handle = null;
    try { handle = await classStatsHandleStore('readonly', s => s.get('classBaseStats')); } catch (e) { handle = null; }
    if (handle && (await handle.requestPermission?.({mode:'readwrite'})) !== 'granted') handle = null;
    if (!handle) {
        handle = await w.showSaveFilePicker({suggestedName:'class-base-stats.js', types:[{description:'JavaScript', accept:{'text/javascript':['.js']}}]});
        try { await classStatsHandleStore('readwrite', s => s.put(handle, 'classBaseStats')); } catch (e) {}
    }
    const out = await handle.createWritable(); await out.write(text); await out.close();
    return 'Збережено в ' + handle.name + '.';
}
