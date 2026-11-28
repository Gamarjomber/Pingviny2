var WORLD_BORDER = 64;
function createLocationArena(e, t, n, r = 1) {
    let i = new SeededRandom(n), a = Math.round(e.width * r), o = Math.round(e.height * r);
    /** @type {Array<{kind: string, x: number, y: number, w?: number, h?: number, r?: number}>} */
    let s = [{
            kind: `rect`, x: -64, y: -64, w: a + 128, h: WORLD_BORDER
        }, {
            kind: `rect`, x: -64, y: o, w: a + 128, h: WORLD_BORDER
        }, {
            kind: `rect`, x: -64, y: 0, w: WORLD_BORDER, h: o
        }, {
            kind: `rect`, x: a, y: 0, w: WORLD_BORDER, h: o
        }], c = { x: 220, y: o / 2, heading: 0 }, l = [{ x: c.x, y: c.y, r: 160 }], u = (e, t, n, r = 40) => l.every(i => Math.hypot(i.x - e, i.y - t) > i.r + n + r), d = (e, t, n, r = 200) => {
        for (let a = 0; a < r; a++) {
            let r = i.range(t, n), a = i.range(e + 80, o - e - 80);
            if (u(r, a, e))
                return { x: r, y: a };
        }
        return null;
    }, f = { ...d(70, a - 420, a - 160) ?? { x: a - 260, y: o / 2 }, r: 70 };
    l.push({ x: f.x, y: f.y, r: f.r });
    let p = [];
    for (let e of t) {
        let t = zoneDefinitions.find(t => t.id === e);
        if (!t)
            continue;
        let n = d(t.radius, 520, a - 560);
        n && (p.push({
            id: e, x: n.x, y: n.y, r: t.radius
        }), l.push({ x: n.x, y: n.y, r: t.radius }));
    }
    let m = Math.round(a * o / 9e4);
    for (let e = 0; e < m; e++)
        if (i.next() < .6) {
            let e = i.range(22, 42), t = d(e, 320, a - 120, 40);
            if (!t)
                continue;
            s.push({
                kind: `circle`, x: t.x, y: t.y, r: e
            });
            l.push({ x: t.x, y: t.y, r: e });
        }
        else {
            let e = i.next() < .5 ? 22 : i.range(90, 160), t = e === 22 ? i.range(90, 160) : 22, n = d(Math.max(e, t) / 2, 320, a - 120, 40);
            if (!n)
                continue;
            s.push({
                kind: `rect`, x: n.x - e / 2, y: n.y - t / 2, w: e, h: t
            });
            l.push({ x: n.x, y: n.y, r: Math.max(e, t) / 2 });
        }
    return {
        width: a, height: o, solids: s, spawn: c, zones: p, exit: f, floorTint: e.floorTint
    };
}
