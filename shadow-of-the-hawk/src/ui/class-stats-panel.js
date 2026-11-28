// Меню «Базові стати» (Tab → кнопка): таблиця класи × стати. Правка поля одразу йде в бій і зберігається в браузері.
var CLASS_STAT_UI = Object.freeze({
    hp:          {label:'HP',          unit:'',  hint:'Здоров\'я, од.'},
    attack:      {label:'Attack',      unit:'',  hint:'Шкода АА, од. У жриці — сила для F і променя'},
    attackSpeed: {label:'Atk speed',   unit:'%', hint:'% від базової швидкості (100% = базовий інтервал)'},
    critChance:  {label:'Crit',        unit:'%', hint:'Шанс криту'},
    critDamage:  {label:'Crit dmg',    unit:'%', hint:'Шкода криту, % від звичайної (150 = ×1.5)'},
    defence:     {label:'Defence',     unit:'%', hint:'Скільки % вхідної шкоди знімає (до 90)'},
    damage:      {label:'Damage',      unit:'%', hint:'Загальне підсилення шкоди (зазвичай з бафів і вмінь)'},
    range:       {label:'Range',       unit:'',  hint:'Дальність атаки, од.'}
});
/** @type {HTMLElement|null} */
var classStatsPanelRoot = null;
function openClassStatsPanel(cfg) {
    if (classStatsPanelRoot) { classStatsPanelRoot.remove(); classStatsPanelRoot = null; return; }
    const root = document.createElement('div');
    root.id = 'class-stats-panel';
    root.style.cssText = 'position:fixed;inset:0;z-index:160;background:#0b0810e8;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;color:#efdfc7;font:13px/1.35 ui-monospace,monospace;';
    const box = document.createElement('div');
    box.style.cssText = 'background:#1b1620;border:1px solid #5a4a3a;border-radius:8px;padding:14px 16px;max-width:100%;max-height:100%;overflow:auto;box-shadow:0 8px 30px #000a;';
    root.append(box);
    // Клавіші гри (F, L, пробіл…) не мають спрацьовувати, поки друкуєш у полі.
    for (const type of ['keydown', 'keyup']) root.addEventListener(type, ev => { if (/** @type {KeyboardEvent} */ (ev).key !== 'Escape') ev.stopPropagation(); });
    // Esc закриває меню, хоч би де був фокус.
    const onEsc = ev => { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } };
    document.addEventListener('keydown', onEsc, true);
    const close = () => { root.remove(); document.removeEventListener('keydown', onEsc, true); if (classStatsPanelRoot === root) classStatsPanelRoot = null; };
    const render = () => {
        const classes = Object.keys(CLASS_BASE_STATS);
        const head = CLASS_STAT_KEYS.map(k => `<th title="${CLASS_STAT_UI[k].hint}" style="padding:4px 6px;color:#e4ba62;font-weight:normal;text-align:center;white-space:nowrap">${CLASS_STAT_UI[k].label}${CLASS_STAT_UI[k].unit ? ' ' + CLASS_STAT_UI[k].unit : ''}</th>`).join('');
        const rows = classes.map(cls => {
            const name = HERO_CLASSES[cls]?.name ?? cls, s = CLASS_STATS[cls], base = CLASS_BASE_STATS[cls];
            const cells = CLASS_STAT_KEYS.map(k => {
                const [lo, hi] = CLASS_STAT_LIMITS[k], changed = s[k] !== base[k];
                return `<td style="padding:2px 4px"><input data-cls="${cls}" data-key="${k}" type="number" min="${lo}" max="${hi}" step="1" value="${s[k]}" title="база: ${base[k]}" style="width:64px;box-sizing:border-box;background:${changed ? '#3a2b14' : '#120e16'};color:${changed ? '#ffd27a' : '#efdfc7'};border:1px solid ${changed ? '#a07a32' : '#3a3040'};border-radius:4px;padding:3px 5px;font:inherit;text-align:right"></td>`;
            }).join('');
            const per = (CLASS_BASE_INTERVAL[cls] * 100 / Math.max(1, s.attackSpeed)).toFixed(2);
            return `<tr><td style="padding:2px 8px 2px 0;white-space:nowrap">${name}</td>${cells}<td style="padding:2px 0 2px 6px;color:#9a8c7a;white-space:nowrap" title="секунд між атаками">${per} с</td></tr>`;
        }).join('');
        box.innerHTML = `<div style="display:flex;align-items:baseline;gap:12px;margin-bottom:8px"><b style="font-size:16px;color:#f3d9a4">Базові стати класів</b>
            <span style="color:#9a8c7a">Правка діє одразу й зберігається в браузері. Наведи на назву стовпця — підказка.</span></div>
            <table style="border-collapse:collapse"><thead><tr><th></th>${head}<th style="padding:4px 6px;color:#9a8c7a;font-weight:normal">атака раз на</th></tr></thead><tbody>${rows}</tbody></table>
            <div style="margin-top:8px;color:#9a8c7a">HP лідера окремо (голова змійки):
                <input data-leader-hp type="number" min="1" max="5000" step="1" value="${cfg?.leaderMaxHp ?? 200}" style="width:64px;background:#120e16;color:#efdfc7;border:1px solid #3a3040;border-radius:4px;padding:3px 5px;font:inherit;text-align:right"></div>
            <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
                <button data-act="reset" style="background:#2a2030;color:#efdfc7;border:1px solid #5a4a3a;border-radius:5px;padding:5px 12px;font:inherit;cursor:pointer">Скинути до базових</button>
                <button data-act="close" style="background:#4a3a1e;color:#ffe6b0;border:1px solid #a07a32;border-radius:5px;padding:5px 12px;font:inherit;cursor:pointer">Закрити (Esc)</button></div>`;
        for (const input of box.querySelectorAll('input[data-cls]')) input.addEventListener('change', () => {
            const el = /** @type {HTMLInputElement} */ (input);
            setClassStat(el.dataset.cls, el.dataset.key, Number(el.value)); render();
        });
        box.querySelector('[data-leader-hp]')?.addEventListener('change', ev => {
            const v = Math.min(5000, Math.max(1, Number(/** @type {HTMLInputElement} */ (ev.target).value) || 1)), h = classStatsSim?.squad?.leader;
            if (cfg) cfg.leaderMaxHp = v;
            if (h) { h.hp = Math.min(v, h.hp * v / Math.max(1, h.maxHp)); h.maxHp = v; }
        });
        box.querySelector('[data-act="reset"]')?.addEventListener('click', () => { resetClassStats(); render(); });
        box.querySelector('[data-act="close"]')?.addEventListener('click', close);
    };
    render();
    document.body.append(root);
    classStatsPanelRoot = root;
}
