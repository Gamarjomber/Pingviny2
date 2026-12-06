// RC37.90 — інтерфейс луту: HUD (золото, артефакти, стрічка знахідок), вікно нагороди скрині,
// інвентар (клавіша I), коваль і торговець. Усі діалоги ставлять симуляцію на паузу (LootSystem.blocking).
function lootEl(tag, cls = '', text = '') { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== '') e.textContent = text; return e; }
function lootButton(text, onClick, disabled = false, cls = '') {
    const b = lootEl('button', 'loot-btn ' + cls, text); b.type = 'button'; b.disabled = disabled;
    b.onclick = e => { e.stopPropagation(); b.blur(); if (!b.disabled) onClick(); };
    return b;
}
function lootCatName(u) { return u?.name ? displayReactionName(u) : HERO_CLASSES[lootClassOf(u)]?.name ?? ''; }
/** Картка предмета: значок, назва, опис, цифри (без категорій; рідкість — колір рамки й назви). */
function lootItemCard(item, extra = null) {
    const c = lootEl('div', 'loot-item tier-' + item.tier);
    const head = lootEl('div', 'loot-item-head');
    head.append(lootEl('span', 'loot-item-icon', lootItemIcon(item)), lootEl('strong', '', lootItemName(item)));
    c.append(head, lootEl('p', 'loot-item-desc', lootItemDesc(item)));
    for (const [k, v] of Object.entries(lootItemStats(item))) c.append(lootEl('div', 'loot-item-stat', lootStatLine(k, v)));
    if (item.passive) c.append(lootEl('div', 'loot-item-passive', '★ ' + LT('passiveDesc.' + item.passive)));
    if (item.curse) c.append(lootEl('div', 'loot-item-curse', '☠ ' + LT('curseDesc.' + item.curse)));
    if (extra) c.append(extra);
    return c;
}
function installLoot(scene) {
    const sim = scene.sim, loot = sim.loot;
    loot.enable();
    const view = new LootView(scene, sim);
    // ─── HUD ───
    const hud = lootEl('div', 'loot-hud'); hud.id = 'loot-hud';
    const goldEl = lootEl('div', 'loot-gold'), invBtn = lootButton(LT('inventory'), () => toggleInventory());
    const feed = lootEl('div', 'loot-feed');
    hud.append(goldEl, invBtn);
    const overlay = lootEl('div', 'loot-overlay'); overlay.hidden = true;
    document.body.append(hud, feed, overlay);
    let sig = '', hudSig = '', feedSig = '';
    const close = () => { loot.modal = null; loot.rev++; scene.input.keyboard?.resetKeys(); render(true); };
    const toggleInventory = () => { if (loot.modal?.kind === 'inventory') close(); else if (!loot.modal && !loot.reveals.length && !sim.mastery.pending && !sim.gameOver) { loot.modal = {kind: 'inventory'}; loot.rev++; render(true); } };
    const updateHud = () => {
        const s = `${loot.gold}|${loot.rev}`;
        if (s === hudSig) return; hudSig = s;
        goldEl.replaceChildren(lootEl('span', 'loot-coin'), lootEl('strong', '', String(loot.gold)), lootEl('small', '', LT('gold')));
        const fs = loot.recent.map(r => r.at + r.text).join('|');
        if (fs !== feedSig) { feedSig = fs; feed.replaceChildren(...loot.recent.filter(r => sim.time - r.at < 6).map(r => { const e = lootEl('div', 'loot-feed-row', r.text); e.style.color = r.color; return e; })); }
    };
    // ─── Діалоги ───
    const panel = (title, subtitle = '') => {
        const box = lootEl('div', 'loot-panel ui-panel'), head = lootEl('header', 'loot-panel-head');
        head.append(lootEl('h2', '', title)); if (subtitle) head.append(lootEl('p', '', subtitle));
        box.append(head); return box;
    };
    const goldLine = () => { const g = lootEl('div', 'loot-panel-gold'); g.append(lootEl('span', 'loot-coin'), lootEl('strong', '', String(loot.gold))); return g; };
    // Предмет зі скрині можна одразу перетягнути на будь-кого із загону (портрети внизу по центру).
    let dragReveal = null;
    const giveItem = (u, item) => {
        if (!lootCompatible(u, item)) return false;
        const owner = loot.ownerOf(item);
        if (owner === u) return false;
        if (owner && !loot.unequip(owner, item)) return false;
        return loot.equip(u, item);
    };
    const revealSquad = items => {
        const row = lootEl('div', 'reveal-squad');
        for (const u of loot.allHeroes()) {
            const cls = lootClassOf(u), color = '#' + HERO_CLASSES[cls].color.toString(16).padStart(6, '0');
            const fits = items.filter(i => lootCompatible(u, i));
            const card = lootEl('div', 'reveal-hero' + (fits.length ? ' fits' : ' nofit'));
            card.style.setProperty('--cls', color);
            const img = lootEl('img'); img.src = HERO_DOSSIERS[cls]?.portrait ?? ''; img.alt = ''; img.draggable = false;
            const gear = lootEl('div', 'reveal-hero-gear');
            for (const slot of LOOT_GEAR_SLOTS) { const it = u.gear?.[slot]; const s = lootEl('span', 'tier-' + (it?.tier ?? 'common'), it ? lootItemIcon(it) : '＋'); s.title = it ? lootItemName(it) : LT('itemSlot', LOOT_GEAR_SLOTS.indexOf(slot) + 1); if (items.includes(it)) s.classList.add('new'); gear.append(s); }
            card.append(img, lootEl('strong', '', lootCatName(u)), lootEl('small', '', HERO_CLASSES[cls].name), gear);
            card.ondragover = e => { if (dragReveal && lootCompatible(u, dragReveal)) { e.preventDefault(); card.classList.add('over'); } };
            card.ondragleave = () => card.classList.remove('over');
            card.ondrop = e => { e.preventDefault(); const it = dragReveal; dragReveal = null; if (it && giveItem(u, it)) render(true); };
            // Клік — вдягнути першу річ, що пасує цьому коту.
            card.onclick = e => { e.stopPropagation(); const it = fits.find(i => loot.ownerOf(i) !== u); if (it && giveItem(u, it)) render(true); };
            row.append(card);
        }
        return row;
    };
    // Скриня як у Vampire Survivors: ~1.3 с інтриги (скриня тремтить, промені), спалах і відкриття;
    // речі по центру, золото рахується внизу; потім «Далі». Enter під час інтриги — одразу відкрити.
    const REVEAL_SUSPENSE_MS = 1300;
    const renderReveal = r => {
        const wrap = lootEl('div', 'reveal-wrap vs-reveal kind-' + r.kind);
        r.t0 ??= performance.now();
        const opened = r.opened || performance.now() - r.t0 >= REVEAL_SUSPENSE_MS;
        if (!opened && !r.timer) r.timer = setTimeout(() => { r.opened = true; r.timer = null; render(true); }, REVEAL_SUSPENSE_MS - (performance.now() - r.t0));
        const art = LOOT_CHEST_ART[r.kind] ?? 'wood', stage = lootEl('div', 'vs-stage' + (opened ? ' open' : ''));
        const chest = lootEl('img', 'vs-chest'); chest.src = LOOT_TEXTURES[`chest_${art}_${opened ? 'open' : 'closed'}`] ?? ''; chest.alt = ''; chest.draggable = false;
        stage.append(lootEl('div', 'vs-rays'), lootEl('div', 'vs-flash'), chest);
        const title = lootEl('h2', 'vs-title', LT('chest.' + r.kind));
        wrap.append(title, stage);
        const items = r.rewards.filter(rw => rw.type === 'item').map(rw => rw.item), gold = r.rewards.find(rw => rw.type === 'gold')?.amount ?? 0;
        if (opened) {
            const row = lootEl('div', 'vs-items count-' + items.length);
            items.forEach((item, i) => {
                const owner = loot.ownerOf(item), card = lootItemCard(item, lootEl('small', 'reveal-where', owner ? '✔ ' + lootCatName(owner) : '🎒'));
                card.classList.add('vs-item'); card.style.animationDelay = r.shown ? '0s' : (i * .18) + 's'; if (r.shown) card.style.animation = 'none';
                card.draggable = true;
                card.ondragstart = e => { dragReveal = item; e.dataTransfer.setData('text/plain', String(item.uid)); e.dataTransfer.effectAllowed = 'move'; wrap.classList.add('dragging'); for (const h of wrap.querySelectorAll('.reveal-hero')) h.classList.add('target'); };
                card.ondragend = () => { wrap.classList.remove('dragging'); for (const h of wrap.querySelectorAll('.reveal-hero')) h.classList.remove('target', 'over'); };
                row.append(card);
            });
            if (r.rewards.some(rw => rw.type === 'chestin')) row.append(lootEl('div', 'vs-chestin', '🎁 ' + LT('chestin')));
            const goldEl = lootEl('div', 'vs-gold'), num = lootEl('strong', '', r.shown ? String(gold) : '0');
            goldEl.append(lootEl('span', 'loot-coin big'), num);
            if (!r.shown) { const start = performance.now(); const tick = () => { const k = Math.min(1, (performance.now() - start) / 700); num.textContent = String(Math.round(gold * k)); if (k < 1 && num.isConnected) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
            const next = lootButton(LT('continue') + ' (Enter)', () => { loot.reveals.shift(); loot.rev++; render(true); }, false, 'primary vs-next');
            wrap.append(row, goldEl, next);
            if (items.length) wrap.append(revealSquad(items));
            requestAnimationFrame(() => next.focus());
            r.shown = true;
        }
        return wrap;
    };
    let inventoryHero = null;
    let inventoryDrag = null;
    const renderInventory = () => {
        const heroes = loot.allHeroes();
        if (!heroes.includes(inventoryHero)) inventoryHero = heroes[0];
        const current = inventoryHero;
        const box = lootEl('div', 'loot-panel efb-inventory');
        const heading = lootEl('header', 'efb-inventory-head');
        heading.append(lootEl('h2','ttl',LT('invTitle')),goldLine(),lootButton('Esc · '+LT('close'),close));
        box.append(heading);
        const layout = lootEl('div','efb-inventory-columns');
        const roster = lootEl('section','efb-inventory-roster');
        const portrait = lootEl('section','efb-inventory-portrait fx spk');
        const detail = lootEl('section','efb-inventory-detail');
        const stopDrag = () => {inventoryDrag=null;};
        const equip = (hero, slot = null) => {
            const item = inventoryDrag;
            if (!item || !lootCompatible(hero,item) || !loot.pickSlot(hero,slot)) return;
            const owner = loot.ownerOf(item);
            if (owner === hero || (owner && !loot.unequip(owner,item))) return;
            if (loot.equip(hero,item,false,slot)) { stopDrag(); inventoryHero=hero; render(true); }
        };
        const drop = (element, action) => {
            element.ondragover = event => { if (inventoryDrag) event.preventDefault(); };
            element.ondrop = event => { event.preventDefault();event.stopPropagation();action();stopDrag(); };
        };
        const rarity = {common:'c',uncommon:'u',rare:'r',legendary:'l',cursed:'x'};
        const tile = (item, owner = null, slot = null) => {
            const t = lootEl('button','slot hov'+(item?'':' empty'),item?lootItemIcon(item):'+');
            t.type='button';
            t.dataset.slot=slot??'';
            if (!item) return t;
            t.dataset.r=rarity[item.tier];
            t.title=lootItemName(item)+'\n'+lootItemDesc(item);
            t.draggable=!owner||(!item.curse&&item.tier!=='common');
            if (t.draggable) {
                t.ondragstart=event=>{inventoryDrag=item;event.dataTransfer.setData('text/plain',String(item.uid));event.dataTransfer.effectAllowed='move';};
                t.ondragend=stopDrag;
            }
            if (!owner) t.onclick=()=>{if(current&&loot.equip(current,item))render(true);};
            else {
                t.onclick=()=>{roster.querySelector('[aria-pressed=true]')?.focus();};
                t.oncontextmenu=event=>{event.preventDefault();event.stopPropagation();if(loot.unequip(owner,item))render(true);};
            }
            return t;
        };
        for (const hero of heroes) {
            const row=lootEl('div','fx '+(hero===current?'gold':'dk')+' efb-inventory-row');
            const pick=lootButton(lootCatName(hero),()=>{inventoryHero=hero;render(true);});
            pick.setAttribute('aria-pressed',String(hero===current));
            const thumb=lootEl('img');thumb.src=HERO_DOSSIERS[lootClassOf(hero)]?.portrait??'';thumb.alt='';thumb.draggable=false;
            const bar=lootEl('div','bar');const hp=lootEl('i'); hp.style.width=(100*hero.hp/Math.max(1,hero.maxHp))+'%';hp.style.setProperty('--t','#8fd18f');bar.append(hp);
            const name=lootEl('div','efb-inventory-name');name.append(pick,bar);row.append(thumb,name);
            for (const slot of LOOT_GEAR_SLOTS) {const t=tile(hero.gear?.[slot],hero,slot);drop(t,()=>equip(hero,slot));row.append(t);}
            drop(row,()=>equip(hero));roster.append(row);
        }
        const bag=lootEl('div','efb-inventory-bag');
        for(const item of loot.bag) bag.append(tile(item));
        for(let i=loot.bag.length;i<12;i++) bag.append(lootEl('span','slot empty','+'));
        drop(bag,()=>{const owner=inventoryDrag&&loot.ownerOf(inventoryDrag);if(owner&&loot.unequip(owner,inventoryDrag))render(true);});
        roster.append(lootEl('h3','h',LT('bag')),bag);
        if (current) {
            const art=lootEl('img');art.src=HERO_DOSSIERS[lootClassOf(current)]?.portrait??'';art.alt=lootCatName(current);art.draggable=false;
            portrait.append(art);
            detail.append(lootEl('h2','',lootCatName(current)));
            const equipment=lootEl('div','efb-inventory-equipped');
            for (const slot of LOOT_GEAR_SLOTS) {
                const item=current.gear?.[slot], card=item?lootItemCard(item):lootEl('div','loot-item empty',LT('none'));
                card.prepend(tile(item,current,slot));
                drop(card,()=>equip(current,slot));
                equipment.append(card);
            }
            detail.append(equipment);
        }
        layout.append(roster,portrait,detail);box.append(layout);
        return box;
    };

    const renderBlacksmith = () => {
        const box = panel('⚒ ' + LT('blacksmith'), LT('blacksmithHint'));
        box.append(goldLine());
        const grid = lootEl('div', 'loot-shop-grid');
        const items = [...loot.allHeroes().flatMap(u => Object.values(u.gear ?? {}).filter(Boolean).map(i => ({i, u}))), ...loot.bag.map(i => ({i, u: null}))];
        if (!items.length) grid.append(lootEl('p', 'loot-muted', LT('none')));
        for (const {i, u} of items) {
            const a = lootEl('div', 'loot-actions');
            if (u) a.append(lootEl('small', 'loot-muted', `${LT('equipped')}: ${lootCatName(u)}`));
            const up = loot.upgradeCost(i);
            a.append(i.up >= LOOT_SHOP.upgrade.max ? lootEl('small', 'loot-muted', LT('maxed')) : lootButton(LT('upgrade', up + '🪙'), () => { loot.upgrade(i); render(true); }, loot.gold < up));
            if (i.curse) { const cc = loot.cleanseCost(i); a.append(lootButton(LT('cleanse', cc + '🪙'), () => { loot.cleanse(i); render(true); }, loot.gold < cc, 'curse')); }
            if (i.tier !== 'common' && i.tier !== 'uncommon' || Object.keys(i.stats).length > 1) { const rc = loot.reforgeCost(i); a.append(lootButton(LT('reforge', rc + '🪙'), () => { loot.reforge(i); render(true); }, loot.gold < rc)); }
            grid.append(lootItemCard(i, a));
        }
        box.append(grid, lootButton(LT('close') + ' (Esc)', close, false, 'primary'));
        return box;
    };
    const renderMerchant = n => {
        const box = panel('⚖ ' + LT('merchant'), LT('merchantHint'));
        box.append(goldLine());
        const grid = lootEl('div', 'loot-shop-grid');
        for (const o of n.stock ?? []) {
            const price = loot.offerPrice(o), buy = lootButton(LT('buy', price + '🪙'), () => { loot.buy(n, o); render(true); }, loot.gold < price, 'primary');
            if (o.type === 'item') grid.append(lootItemCard(o.item, buy));
            else { const c = lootEl('div', 'loot-item tier-' + (o.type === 'potion' ? 'uncommon' : 'rare')); c.append(lootEl('strong', '', o.type === 'potion' ? '🧪 ' + LT('potion') : '❔ ' + LT('artifactOffer')), lootEl('div', 'loot-item-stat', o.type === 'potion' ? LT('potionDesc') : LT('artifactOfferDesc')), buy); grid.append(c); }
        }
        const sell = lootEl('div', 'loot-shop-grid');
        if (!loot.bag.length) sell.append(lootEl('p', 'loot-muted', LT('none')));
        for (const i of loot.bag) sell.append(lootItemCard(i, lootButton(LT('sell', lootItemValue(i) + '🪙'), () => { loot.sell(i); render(true); })));
        box.append(grid, lootEl('h3', '', LT('bag')), sell, lootButton(LT('close') + ' (Esc)', close, false, 'primary'));
        return box;
    };
    // Дар івент-зони: 1 з 3 (прокляття відьми або благословення ельфа) на весь забіг.
    const renderBoon = m => {
        const witch = m.npc.kind === 'witch';
        const box = panel((witch ? '☾ ' : '✿ ') + LT(witch ? 'boonWitch' : 'boonElf'), LT(witch ? 'boonWitchHint' : 'boonElfHint'));
        box.classList.add('loot-boon', witch ? 'boon-witch' : 'boon-elf');
        const grid = lootEl('div', 'loot-shop-grid');
        for (const id of m.options) {
            const c = lootEl('div', 'loot-item ' + (witch ? 'tier-cursed' : 'tier-legendary'));
            c.append(lootEl('strong', '', eventBoonName(id)), lootEl('p', 'loot-item-desc', eventBoonDesc(id)),
                lootButton(LT('boonChoose'), () => { loot.boons.choose(m.npc, id); scene.input.keyboard?.resetKeys(); render(true); }, false, 'primary'));
            grid.append(c);
        }
        box.append(grid, lootButton(LT('boonLater') + ' (Esc)', close));
        return box;
    };
    const render = (force = false) => {
        updateHud();
        const reveal = loot.reveals[0] ?? null, m = loot.modal;
        const s = JSON.stringify([reveal ? loot.reveals.length : 0, m?.kind ?? '', loot.rev, loot.gold, GAME_LANGUAGE]);
        if (s === sig && !force) return; sig = s;
        overlay.replaceChildren();
        const content = reveal ? renderReveal(reveal) : m?.kind === 'inventory' ? renderInventory() : m?.kind === 'blacksmith' ? renderBlacksmith() : m?.kind === 'merchant' ? renderMerchant(m.npc) : m?.kind === 'boon' ? renderBoon(m) : null;
        overlay.hidden = !content;
        if (content) overlay.append(content);
    };
    const onKey = e => {
        const open = !overlay.hidden;
        if (open) {
            if (e.type !== 'keydown') { e.stopImmediatePropagation(); return; }
            if (loot.reveals.length && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); const r = loot.reveals[0]; if (!r.shown) { clearTimeout(r.timer); r.timer = null; r.opened = true; } else loot.reveals.shift(); loot.rev++; render(true); return; }
            if (e.key === 'Escape' || ((e.key === 'i' || e.key === 'I' || e.key === 'ш' || e.key === 'Ш') && loot.modal?.kind === 'inventory')) { e.preventDefault(); e.stopImmediatePropagation(); if (!loot.reveals.length) close(); return; }
            if (e.key !== 'Tab') e.stopImmediatePropagation();
            return;
        }
        if (e.type === 'keydown' && !e.repeat && (e.key === 'e' || e.key === 'E' || e.key === 'у' || e.key === 'У') && loot.nearNpc && !loot.modal) { e.preventDefault(); e.stopImmediatePropagation(); if (loot.openShop()) render(true); return; }
        if (e.type === 'keydown' && !e.repeat && (e.key === 'i' || e.key === 'I' || e.key === 'ш' || e.key === 'Ш')) { e.preventDefault(); toggleInventory(); }
    };
    window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true);
    const onUpdate = () => { view.draw(); render(); };
    scene.events.on('postupdate', onUpdate);
    scene.events.once('shutdown', () => { scene.events.off('postupdate', onUpdate); window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKey, true); hud.remove(); feed.remove(); overlay.remove(); view.destroy(); });
    scene.lootView = view;
    render(true);
    return view;
}
