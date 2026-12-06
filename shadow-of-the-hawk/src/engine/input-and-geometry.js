var InputController = class {
    scene;
    getLeaderPos;
    deadzone;
    keys;
    /** @type {{button:number,x:number,y:number}[]} */
    orders = [];
    constructor(scene, getLeaderPos, deadzone = 6) {
        this.scene = scene;
        this.getLeaderPos = getLeaderPos;
        this.deadzone = deadzone;
        if(scene.sim?.squad){
            scene.input.mouse?.disableContextMenu();
            const click=(pointer,objects)=>{
                if(!scene.scene.isActive()||scene.sim.gameOver||scene.sim.mastery.pending||scene.ending||objects?.length)return;
                if(pointer.button!==2&&(pointer.button!==0||!scene.sim.squad.tactical))return;
                const p=scene.cameras.main.getWorldPoint(pointer.x,pointer.y);
                if(this.orders.length<8)this.orders.push({button:pointer.button,x:p.x,y:p.y});
            };
            scene.input.on('pointerdown',click);
            scene.events.on('pause',()=>{this.orders.length=0;});
            scene.events.once('shutdown',()=>{scene.input.off('pointerdown',click);this.orders.length=0;});
        }
        let r = scene.input.keyboard, i = PhaserEngine.Input.Keyboard.KeyCodes;
        this.keys = {
            left: r.addKey(i.LEFT), right: r.addKey(i.RIGHT), a: r.addKey(i.A), d: r.addKey(i.D), space: r.addKey(i.SPACE), shift: r.addKey(i.SHIFT), alt: r.addKey(i.ALT), f: r.addKey(i.F)
        };
    }
    read() {
        let e = this.keys, t = (e.right.isDown || e.d.isDown ? 1 : 0) - (e.left.isDown || e.a.isDown ? 1 : 0), n = null;
        if (t === 0) {
            let e = this.scene.input.activePointer, t = this.scene.cameras.main.getWorldPoint(e.x, e.y), r = this.getLeaderPos();
            Math.hypot(t.x - r.x, t.y - r.y) > this.deadzone && (n = Math.atan2(t.y - r.y, t.x - r.x));
        }
        return {
            orders:this.orders, targetAngle: e.shift.isDown?null:n, turnAxis: e.shift.isDown?0:t, dash: e.space.isDown, brake: false, slowTime: e.shift.isDown, highlightDeployed: e.alt.isDown, ability: e.f.isDown
        };
    }
};
var TAU = Math.PI * 2;
var clamp = (e, t, n) => Math.min(n, Math.max(t, e));
var lerp = (e, t, n) => e + (t - e) * n;
function wrapAngle(angle) {
    let wrapped = (angle + Math.PI) % TAU;
    return wrapped < 0 && (wrapped += TAU), wrapped - Math.PI;
}
// Ручний зум гравця поверх автоматичного (zoomSteps): множник і межі. Крок ×1.15 за натискання.
var CAMERA_USER_ZOOM = {mult:1, step:1.15, min:.4, max:3};
var CameraRig = class {
    cam;
    cfg;
    cx = 0;
    cy = 0;
    zoom;
    constructor(camera, config, origin) {
        this.cam = camera;
        this.cfg = config;
        this.cx = origin.x;
        this.cy = origin.y;
        this.zoom = config.zoomSteps[0]?.zoom ?? 1;
        camera.setZoom(this.zoom * CAMERA_USER_ZOOM.mult);
        camera.roundPixels = false;
        camera.centerOn(this.cx, this.cy);
        // Ручний зум: Shift + Num+ (або Shift + =) — ближче, Shift + Num− (або Shift + −) — далі. Множник живе між сценами.
        const onKey = ev => {
            if (!ev.shiftKey || ['INPUT', 'SELECT', 'TEXTAREA'].includes(/** @type {HTMLElement} */ (ev.target)?.tagName)) return;
            const dir = ev.code === 'NumpadAdd' || ev.code === 'Equal' ? 1 : ev.code === 'NumpadSubtract' || ev.code === 'Minus' ? -1 : 0;
            if (!dir) return;
            ev.preventDefault();
            CAMERA_USER_ZOOM.mult = clamp(CAMERA_USER_ZOOM.mult * CAMERA_USER_ZOOM.step ** dir, CAMERA_USER_ZOOM.min, CAMERA_USER_ZOOM.max);
        };
        globalThis.addEventListener?.('keydown', onKey);
        camera.scene?.events?.once('shutdown', () => globalThis.removeEventListener?.('keydown', onKey));
    }
    update(dt, leader, cursor, unitCount) {
        let i = this.cfg, a = clamp((cursor.x - leader.x) * i.cursorLook, -i.cursorLookMax, i.cursorLookMax), o = clamp((cursor.y - leader.y) * i.cursorLook, -i.cursorLookMax, i.cursorLookMax), s = 1 - Math.exp(-i.followLerp * dt);
        this.cx = lerp(this.cx, leader.x + a, s);
        this.cy = lerp(this.cy, leader.y + o, s);
        let c = i.zoomSteps[0]?.zoom ?? 1;
        for (let e of i.zoomSteps)
            unitCount >= e.fromUnits && (c = e.zoom);
        this.zoom = lerp(this.zoom, c, 1 - Math.exp(-i.zoomLerp * dt));
        this.cam.setZoom(this.zoom * CAMERA_USER_ZOOM.mult);
        this.cam.centerOn(this.cx, this.cy);
    }
    // Legacy diagnostic hooks: deliberate no-ops. Camera never shakes for combat events.
    shake(duration, intensity) {}
    impact() {}
};
var SpatialGrid = class {
    cell;
    cells = new Map;
    constructor(cellSize = 32) {
        this.cell = cellSize;
    }
    clear() {
        this.cells.clear();
    }
    key(cellX, cellY) {
        return (cellX + 32768) * 65536 + (cellY + 32768);
    }
    insert(entityIndex, x, y) {
        let r = this.key(Math.floor(x / this.cell), Math.floor(y / this.cell)), i = this.cells.get(r);
        i ? i.push(entityIndex) : this.cells.set(r, [entityIndex]);
    }
    query(x, y, radius, visit) {
        let i = this.cell, a = Math.floor((x - radius) / i), o = Math.floor((x + radius) / i), s = Math.floor((y - radius) / i), c = Math.floor((y + radius) / i);
        for (let e = a; e <= o; e++)
            for (let t = s; t <= c; t++) {
                let n = this.cells.get(this.key(e, t));
                if (n)
                    for (let e = 0; e < n.length; e++)
                        visit(n[e]);
            }
    }
};
function circleRectContact(rect, x, y, radius) {
    let closestX = clamp(x, rect.x, rect.x + rect.w), closestY = clamp(y, rect.y, rect.y + rect.h), offsetX = x - closestX, offsetY = y - closestY, distanceSquared = offsetX * offsetX + offsetY * offsetY;
    if (distanceSquared > 1e-9) {
        if (distanceSquared >= radius * radius)
            return null;
        let e = Math.sqrt(distanceSquared);
        return { nx: offsetX / e, ny: offsetY / e, depth: radius - e };
    }
    let left = x - rect.x, right = rect.x + rect.w - x, top = y - rect.y, bottom = rect.y + rect.h - y, minDepth = Math.min(left, right, top, bottom);
    return minDepth === left ? { nx: -1, ny: 0, depth: left + radius } : minDepth === right ? { nx: 1, ny: 0, depth: right + radius } : minDepth === top ? { nx: 0, ny: -1, depth: top + radius } : { nx: 0, ny: 1, depth: bottom + radius };
}
function circleCircleContact(circle, x, y, radius) {
    let offsetX = x - circle.x, offsetY = y - circle.y, distance = Math.hypot(offsetX, offsetY), combinedRadius = circle.r + radius;
    return distance >= combinedRadius ? null : distance < 1e-6 ? { nx: 1, ny: 0, depth: combinedRadius } : { nx: offsetX / distance, ny: offsetY / distance, depth: combinedRadius - distance };
}
// RC37.96 — сітка перешкод для великих наборів (арени пака на одній мапі): кандидати з комірок, у вихідному порядку.
// Індекс прив'язаний до масиву й перебудовується, коли змінюється його довжина (руїни храму додають стіни).
var SOLID_GRID_CELL = 96, SOLID_GRID_MIN = 64;
/** @type {WeakMap<any[], {length:number, cells:Map<number, number[]>}>} */
var SOLID_GRID = new WeakMap();
function solidGrid(solids) {
    let g = SOLID_GRID.get(solids);
    if (g && g.length === solids.length) return g;
    /** @type {Map<number, number[]>} */ const cells = new Map();
    solids.forEach((s, i) => {
        const x0 = s.kind === `rect` ? s.x : s.x - s.r, y0 = s.kind === `rect` ? s.y : s.y - s.r, x1 = s.kind === `rect` ? s.x + s.w : s.x + s.r, y1 = s.kind === `rect` ? s.y + s.h : s.y + s.r;
        for (let cy = Math.floor(y0 / SOLID_GRID_CELL); cy <= Math.floor(y1 / SOLID_GRID_CELL); cy++) for (let cx = Math.floor(x0 / SOLID_GRID_CELL); cx <= Math.floor(x1 / SOLID_GRID_CELL); cx++) {
            const key = cx * 65536 + cy; let list = cells.get(key); if (!list) cells.set(key, list = []); list.push(i);
        }
    });
    g = {length: solids.length, cells}; SOLID_GRID.set(solids, g); return g;
}
/** Перешкоди, що можуть торкатися прямокутника, у вихідному порядку масиву. */
function solidCandidates(solids, left, top, right, bottom) {
    if (solids.length < SOLID_GRID_MIN || right - left > SOLID_GRID_CELL * 24 || bottom - top > SOLID_GRID_CELL * 24) return solids;
    const {cells} = solidGrid(solids), seen = new Set();
    for (let cy = Math.floor(top / SOLID_GRID_CELL); cy <= Math.floor(bottom / SOLID_GRID_CELL); cy++) for (let cx = Math.floor(left / SOLID_GRID_CELL); cx <= Math.floor(right / SOLID_GRID_CELL); cx++) {
        const list = cells.get(cx * 65536 + cy); if (list) for (const i of list) seen.add(i);
    }
    return [...seen].sort((a, b) => a - b).map(i => solids[i]);
}
function solidContact(solids, x, y, radius) {
    let deepestContact = null;
    // Cheap broad phase: distant obstacles cannot have a contact. Keep the
    // original narrow phase and original ordering, including tie breaking.
    const pad = Math.max(radius, .00004);
    for (const a of solidCandidates(solids, x - pad, y - pad, x + pad, y + pad)) {
        if (a.kind === `rect`) {
            if (x < a.x - pad || x > a.x + a.w + pad || y < a.y - pad || y > a.y + a.h + pad) continue;
        } else {
            const reach = a.r + pad;
            if (Math.abs(x - a.x) > reach || Math.abs(y - a.y) > reach) continue;
        }
        const e = a.kind === `rect` ? circleRectContact(a, x, y, radius) : circleCircleContact(a, x, y, radius);
        e && (!deepestContact || e.depth > deepestContact.depth) && (deepestContact = e);
    }
    return deepestContact;
}

// Conservative segment bounds: use the same sample points as before, but
// test only obstacles capable of intersecting the sampled swept rectangle.
function solidsAlongSegment(solids, ax, ay, bx, by, radius) {
    const pad = Math.max(radius, .00004);
    const left = Math.min(ax,bx)-pad, right = Math.max(ax,bx)+pad;
    const top = Math.min(ay,by)-pad, bottom = Math.max(ay,by)+pad;
    return solidCandidates(solids, left, top, right, bottom).filter(s => s.kind === `rect`
        ? s.x <= right && s.x+s.w >= left && s.y <= bottom && s.y+s.h >= top
        : s.x-s.r <= right && s.x+s.r >= left && s.y-s.r <= bottom && s.y+s.r >= top);
}
