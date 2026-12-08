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
    const icon=efbItemArt(item.base);icon.classList.add('loot-item-icon');
    const title=lootEl('div');title.append(lootEl('strong','',lootItemName(item)),lootEl('small','efb-item-tier',LT('tier.'+item.tier)));
    c.style.setProperty('--item-tier',LOOT_TIER_COLOR[item.tier]);
    head.append(icon,title);
    c.append(head, lootEl('p', 'loot-item-desc', lootItemDesc(item)));
    for (const [k, v] of Object.entries(lootItemStats(item))) c.append(lootEl('div', 'loot-item-stat', `${LT('stat.'+k)} ${efbStatBonus(k,v)}`));
    if (item.passive) c.append(lootEl('div', 'loot-item-passive', '★ ' + LT('passiveDesc.' + item.passive)));
    if (item.curse) c.append(lootEl('div', 'loot-item-curse', '☠ ' + LT('curseDesc.' + item.curse)));
    if (extra) c.append(extra);
    return c;
}
function efbGearBonuses(item){
    const values=lootItemStats(item);
    for(const key of ['hp','defence']){
        const passive=item.passive==='colossus'?LOOT_PASSIVES.colossus[key]:0;
        const curse=LOOT_CURSES[item.curse]?.[key]??0;
        if(passive||curse)values[key]=(values[key]??0)+passive+curse;
    }
    return values;
}
function efbGearDeltas(item,equipped){
    const before=equipped?efbGearBonuses(equipped):{},after=efbGearBonuses(item);
    const changes=[];
    for(const stat of new Set([...Object.keys(before),...Object.keys(after)])){
        const delta=(after[stat]??0)-(before[stat]??0);
        if(Math.abs(delta)>.00001)changes.push(lootEl('span',delta>0?'gain':'loss',LT('stat.'+stat)+' '+efbStatBonus(stat,delta)));
    }
    return changes;
}
function installLoot(scene) {
    const sim = scene.sim, loot = sim.loot;
    loot.enable();
    const view = new LootView(scene, sim);
    // ─── HUD ───
    const hud = lootEl('div', 'loot-hud'); hud.id = 'loot-hud';
    const goldEl = lootEl('div', 'loot-gold');
    const feed = lootEl('div', 'loot-feed');
    hud.append(goldEl);
    const overlay = lootEl('div', 'loot-overlay'); overlay.hidden = true;
    document.body.append(hud, feed, overlay);
    scene.lootFeed=feed;
    scene.efbHudLeft?.append(feed);
    const goldFormat=new Intl.NumberFormat(GAME_NUMBER_LOCALE);
    let sig = '', hudSig = '', feedEntry = null, feedDeadline = -1;
    const close = () => { loot.modal = null; loot.rev++; scene.input.keyboard?.resetKeys(); render(true); };
    const updateHud = () => {
        if (hudSig !== String(loot.gold)) {
            if(hudSig&&loot.gold>Number(hudSig))efbFeedback(goldEl);
            hudSig = String(loot.gold);
            goldEl.replaceChildren(lootEl('span','loot-coin'),lootEl('strong','',goldFormat.format(loot.gold)),lootEl('small','',LT('gold')));
        }
        const latest=loot.recent.at(-1);
        if(latest===feedEntry&&sim.time<feedDeadline)return;
        if(!latest||sim.time-latest.at>=6){
            if(feed.childElementCount)feed.replaceChildren();
            feedEntry=latest;
            feedDeadline=Infinity;
            return;
        }
        const current=loot.recent.filter(entry=>sim.time-entry.at<6).slice(-3);
        feed.replaceChildren(...current.map(entry=>{
            const row=lootEl('div','loot-feed-row',entry.text);
            row.style.setProperty('--loot-notice',entry.color);
            return row;
        }));
        feedEntry=latest;
        feedDeadline=current[0].at+6;
    };
    // ─── Діалоги ───
    const panel = (title, subtitle = '') => {
        const box = lootEl('div', 'loot-panel ui-panel'), head = lootEl('header', 'loot-panel-head');
        head.append(lootEl('h2', '', title)); if (subtitle) head.append(lootEl('p', '', subtitle));
        box.append(head); return box;
    };
    const goldLine = () => { const g = lootEl('div', 'loot-panel-gold'); g.append(lootEl('span', 'loot-coin'), lootEl('strong', '', goldFormat.format(loot.gold))); return g; };
    // Предмет зі скрині можна одразу перетягнути на будь-кого із загону (портрети внизу по центру).
    let dragReveal = null;
    // Use the standing gameplay frame with the same variant and hair palette as SquadView.
    const heroSprite = u => {
        const base=HERO_CLASSES[lootClassOf(u)].sprite;
        const variant=u===sim.squad.leader?base:resolveSpriteVariant(base,u.id);
        const first=spriteTextureKey(variant,0);
        const key=scene.textures.exists(first)?first:spriteTextureKey(base,0);
        const source=scene.textures.get(hairTexture(scene,key,u.hairColorId)).getSourceImage();
        const canvas=lootEl('canvas','reveal-sprite');
        canvas.width=source.width;canvas.height=source.height;
        canvas.getContext('2d').drawImage(source,0,0);
        canvas.setAttribute('aria-hidden','true');
        return canvas;
    };
    const transferSlot = (u,item) => {
        if(!item||!lootCompatible(u,item))return null;
        const owner=loot.ownerOf(item);
        if(owner===u||(owner&&(item.curse||item.tier==='common')))return null;
        return loot.pickSlot(u);
    };
    const giveItem = (u,item) => {
        const slot=transferSlot(u,item);
        if(!slot)return;
        const owner=loot.ownerOf(item);
        if(owner&&!loot.unequip(owner,item))return;
        if(loot.equip(u,item,false,slot)){
            render(true);
            overlay.querySelector('.vs-next')?.focus({preventScroll:true});
        }
    };
    const revealSquad = items => {
        const section=lootEl('section','reveal-recipients');
        const row=lootEl('div','reveal-squad');
        const detail=lootEl('div','reveal-comparison');
        detail.setAttribute('aria-live','polite');
        const slotTitle=slot=>LT('gearSlot',LOOT_GEAR_SLOTS.indexOf(slot)+1);
        for(const u of loot.allHeroes()){
            const cls=lootClassOf(u),owned=items.find(i=>loot.ownerOf(i)===u);
            const item=items.find(i=>transferSlot(u,i));
            const slot=item&&transferSlot(u,item);
            const card=lootEl('button','reveal-hero');
            card.type='button';card.disabled=!slot;
            card.dataset.equipped=String(!!owned);
            card.style.setProperty('--cls','#'+HERO_CLASSES[cls].color.toString(16).padStart(6,'0'));
            const gear=lootEl('div','reveal-hero-gear');
            for(const key of LOOT_GEAR_SLOTS){
                const it=u.gear?.[key],cell=lootEl('span','tier-'+(it?.tier??'common'),it?'':'–');
                if(it)cell.append(efbItemArt(it.base));
                cell.title=slotTitle(key)+(it?' · '+lootItemName(it):'');
                cell.classList.toggle('destination',key===slot);
                gear.append(cell);
            }
            card.append(heroSprite(u),lootEl('strong','',lootCatName(u)),lootEl('small','',HERO_CLASSES[cls].name),gear);
            if(owned)card.append(lootEl('small','reward-owner',LT('equipped')));
            else if(!slot){
                const locked=items.find(i=>loot.ownerOf(i)&&i.curse);
                card.append(lootEl('small','',locked?LT('cursedLocked'):tr('ui.cursedEquipment')));
            }
            const preview=()=>{
                if(!slot)return;
                const old=u.gear?.[slot];
                detail.replaceChildren(lootEl('strong','',lootCatName(u)+' · '+slotTitle(slot)),
                    lootEl('span','',old?lootItemName(old)+' → '+lootItemName(item):lootItemName(item)),
                    ...efbGearDeltas(item,old));
            };
            card.onfocus=card.onmouseenter=preview;
            card.onclick=()=>giveItem(u,item);
            card.ondragover=e=>{if(transferSlot(u,dragReveal)){e.preventDefault();preview();card.classList.add('over');}};
            card.ondragleave=()=>card.classList.remove('over');
            card.ondrop=e=>{e.preventDefault();card.classList.remove('over');const chosen=dragReveal;dragReveal=null;giveItem(u,chosen);};
            row.append(card);
        }
        const owner=loot.ownerOf(items[0]);
        detail.append(lootEl('span','',owner?LT('equipped')+' · '+lootCatName(owner):LT('bag')));
        section.append(row,detail);return section;
    };
    // Скриня як у Vampire Survivors: ~1.3 с інтриги (скриня тремтить, промені), спалах і відкриття;
    // речі по центру, золото рахується внизу; потім «Далі». Enter під час інтриги — одразу відкрити.
    const REVEAL_SUSPENSE_MS = 1050;
    const renderReveal = r => {
        const wrap = lootEl('div', 'reveal-wrap vs-reveal kind-' + r.kind);
        r.t0 ??= performance.now();
        const opened = r.opened || performance.now() - r.t0 >= REVEAL_SUSPENSE_MS;
        if (!opened && !r.timer) r.timer = setTimeout(() => { r.opened = true; r.timer = null; render(true); }, REVEAL_SUSPENSE_MS - (performance.now() - r.t0));
        const art = LOOT_CHEST_ART[r.kind] ?? 'wood', stage = lootEl('div', 'vs-stage' + (opened ? ' open' : ''));
        const chest = lootEl('img', 'vs-chest'); chest.src = LOOT_TEXTURES[`chest_${art}_${opened ? 'open' : 'closed'}`] ?? ''; chest.alt = ''; chest.draggable = false;
        stage.append(lootEl('div', 'vs-rays'), lootEl('div', 'vs-flash'), chest);
        const title = lootEl('h2', 'vs-title', LT(r.kind==='sealed'?'chest.unsealed':'chest.'+r.kind));
        wrap.append(title, stage);
        const items = r.rewards.filter(rw => rw.type === 'item').map(rw => rw.item), gold = r.rewards.find(rw => rw.type === 'gold')?.amount ?? 0;
        if (opened) {
            const row = lootEl('div', 'vs-items count-' + items.length);
            items.forEach((item, i) => {
                const card = lootItemCard(item);
                card.classList.add('vs-item'); card.style.animationDelay = r.shown ? '0s' : (i * .18) + 's'; if (r.shown) card.style.animation = 'none';
                card.draggable = true;
                card.ondragstart = e => { dragReveal = item; e.dataTransfer.setData('text/plain', String(item.uid)); e.dataTransfer.effectAllowed = 'move'; wrap.classList.add('dragging'); for (const h of wrap.querySelectorAll('.reveal-hero')) h.classList.add('target'); };
                card.ondragend = () => { dragReveal=null;wrap.classList.remove('dragging'); for (const h of wrap.querySelectorAll('.reveal-hero')) h.classList.remove('target', 'over'); };
                row.append(card);
            });
            if (r.rewards.some(rw => rw.type === 'chestin')) row.append(lootEl('div', 'vs-chestin', '🎁 ' + LT('chestin')));
            const goldEl = lootEl('div', 'vs-gold'), num = lootEl('strong', '', r.shown ? String(gold) : '0');
            goldEl.append(lootEl('span', 'loot-coin big'), num);
            if (!r.shown) { const start = performance.now(); const tick = () => { const k = Math.min(1, (performance.now() - start) / 700); num.textContent = String(Math.round(gold * k)); if (k < 1 && num.isConnected) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
            const next = lootButton(LT('continue') + ' (Enter)', () => { loot.reveals.shift(); loot.rev++; render(true); }, false, 'primary vs-next');
            wrap.append(row, goldEl);
            if (items.length) wrap.append(revealSquad(items));
            wrap.append(next);
            requestAnimationFrame(() => next.focus());
            r.shown = true;
        }
        return wrap;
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
        const content = reveal ? renderReveal(reveal) : m?.kind === 'blacksmith' ? renderBlacksmith() : m?.kind === 'merchant' ? renderMerchant(m.npc) : m?.kind === 'boon' ? renderBoon(m) : null;
        overlay.hidden = !content;
        if (content) overlay.append(content);
    };
    const onKey = e => {
        if (sim.mastery.pending || document.querySelector('#mastery-panel.efb-squad-window:not([hidden])')) return;
        const open = !overlay.hidden;
        if (open) {
            if (e.type !== 'keydown') { e.stopImmediatePropagation(); return; }
            if(loot.reveals.length&&['Enter',' '].includes(e.key)&&e.target instanceof HTMLButtonElement&&overlay.contains(e.target)){
                e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)e.target.click();return;
            }
            if(e.key==='Tab'){
                const buttons=[...overlay.querySelectorAll('button:enabled')];
                if(buttons.length&&((e.shiftKey&&e.target===buttons[0])||(!e.shiftKey&&e.target===buttons.at(-1)))){
                    e.preventDefault();buttons[e.shiftKey?buttons.length-1:0].focus();
                }
                e.stopImmediatePropagation();return;
            }
            if (loot.reveals.length && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); const r = loot.reveals[0]; if (!r.shown) { clearTimeout(r.timer); r.timer = null; r.opened = true; } else loot.reveals.shift(); loot.rev++; render(true); return; }
            if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (!loot.reveals.length) close(); return; }
            if (e.key !== 'Tab') e.stopImmediatePropagation();
            return;
        }
        if (e.type === 'keydown' && !e.repeat && (e.key === 'e' || e.key === 'E' || e.key === 'у' || e.key === 'У') && loot.nearNpc && !loot.modal) { e.preventDefault(); e.stopImmediatePropagation(); if (loot.openShop()) render(true); return; }
    };
    window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true);
    const onUpdate = () => { view.draw(); render(); };
    scene.events.on('postupdate', onUpdate);
    scene.events.once('shutdown', () => { scene.events.off('postupdate', onUpdate); window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKey, true); hud.remove(); feed.remove(); scene.lootFeed=null; overlay.remove(); view.destroy(); });
    scene.lootView = view;
    render(true);
    return view;
}
