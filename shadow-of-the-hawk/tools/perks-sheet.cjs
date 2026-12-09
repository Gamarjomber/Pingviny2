'use strict';
// Таблиця бафів (Google Sheets) ⇄ код гри. Опис процесу — docs/PERKS_SHEET.md.
//
//   node tools/perks-sheet.cjs rows [out.json]       — вкладки таблиці з поточного коду (для заповнення / порівняння)
//   node tools/perks-sheet.cjs diff <sheet.json>     — що в таблиці інакше, ніж у коді (нічого не пише)
//   node tools/perks-sheet.cjs apply <sheet.json>    — переносить числа з таблиці в код
//
// sheet.json — {"<назва вкладки>": [[рядок 1 — заголовки], [рядок 2], ...], ...}: те, що повертає читання діапазону
// вкладки (Google Sheets values.get, поле values). Читаються лише вкладки класів і «Константи».
// Переносяться тільки числа: n/k/r/max карток і числові поля таблиць констант. Тексти описів, назви й теги
// скрипт не чіпає — їх змінює агент вручну, якщо в колонці «Правки» про це попросили.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const {effectRows, EFFECTS_TAB} = require('./perks-sheet-effects.cjs');
const root = process.env.PERKS_SHEET_ROOT ?? path.resolve(__dirname, '..');   // PERKS_SHEET_ROOT — для перевірки на копії
const DATA = path.join(root, 'src/gameplay/perks-data.js');
// Таблиці констант: назва змінної → файл.
const TABLES = {
    PERK_RULES: 'src/gameplay/perks-data.js',
    MAGE_FIRE: 'src/gameplay/perks-data.js',
    KNIGHT_PERKS: 'src/gameplay/knight-perks.js',
    SAMURAI_PERKS: 'src/gameplay/samurai-perks.js',
    ROGUE_PERKS: 'src/gameplay/rogue-perks.js',
    PRIEST_PERKS: 'src/gameplay/priest-perks.js',
    WARRIOR_PERKS: 'src/gameplay/warrior-perks.js',
    HUNTER_PERKS: 'src/gameplay/hunter-perks.js',
    SKALD_PERKS: 'src/gameplay/skald-perks.js',
    GUNNER_PERKS: 'src/gameplay/gunner-perks.js',
};
// Вкладки класів (порядок у таблиці).
const CLASS_TABS = [['mage', 'Маг'], ['knight', 'Паладин'], ['swordsman', 'Самурай'], ['rogue', 'Розбійниця'], ['priest', 'Жриця'], ['warrior', 'Воїн'], ['archer', 'Мисливець'], ['gunner', 'Мушкетер'], ['bard', 'Скальд'], ['*', 'Загальні']];
const KIND = {style: 'Стиль АА', perk: 'Баф', aa: 'Посилення АА', key: 'Ключовий'};
const CARD_HEAD = ['ID (не змінювати)', 'Тип', 'Назва', 'Теги', 'Умови', 'Макс. ранг', '{n}', '{k}', '{r}', 'Опис (шаблон)', 'Як читається в грі', 'Правки / побажання'];
const CONST_HEAD = ['Таблиця', 'Ключ', 'Поле', 'Значення', 'Картка', 'Що це (з коментаря в коді)', 'Файл', 'Правки / побажання'];
// Ключ таблиці констант → картка: SKILL_TUNING_TABLE_PERK у src/gameplay/skill-tuning.js (клас → таблиця).
const CLASS_TABLE = {mage: 'MAGE_FIRE', knight: 'KNIGHT_PERKS', swordsman: 'SAMURAI_PERKS', rogue: 'ROGUE_PERKS', priest: 'PRIEST_PERKS', warrior: 'WARRIOR_PERKS', archer: 'HUNTER_PERKS', gunner: 'GUNNER_PERKS', bard: 'SKALD_PERKS'};
function tablePerks() {
    const src = read('src/gameplay/skill-tuning.js'), m = src.match(/var SKILL_TUNING_TABLE_PERK = Object\.freeze\((\{[\s\S]*?\})\);/);
    if (!m) return {};
    const map = vm.runInNewContext('(' + m[1] + ')'), out = {};
    for (const [cls, keys] of Object.entries(map)) out[CLASS_TABLE[cls]] = keys;
    return out;
}

const read = f => fs.readFileSync(path.join(root, f), 'utf8');

