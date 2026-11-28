// Пасивка паладина «кільце» (з демо GRA, перенесено з нашого RC37.47).
// Лідер-лицар замикає коло — торкається кінця хвоста (≥ minUnits котів).
// Коти й сам лицар стають у вершини правильного n-кутника (центр вільний): щит-поглинач і бонус шкоди загону.
// Ривок (після dashGrace) розриває кільце. На перезарядці дотик працює як звичайно (відкус / рикошет).
var PALADIN_RING = Object.freeze({minUnits:2,touchPad:3,spacingMult:2.2,shieldFraction:.5,duration:10,cooldown:90,damageMult:1.15,dashGrace:.5});
var PALADIN_RING_ID = `paladinRing`;
function paladinRingSlots(n, side) {
    if (n <= 1) return [{x:0,y:-side*.6}];
    if (n === 2) return [{x:-side/2,y:0},{x:side/2,y:0}];
    const r = side / (2 * Math.sin(Math.PI / n)), out = [];
    for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + Math.PI * 2 * k / n; out.push({x:Math.cos(a)*r,y:Math.sin(a)*r}); }
    return out;
}
// Порядок котів по колу зберігається (за або проти годинникової), сумарний шлях мінімальний.
function paladinRingOrder(units, slots, cx, cy) {
    const n = units.length; let best = units.map((_, i) => i), bestCost = Infinity;
    for (const dir of [1, -1]) for (let shift = 0; shift < n; shift++) {
        let cost = 0;
        for (let i = 0; i < n; i++) { const s = slots[((shift + dir * i) % n + n) % n]; cost += (units[i].x - cx - s.x) ** 2 + (units[i].y - cy - s.y) ** 2; }
        if (cost < bestCost) { bestCost = cost; best = units.map((_, i) => ((shift + dir * i) % n + n) % n); }
    }
    return best;
}
function isKnightLeader(h) { return (h.classId || 'knight') === 'knight'; }
