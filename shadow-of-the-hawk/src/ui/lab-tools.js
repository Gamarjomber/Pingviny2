// Дев-панель → вкладка «Лаба» (Endless і Wave laboratory): швидкі інструменти для тестів.
// Моб або група мобів перед лідером, зміна класу лідера, кіт потрібного класу в загін.
// Рівні й картки — у вкладці «Прокачка» (ui/mastery-panel.js). Лише для розробників, без краси.
var LAB_SPAWN_COUNTS = Object.freeze([1, 3, 5, 10, 20]);
var LAB_SPAWN_DISTANCE = 120;     // від лідера в напрямку погляду, world units
var LAB_GROUP_SPREAD = 46;        // радіус розкиду групи, world units
/**
 * Ставить моба(-ів) біля точки перед лідером: лише в межах арени й не в стіні.
 * @returns {number} скільки реально з'явилось
 */
function labSpawnEnemies(sim, defId, count) {
    const def = ENEMY_DEFS[defId], h = sim.squad.leader;
    if (!def) return 0;
    const heading = h.heading ?? 0, arena = sim.arena;
    // Не в стіні й не в дружній (безпечній) зоні — там вороги одразу зникають (EnemySystem.expeditionSafe).
    const fits = (x, y) => x > def.radius + 2 && y > def.radius + 2 && x < arena.width - def.radius - 2 && y < arena.height - def.radius - 2 && !solidContact(arena.solids, x, y, def.radius) && !sim.enemies.expeditionSafe?.(x, y, def.radius);
    // Центр групи: перед лідером; якщо там стіна — ближче або по колу.
    let cx = h.x, cy = h.y, found = false;
    for (const dist of [LAB_SPAWN_DISTANCE, 90, 60, 150, 220, 300]) {
        for (let k = 0; k < 12 && !found; k++) {
            const a = heading + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 6;
            const x = h.x + Math.cos(a) * dist, y = h.y + Math.sin(a) * dist;
            if (fits(x, y)) { cx = x; cy = y; found = true; }
        }
        if (found) break;
    }
    if (!found) return 0;
    let made = 0;
    for (let i = 0; i < count; i++) {
        for (let k = 0; k < 24; k++) {
            // Перший — у центрі, решта — золотим кутом по спіралі.
            const r = i === 0 && k === 0 ? 0 : Math.min(LAB_GROUP_SPREAD * 2, LAB_GROUP_SPREAD * Math.sqrt((i + k * 0.5) / Math.max(1, count)) + def.radius);
            const a = i * 2.39996 + k * 0.7;
            const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
            if (!fits(x, y)) continue;
            const e = sim.enemies.spawn(defId, x, y);
            if (e) { e.homeZone = sim.zoneForPoint?.(x, y, 330)?.id ?? 'wilds'; made++; }
            break;
        }
    }
    sim.enemies.rebuildGrid();
    return made;
}
/** Лідер отримує інший клас: атаки, F і бафи класу; картки старого класу скидаються. */
function labSetLeaderClass(scene, classId) {
    const sim = scene.sim, h = sim.squad.leader;
    if (!HERO_CLASSES[classId] || h.classId === classId) return false;
    sim.mastery.resetPerks([h]);
    Object.assign(h, {classId, atkCd:0, skillCd:1.2});
    if (scene.chainBar) scene.chainBar.leaderClass = classId;
    sim.squad.leader.isSquadLeader = true;
    return true;
}
function installLabTools(scene) {
    const root = document.getElementById('panel');
    if (!root) return;
    root.querySelector('.lab-dev')?.remove();
    const el = (tag, css = '', text = '') => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (text) e.textContent = text; return e; };
    const box = el('div', 'margin:6px 0;padding:6px;border:1px solid #3a2f4a;display:flex;flex-direction:column;gap:8px;font-size:12px;'); box.className = 'lab-dev';
    const status = el('div', 'color:#9fe39a;min-height:1.3em;');
    const say = text => { status.textContent = text; scene.say?.(text, 1800); };
    const row = (title, ...items) => { const r = el('div', 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;'); r.append(el('strong', 'min-width:92px;', title), ...items); return r; };
    const select = (options, value) => { const s = el('select'); for (const [v, t] of options) { const o = el('option', '', t); o.value = v; s.append(o); } if (value !== undefined) s.value = value; return s; };
    const button = (text, fn) => { const b = el('button', '', text); b.type = 'button'; b.onclick = e => { e.stopPropagation(); b.blur(); fn(); }; return b; };
    const enemyName = id => { const n = ENEMY_DEFS[id].name; return typeof n === 'string' ? n : id; };
    const enemyIds = Object.keys(ENEMY_DEFS).sort((a, b) => (Number(!!ENEMY_DEFS[a].bossTier) - Number(!!ENEMY_DEFS[b].bossTier)) || enemyName(a).localeCompare(enemyName(b)));
    const classIds = Object.keys(HERO_CLASSES);
    const className = id => HERO_CLASSES[id].name ?? id;

    // Моби.
    const mob = select(enemyIds.map(id => [id, `${ENEMY_DEFS[id].bossTier ? '☠ ' : ''}${enemyName(id)} · ${id} · ${ENEMY_DEFS[id].maxHp} HP`]));
    const count = select(LAB_SPAWN_COUNTS.map(n => [String(n), `×${n}`]), '1');
    const spawn = n => { const made = labSpawnEnemies(scene.sim, mob.value, n); say(made ? `+${made} ${enemyName(mob.value)}` : 'Нема місця поруч (стіни або безпечна зона — вийдіть із села)'); };
    const spawner = el('label', 'display:flex;gap:4px;align-items:center;'); const auto = el('input'); auto.type = 'checkbox'; auto.checked = !!scene.sim.autoSpawn;
    auto.onchange = () => { scene.sim.autoSpawn = auto.checked; auto.blur(); }; spawner.append(auto, document.createTextNode('автоспавн'));
    box.append(row('Моб', mob, button('Додати 1', () => spawn(1)), count, button('Додати групу', () => spawn(Number(count.value))),
        button('Вбити всіх', () => { scene.sim.enemies.clear(); say('Ворогів прибрано'); }), spawner));

    // Лідер.
    const leaderCls = select(classIds.map(id => [id, className(id)]), scene.sim.squad.leader.classId);
    box.append(row('Лідер', leaderCls, button('Зробити лідером', () => say(labSetLeaderClass(scene, leaderCls.value) ? `Лідер тепер: ${className(leaderCls.value)} (картки лідера скинуто)` : 'Лідер вже цього класу'))));

    // Кіт у загін.
    const addCls = select(classIds.map(id => [id, className(id)]));
    box.append(row('У загін', addCls, button('Додати кота', () => { const u = scene.sim.squad.addUnit(addCls.value); say(u ? `+ ${className(addCls.value)}` : 'Загін повний (9)'); }),
        button('Прибрати останнього', () => { scene.sim.squad.removeLastUnit(); say('Останнього кота прибрано'); })));
    box.append(el('div', 'color:#9a8fa3;', 'Рівні, скидання рівня й перків — вкладка «Прокачка».'), status);
    root.append(box);
    // Після закриття-відкриття панелі тримаємо селектори в актуальному стані.
    const sync = () => { leaderCls.value = scene.sim.squad.leader.classId; auto.checked = !!scene.sim.autoSpawn; };
    const obs = new MutationObserver(sync); obs.observe(root, {attributes:true, attributeFilter:['class']});
    scene.events.once('shutdown', () => { obs.disconnect(); box.remove(); });
}