function loadPerks() {
    const ctx = {Object, Math, Set, Map, Array, JSON};
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(DATA, 'utf8') + '\n;this.__defs = PERK_DEFS; this.__tags = PERK_TAGS;', ctx);
    return {defs: ctx.__defs, tags: ctx.__tags};
}
// Блок «var NAME = ...;» у файлі: [перший рядок, останній рядок] (індекси рядків).
function tableBlock(lines, name) {
    const start = lines.findIndex(l => new RegExp('^var ' + name + '\\s*=').test(l));
    if (start < 0) throw new Error('table not found: ' + name);
    let depth = 0;
    for (let i = start; i < lines.length; i++) {
        for (const ch of lines[i].replace(/\/\/.*$/, '').replace(/'[^']*'/g, '')) { if (ch === '{' || ch === '[' || ch === '(') depth++; else if (ch === '}' || ch === ']' || ch === ')') depth--; }
        if (depth <= 0 && i > start) return [start, i];
    }
    throw new Error('unterminated table: ' + name);
}
function loadTable(name, file = TABLES[name]) {
    const src = read(file), lines = src.split('\n'), [a, b] = tableBlock(lines, name);
    const body = lines.slice(a, b + 1).join('\n').replace(/^var\s+\w+\s*=\s*/, '');
    const value = vm.runInNewContext('(' + body.replace(/;\s*$/, '') + ')', {Object});
    return {value, lines: lines.slice(a, b + 1)};
}
// Коментар до ключа таблиці: рядки «// …» над ним і хвіст «// …» у його рядку.
function keyComment(block, key) {
    const i = block.findIndex(l => new RegExp('^\\s{4}' + key + '\\s*:').test(l)); if (i < 0) return '';
    const out = [];
    for (let j = i - 1; j > 0 && /^\s*\/\//.test(block[j]); j--) out.unshift(block[j].replace(/^\s*\/\/\s?/, ''));
    const tail = block[i].match(/\/\/\s?(.*)$/); if (tail) out.push(tail[1]);
    return out.join(' ').trim();
}
const fmt = v => Array.isArray(v) ? (v.length === 1 ? String(v[0]) : v.join('/')) : '';
function conditions(d, byId) {
    const out = [];
    if (d.requires) out.push('після «' + (byId[d.requires]?.name.uk ?? d.requires) + '»');
    if (d.group) out.push('група «' + d.group + '»: одна на забіг');
    if (d.notLeader) out.push('не для лідера');
    return out.join('; ');
}
function rows() {
    const {defs, tags} = loadPerks(), byId = Object.fromEntries(defs.map(d => [d.id, d])), tabs = {};
    for (const [cls, tab] of CLASS_TABS) {
        const list = defs.filter(d => d.cls === cls); if (!list.length) continue;
        tabs[tab] = [CARD_HEAD, ...list.map((d, i) => {
            const r = i + 2;
            return [d.id, KIND[d.kind] ?? d.kind, d.name.uk, (d.tags ?? []).map(t => tags[t] ? tags[t].icon + ' ' + tags[t].uk : t).join(', '), conditions(d, byId),
                d.max, fmt(d.n), fmt(d.k), fmt(d.r), d.desc.uk,
                `=SUBSTITUTE(SUBSTITUTE(SUBSTITUTE(J${r},"{n}",G${r}),"{k}",H${r}),"{r}",I${r})`, ''];
        })];
    }
    const c = [CONST_HEAD], tp = tablePerks();
    const card = (name, key) => { const id = tp[name]?.[key]; return id && byId[id] ? (byId[id].group ? byId[id].name.uk.split(':')[0] : byId[id].name.uk) : ''; };
    for (const name of Object.keys(TABLES)) {
        const {value, lines} = loadTable(name);
        for (const [key, v] of Object.entries(value)) {
            if (v && typeof v === 'object' && !Array.isArray(v)) {
                const note = keyComment(lines, key);
                Object.entries(v).forEach(([field, x], i) => c.push([name, key, field, typeof x === 'number' ? x : JSON.stringify(x), i ? '' : card(name, key), i ? '' : note, TABLES[name], '']));
            } else c.push([name, '', key, typeof v === 'number' ? v : JSON.stringify(v), '', keyComment(lines, key), TABLES[name], '']);
        }
    }
    tabs['Константи'] = c;
    // Довідник статусів (лише для читання): числа з тих самих таблиць + LEADER_ARTS.
    const t = Object.fromEntries(Object.keys(TABLES).map(n => [n, loadTable(n).value]));
    t.LEADER_ARTS = loadTable('LEADER_ARTS', 'src/gameplay/leader-arts.js').value;
    tabs[EFFECTS_TAB] = effectRows(t);
    return tabs;
}
// ── читання таблиці ──
const num = s => { const t = String(s ?? '').trim().replace(',', '.'); if (t === '') return null; const v = Number(t); if (!Number.isFinite(v)) throw new Error('not a number: ' + s); return v; };
const arr = s => { const t = String(s ?? '').trim(); return t === '' ? null : t.split('/').map(num); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function sheetChanges(sheet) {
    const {defs} = loadPerks(), byId = Object.fromEntries(defs.map(d => [d.id, d])), cards = [], consts = [], problems = [];
    for (const [, tab] of CLASS_TABS) {
        const v = sheet[tab]; if (!v) continue;
        const h = v[0].map(String), col = name => h.indexOf(name);
        for (const row of v.slice(1)) {
            const id = String(row[col(CARD_HEAD[0])] ?? '').trim(); if (!id) continue;
            const d = byId[id]; if (!d) { problems.push(`${tab}: невідомий ID ${id} (нові картки додає агент вручну)`); continue; }
            try {
                const max = num(row[col('Макс. ранг')]);
                if (max !== null && max !== d.max) cards.push({id, field:'max', from:d.max, to:max});
                const m = max ?? d.max;
                for (const f of ['n', 'k', 'r']) {
                    const next = arr(row[col('{' + f + '}')]);
                    if (next === null) { if (d[f]) problems.push(`${id}: {${f}} порожнє в таблиці — не змінюю`); continue; }
                    if (next.length !== m && !(next.length === 1 && m === 1)) problems.push(`${id}: {${f}} має ${next.length} значень, а рангів ${m}`);
                    if (!d[f]) { problems.push(`${id}: у коді нема {${f}} — додати вручну`); continue; }
                    if (!same(next, d[f])) cards.push({id, field:f, from:d[f], to:next});
                }
            } catch (e) { problems.push(`${id}: ${e.message}`); }
        }
    }
    const v = sheet['Константи'];
    if (v) {
        const tables = Object.fromEntries(Object.keys(TABLES).map(n => [n, loadTable(n).value])), h = v[0].map(String), col = n => h.indexOf(n);
        for (const row of v.slice(1)) {
            const t = String(row[col('Таблиця')] ?? '').trim(), key = String(row[col('Ключ')] ?? '').trim(), field = String(row[col('Поле')] ?? '').trim();
            if (!t || !field) continue;
            if (!tables[t]) { problems.push(`Константи: невідома таблиця ${t}`); continue; }
            const holder = key ? tables[t][key] : tables[t];
            if (!holder || !(field in holder)) { problems.push(`Константи: ${t}.${key ? key + '.' : ''}${field} нема в коді`); continue; }
            const raw = row[col('Значення')], cur = holder[field];
            if (typeof cur !== 'number') { if (String(raw).trim() !== JSON.stringify(cur)) problems.push(`Константи: ${t}.${key}.${field} не число — змінити вручну`); continue; }
            try { const next = num(raw); if (next !== null && next !== cur) consts.push({table:t, key, field, from:cur, to:next}); } catch (e) { problems.push(`Константи: ${t}.${key}.${field}: ${e.message}`); }
        }
    }
    return {cards, consts, problems};
}
const lit = v => Array.isArray(v) ? '[' + v.map(lit).join(',') + ']' : String(v).replace(/^0\./, '.').replace(/^-0\./, '-.');
function apply(changes) {
    const files = {};
    const get = f => files[f] ??= read(f).split('\n');
    for (const c of changes.cards) {
        const lines = get('src/gameplay/perks-data.js'), i = lines.findIndex(l => l.includes(`{id:'${c.id}'`));
        let done = false;
        for (let j = i; j < lines.length && (j === i || !lines[j].includes('{id:')); j++) {
            const re = new RegExp('([{,]\\s*' + c.field + ':)(\\[[^\\]]*\\]|[\\d.]+)');
            if (re.test(lines[j])) { lines[j] = lines[j].replace(re, (_, p) => p + lit(c.to)); done = true; break; }
        }
        if (!done) throw new Error(`не знайшов ${c.id}.${c.field} у perks-data.js`);
    }
    for (const c of changes.consts) {
        const f = TABLES[c.table], lines = get(f), [a, b] = tableBlock(lines, c.table);
        let done = false;
        for (let j = a; j <= b && !done; j++) {
            const line = lines[j].replace(/\/\/.*$/, '');
            if (c.key ? !new RegExp('^\\s{4}' + c.key + '\\s*:').test(line) : /^\s{4}\w+\s*:\s*\{/.test(line)) continue;
            const re = new RegExp('([{,\\s]' + c.field + ':\\s*)(-?[\\d.]+(?:e-?\\d+)?)');
            const code = lines[j].split('//')[0];
            if (re.test(code)) { lines[j] = code.replace(re, (_, p) => p + lit(c.to)) + lines[j].slice(code.length); done = true; }
        }
        if (!done) throw new Error(`не знайшов ${c.table}.${c.key}.${c.field} у ${f}`);
    }
    for (const [f, lines] of Object.entries(files)) fs.writeFileSync(path.join(root, f), lines.join('\n'));
    return Object.keys(files);
}
function report(ch) {
    for (const c of ch.cards) console.log(`картка ${c.id}.${c.field}: ${fmt([].concat(c.from))} → ${fmt([].concat(c.to))}`);
    for (const c of ch.consts) console.log(`константа ${c.table}.${c.key ? c.key + '.' : ''}${c.field}: ${c.from} → ${c.to}`);
    for (const p of ch.problems) console.log('УВАГА: ' + p);
    if (!ch.cards.length && !ch.consts.length) console.log('Числа в таблиці й коді збігаються.');
}
const [cmd, file] = process.argv.slice(2);
if (cmd === 'rows') { const out = JSON.stringify(rows(), null, 1); if (file) fs.writeFileSync(file, out); else console.log(out); }
else if (cmd === 'diff' || cmd === 'apply') {
    const ch = sheetChanges(JSON.parse(fs.readFileSync(file, 'utf8')));
    report(ch);
    if (cmd === 'apply' && (ch.cards.length || ch.consts.length)) console.log('Змінено файли: ' + apply(ch).join(', '));
} else { console.log('usage: node tools/perks-sheet.cjs rows [out.json] | diff <sheet.json> | apply <sheet.json>'); process.exitCode = 1; }
