// Шкала EXP і меню прокачки. Шкала копить досвід із запасом на кілька рівнів;
// меню відкривається кнопкою, клавішею L або само, коли шкала повна. Бій на паузі, поки меню відкрите.
var PERK_UI = Object.freeze({
    title:{en:'Squad upgrades',uk:'Прокачка загону',ru:'Прокачка отряда'},
    hint:{en:'Click a cat, then pick one of its cards. You can buy several levels while EXP lasts.',uk:'Натисніть на кота, потім оберіть одну з його карток. Можна купити кілька рівнів, поки вистачає EXP.',ru:'Нажмите на кота, затем выберите одну из его карт. Можно купить несколько уровней, пока хватает EXP.'},
    open:{en:'Upgrades (L)',uk:'Прокачка (L)',ru:'Прокачка (L)'}, close:{en:'Close (L)',uk:'Закрити (L)',ru:'Закрыть (L)'},
    leader:{en:'Leader',uk:'Лідер',ru:'Лидер'},
    style:{en:'AA style',uk:'Стиль АА',ru:'Стиль АА'}, aa:{en:'AA upgrade',uk:'Посилення АА',ru:'Усиление АА'},
    perk:{en:'Buff',uk:'Баф',ru:'Бафф'}, key:{en:'KEY',uk:'КЛЮЧОВИЙ',ru:'КЛЮЧЕВОЙ'},
    rank:{en:'Rank',uk:'Ранг',ru:'Ранг'}, cost:{en:'Price',uk:'Ціна',ru:'Цена'},
    banish:{en:'Banish',uk:'Вигнати',ru:'Изгнать'}, reroll:{en:'Reroll',uk:'Перекинути',ru:'Перебросить'},
    safe:{en:'Safe zone: rerolls {0}, banishes {1}',uk:'Сейф-зона: перекидань {0}, вигнань {1}',ru:'Сейф-зона: перебросов {0}, изгнаний {1}'},
    unsafe:{en:'Reroll and banish are free in safe zones.',uk:'Перекинути й вигнати можна безкоштовно в сейф-зонах.',ru:'Перебросить и изгнать можно бесплатно в сейф-зонах.'},
    anywhere:{en:'Debug: reroll/banish anywhere',uk:'Відлагодження: reroll/banish будь-де',ru:'Отладка: reroll/banish везде'},
    giveXp:{en:'Fill EXP (debug)',uk:'Заповнити EXP (відлагодження)',ru:'Заполнить EXP (отладка)'},
    owned:{en:'Already has',uk:'Вже є',ru:'Уже есть'}, none:{en:'nothing yet',uk:'поки нічого',ru:'пока ничего'},
    need:{en:'Needs {0} EXP (have {1})',uk:'Потрібно {0} EXP (є {1})',ru:'Нужно {0} EXP (есть {1})'},
    next:{en:'Lv {0} → {1}: {2} EXP',uk:'Рівень {0} → {1}: {2} EXP',ru:'Уровень {0} → {1}: {2} EXP'},
    current:{en:'Standard',uk:'Стандарт',ru:'Стандарт'}, noCards:{en:'No cards left for this cat.',uk:'Для цього кота карток більше немає.',ru:'Для этого кота карт больше нет.'}
});
// Іконка картки з атласу PERK_ICON_ATLAS (піксель-арт, без згладжування); size — сторона в px. Без іконки — null.
function perkIconElement(id,size){
    const n=PERK_ICONS[id];if(!n)return null;
    const a=PERK_ICON_ATLAS,k=size/a.cell,e=document.createElement('span');
    e.className='perk-icon';e.setAttribute('aria-hidden','true');
    e.style.cssText=`flex:0 0 ${size}px;width:${size}px;height:${size}px;display:inline-block;image-rendering:pixelated;background-image:url("${a.src}");background-repeat:no-repeat;`+
        `background-size:${a.columns*a.cell*k}px ${a.rows*a.cell*k}px;background-position:-${(n-1)%a.columns*a.cell*k}px -${Math.floor((n-1)/a.columns)*a.cell*k}px;`;
    return e;
}
for(const [k,row] of Object.entries(PERK_UI_I18N))if(PERK_UI[k])['ja','be','pl'].forEach((l,i)=>{PERK_UI[k][l]=row[i];});
function perkUi(key,...args){return formatLocalizedText(perkText(PERK_UI[key]),args);}
function perkStyleName(u){const id=Object.keys(u.perk?.ranks??{}).find(id=>PERK_BY_ID[id]?.kind==='style');return id?perkText(PERK_BY_ID[id].name):perkUi('current');}
function installMasteryPanel(scene){
    const m=scene.sim.mastery;m.enabled=true;
    const el=(tag,css='',text='')=>{const e=document.createElement(tag);if(css)e.style.cssText=css;if(text)e.textContent=text;return e;};
    const panel=el('div','display:none;');panel.id='mastery-panel';
    // Шкала EXP і кнопка меню (внизу зліва).
    // RC37.90: шкала EXP — сегментована, з переливом; позначки — ціни наступних рівнів котів; світиться, коли можна прокачатись.
    const hud=el('div');hud.id='mastery-xp';hud.className='xp-hud';
    const barBox=el('div');barBox.className='xp-box';
    const barText=el('div');barText.className='xp-text';const track=el('div');track.className='xp-track';
    const fill=el('div');fill.className='xp-fill';const ticks=el('div');ticks.className='xp-ticks';
    const tick=el('div');tick.className='xp-tick main';tick.title='';
    track.append(fill,ticks,tick);barBox.append(barText,track);
    const openBtn=el('button','',perkUi('open'));openBtn.type='button';openBtn.className='xp-open';
    openBtn.onclick=e=>{e.stopPropagation();openBtn.blur();toggle();};
    hud.append(barBox,openBtn);document.body.append(panel,hud);
    let sig='';
    // ─────────────── RC37.91: меню прокачки за концептом власника ───────────────
    // Ліворуч вертикальна шкала EXP; у центрі три колонки: герой на п'єдесталі зі слотами спорядження,
    // три бафи стовпчиком, пергамент зі статами; внизу — вкладки котів кольором класу;
    // справа внизу — сумка: інвентар у правій нижній чверті екрана, речі перетягуються на героя.
    const kindColor={style:'#c58cff',aa:'#7fb8e8',perk:'#a9c98c',key:'#ffb04a'};
    const unitCls=u=>u.classId||(u.lootLeader?'knight':'knight');
    const catName=u=>u.name?displayReactionName(u):HERO_CLASSES[unitCls(u)].name;
    const hex=c=>'#'+c.toString(16).padStart(6,'0');
    const cx=(tag,cls='',text='')=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=='')e.textContent=text;return e;};
    const cbtn=(text,cls,onClick,disabled=false)=>{const b=cx('button',cls,text);b.type='button';b.disabled=disabled;b.onclick=e=>{e.stopPropagation();b.blur();if(!b.disabled){onClick();render(true);}};return b;};
    let bagOpen=false,dragItem=null,tip=null;
    const lootOn=()=>!!scene.sim.loot?.enabled;
    // Підказка-картка предмета біля курсора.
    const showTip=(item,ev)=>{hideTip();if(!item||typeof lootItemCard!=='function')return;tip=lootItemCard(item);tip.classList.add('lvl-tip');document.body.append(tip);moveTip(ev);};
    const moveTip=ev=>{if(!tip)return;const w=tip.offsetWidth,h=tip.offsetHeight;tip.style.left=Math.min(innerWidth-w-8,ev.clientX+16)+'px';tip.style.top=Math.max(8,Math.min(innerHeight-h-8,ev.clientY-h/2))+'px';};
    const hideTip=()=>{tip?.remove();tip=null;};
    // Плитка предмета: значок слоту в рамці кольору тиру; перетягується.
    const itemTile=(item,{owner=null,slot=null}={})=>{
        const t=cx('div','lvl-item'+(item?' tier-'+item.tier:' empty'));
        if(!item){t.append(cx('span','lvl-item-icon','＋'),cx('small','',LT('itemSlot',LOOT_GEAR_SLOTS.indexOf(slot)+1)));return t;}
        t.append(cx('span','lvl-item-icon',lootItemIcon(item)),cx('small','',lootItemName(item)));
        if(item.up)t.append(cx('b','lvl-item-up','+'+item.up));
        if(item.curse)t.append(cx('b','lvl-item-lock','🔒'));
        t.onmouseenter=e=>showTip(item,e);t.onmousemove=moveTip;t.onmouseleave=hideTip;
        const movable=!owner||(!item.curse&&item.tier!=='common');
        if(movable){
            t.draggable=true;
            t.ondragstart=e=>{dragItem={item,owner};hideTip();e.dataTransfer.setData('text/plain',String(item.uid));e.dataTransfer.effectAllowed='move';panel.classList.add('dragging');markTargets(item);};
            t.ondragend=()=>{dragItem=null;panel.classList.remove('dragging');markTargets(null);};
        }
        // Клік по речі в сумці — вдягнути на поточного кота (якщо пасує).
        if(!owner)t.onclick=e=>{e.stopPropagation();const u=m.pending?.unit;if(u&&lootCompatible(u,item)&&scene.sim.loot.equip(u,item)){hideTip();render(true);}};
        return t;
    };
    // Під час перетягування підсвічуються слоти, куди річ пасує.
    const markTargets=item=>{for(const s of panel.querySelectorAll('[data-drop-slot]')){const u=m.pending?.unit;s.classList.toggle('drop-ok',!!item&&!!u&&!u.gear?.[s.dataset.dropSlot]?.curse&&u.gear?.[s.dataset.dropSlot]!==item);}panel.querySelector('.lvl-hero')?.classList.toggle('drop-ok',!!item&&!!m.pending?.unit&&lootCompatible(m.pending.unit,item));};
    const dropOnHero=(e,u,key=null)=>{e.preventDefault();e.stopPropagation();const d=dragItem;dragItem=null;panel.classList.remove('dragging');markTargets(null);if(!d||!u)return;const L=scene.sim.loot;if(d.owner){if(d.owner===u)return;if(!L.unequip(d.owner,d.item))return;}if(lootCompatible(u,d.item))L.equip(u,d.item,false,key);render(true);};
    const acceptDrop=(el,fn)=>{el.ondragover=e=>{if(dragItem){e.preventDefault();e.dataTransfer.dropEffect='move';}};el.ondrop=fn;};
    // ── Колонка героя ──
    const heroColumn=u=>{
        const col=cx('section','lvl-hero'),cls=unitCls(u),color=hex(HERO_CLASSES[cls].color);col.style.setProperty('--cls',color);
        const head=cx('header','lvl-hero-head');
        head.append(cx('strong','',catName(u)),cx('small','',`${HERO_CLASSES[cls].name}${u===scene.sim.squad.leader?' · '+perkUi('leader'):''}`),cx('span','lvl-hero-level',LT('level',u.perk?.level??1)));
        const stage=cx('div','lvl-stage');const img=cx('img','lvl-portrait');img.src=HERO_DOSSIERS[cls]?.portrait??'';img.alt='';img.draggable=false;
        stage.append(cx('div','lvl-glow'),img,cx('div','lvl-pedestal'));
        col.append(head,stage);
        if(lootOn()){
            const slots=cx('div','lvl-slots');
            for(const slot of LOOT_GEAR_SLOTS){const item=u.gear?.[slot]??null,cell=itemTile(item,{owner:u,slot});cell.dataset.dropSlot=slot;acceptDrop(cell,e=>dropOnHero(e,u,slot));slots.append(cell);}
            col.append(slots);
            acceptDrop(col,e=>dropOnHero(e,u));
        }
        // Уже взяті картки: компактні значки під героєм.
        const owned=cx('div','lvl-owned');
        owned.append(cx('span','lvl-owned-style',`${perkUi('style')}: ${perkStyleName(u)}`));
        for(const id of Object.keys(u.perk?.ranks??{}).filter(id=>PERK_BY_ID[id]&&PERK_BY_ID[id].kind!=='style')){const d=PERK_BY_ID[id],chip=cx('span','lvl-chip'),icon=perkIconElement(id,18);chip.style.borderColor=kindColor[d.kind];if(icon)chip.append(icon);chip.append(d.max>1?String(u.perk.ranks[id]):'');chip.title=`${perkText(d.name)}${d.max>1?` ${u.perk.ranks[id]}/${d.max}`:''}`;owned.append(chip);}
        col.append(owned);
        return col;
    };
    // ── Три бафи ──
    const offerCard=(u,id,i)=>{
        const d=PERK_BY_ID[id],rank=perkRank(u,id),can=m.affordable(u);
        const c=cx('div','lvl-card kind-'+d.kind+(can?'':' locked'));c.setAttribute('data-perk',id);
        const pick=cx('button','lvl-card-pick');pick.type='button';pick.disabled=!can;
        const icon=perkIconElement(id,56);if(icon)pick.append(icon);
        const body=cx('div','lvl-card-body');
        const top=cx('div','lvl-card-top');top.append(cx('span','lvl-card-kind',perkUi(d.kind)),cx('span','lvl-card-tags',d.tags.map(t=>PERK_TAGS[t].icon).join(' ')),cx('kbd','',String(i+1)));
        top.firstChild.style.color=kindColor[d.kind];
        body.append(top,cx('strong','lvl-card-name',perkText(d.name)));
        if(d.max>1)body.append(cx('small','lvl-card-rank',`${perkUi('rank')} ${rank} → ${rank+1} / ${d.max}`));
        body.append(cx('p','lvl-card-desc',perkDescribe(d,rank+1)));
        if(d.cost)body.append(cx('small','lvl-card-cost',`${perkUi('cost')}: ${perkText(d.cost)}`));
        pick.append(body);
        pick.onclick=e=>{e.stopPropagation();pick.blur();if(m.choose(u,id))render(true);};
        const ban=cbtn('✕','lvl-card-ban',()=>m.banish(u,id),!m.canBanish());ban.title=perkUi('banish');
        c.append(pick,ban);return c;
    };
    const cardsColumn=u=>{
        const col=cx('section','lvl-cards'),offer=u.perk?.offer??[];
        const head=cx('header','lvl-cards-head');
        head.append(cx('span',m.affordable(u)?'ok':'need',m.affordable(u)?perkUi('next',u.perk?.level??1,(u.perk?.level??1)+1,m.costFor(u)):perkUi('need',m.costFor(u),Math.floor(m.xp))));
        if(u.perk?.free)head.append(cx('span','ok',`free ×${u.perk.free}`));
        const heading=cx('div','efb-level-heading');
        const face=cx('img');face.src=HERO_DOSSIERS[unitCls(u)]?.portrait??'';face.alt='';
        heading.append(face,cx('strong','',catName(u)),cx('span','',`${u.perk?.level??1} →`),cx('span','ok',String((u.perk?.level??1)+1)));
        col.append(heading,head);
        if(!offer.length)col.append(cx('p','lvl-empty',perkUi('noCards')));
        offer.forEach((id,i)=>col.append(offerCard(u,id,i)));
        const foot=cx('footer','lvl-cards-foot');
        foot.append(cx('small','',m.safe?perkUi('safe',m.freeAnywhere?'∞':m.safeRerolls,m.freeAnywhere?'∞':m.safeBanishes):perkUi('unsafe')),cbtn('⟳ '+perkUi('reroll')+((m.bonusRerolls??0)>0?' ✦'+m.bonusRerolls:''),'lvl-btn',()=>m.reroll(u),!m.canReroll()));
        col.append(foot);return col;
    };
    // ── Стати (пергамент) ──
    const statValue=(u,k)=>{const s=unitStats(u);return k==='hp'?`${Math.round(u.maxHp)}`:k==='attackSpeed'?`${Math.round(effectiveStats(scene.sim.squad,u).cur.attackSpeed)}%`:k==='healing'?`${Math.round(s.healing)}%`:k==='damage'?`${s.damage>=0?'+':''}${Math.round(s.damage)}%`:k==='defence'?`${Math.round(s.defence)}%`:`${Math.round(s[k])}%`;};
    const statsColumn=u=>{
        const col=cx('section','lvl-stats');col.append(cx('h3','',LT('statsTitle')));
        const list=cx('div','lvl-stat-list');
        const keys=lootOn()?statPointKeys(u):['hp','damage','attackSpeed','critChance','critDamage','defence'];
        for(const k of keys){
            const row=cx('div','lvl-stat');
            const line=cx('div','lvl-stat-line');line.append(cx('span','',LT('stat.'+k)),cx('strong','',statValue(u,k)));row.append(line);
            if(lootOn()){
                const loot=scene.sim.loot,pts=u.statPoints?.[k]??0,lvl=(STAT_LEVEL_GROWTH[k]??0)*((u.perk?.level??1)-1),fromPts=pts*STAT_POINT_VALUE[k],gear=(u.statBonus?.[k]??0)-lvl-fromPts;
                const fmt=v=>`${v>=0?'':'−'}${Math.round(Math.abs(v)*10)/10}${LOOT_STAT_PCT[k]?'%':''}`;
                row.title=LT('statFrom',fmt(lvl),fmt(fromPts),fmt(gear));
                const ctl=cx('div','lvl-stat-ctl'),pips=cx('span','stat-pips');
                for(let i=0;i<STAT_POINT_MAX;i++){const d=cx('i');if(i<pts)d.className='on';pips.append(d);}
                const plus=cbtn(pts>=STAT_POINT_MAX?LT('statMax'):`+${fmt(STAT_POINT_VALUE[k])} · ${statPointCost(u,k)}`,'lvl-plus',()=>loot.buyStat(u,k),!loot.canBuyStat(u,k));plus.setAttribute('data-stat',k);plus.title=LT('statPlus',fmt(STAT_POINT_VALUE[k]),statPointCost(u,k));
                ctl.append(pips,plus);row.append(ctl);
            }
            list.append(row);
        }
        col.append(list);
        if(lootOn())col.append(cx('p','lvl-stats-note',LT('levelGrowth')),cx('p','lvl-stats-note dim',LT('statsHint')));
        return col;
    };
    // ── Вертикальна шкала EXP ──
    const xpColumn=()=>{
        const cap=Math.max(1,m.cap),pct=Math.min(100,m.xp/cap*100),u=m.pending?.unit,next=u?m.costFor(u):m.cost;
        const col=cx('aside','lvl-xp'+(u&&m.affordable(u)?' ready':''));
        const tube=cx('div','lvl-xp-tube'),fillEl=cx('div','lvl-xp-fill');fillEl.style.height=pct+'%';
        const mark=cx('div','lvl-xp-mark');mark.style.bottom=Math.min(100,next/cap*100)+'%';mark.title=`${next} EXP`;
        tube.append(fillEl,mark);
        col.append(cx('strong','lvl-xp-num',String(Math.floor(m.xp))),cx('small','',`/ ${cap}`),tube,cx('span','lvl-xp-bolt','⚡'),cx('small','lvl-xp-label','EXP'));
        return col;
    };
    // ── Вкладки котів ──
    const tabsRow=p=>{
        const row=cx('nav','lvl-tabs');
        for(const u of p.units){
            const cls=unitCls(u),t=cx('button','lvl-tab'+(p.unit===u?' active':'')+(m.affordable(u)?' can':''));t.type='button';t.style.setProperty('--cls',hex(HERO_CLASSES[cls].color));t.setAttribute('data-unit',String(u.id));
            const face=cx('img');face.src=HERO_DOSSIERS[cls]?.portrait??'';face.alt='';face.draggable=false;
            t.append(face,cx('strong','',catName(u)),cx('small','',`${LT('level',u.perk?.level??1)} · ${u.perk?.free?`free ×${u.perk.free}`:m.costFor(u)+' EXP'}`));
            t.onclick=e=>{e.stopPropagation();t.blur();m.select(u);render(true);};
            if(lootOn())acceptDrop(t,e=>{m.select(u);dropOnHero(e,u);});
            row.append(t);
        }
        return row;
    };
    // ── Сумка: інвентар у правій нижній чверті ──
    const bagPanel=()=>{
        const L=scene.sim.loot,box=cx('section','lvl-bag');
        const head=cx('header','');head.append(cx('h3','',`🎒 ${LT('bag')}`),cx('span','lvl-bag-gold',`🪙 ${L.gold}`),cbtn('✕','lvl-bag-close',()=>{bagOpen=false;}));
        box.append(head,cx('p','lvl-bag-hint',LT('bagHint')));
        const grid=cx('div','lvl-bag-grid');
        if(!L.bag.length)grid.append(cx('p','lvl-empty',LT('none')));
        for(const item of L.bag){const t=itemTile(item);if(m.pending?.unit&&!lootCompatible(m.pending.unit,item))t.classList.add('dim');grid.append(t);}
        box.append(grid);
        // Скинути річ із героя назад у сумку.
        acceptDrop(box,e=>{e.preventDefault();const d=dragItem;dragItem=null;panel.classList.remove('dragging');markTargets(null);if(d?.owner)L.unequip(d.owner,d.item);render(true);});
        return box;
    };
    const updateHud=()=>{
        const cap=Math.max(1,m.cap),pct=Math.min(100,m.xp/cap*100),cheapest=m.cost;
        const ready=m.xp>=cheapest&&m.eligible().length>0;
        barText.replaceChildren(el('span','',ready?'★ '+LT('xpReady'):'EXP'),el('span','',`${Math.floor(m.xp)} / ${cap}`));
        fill.style.width=pct+'%';tick.style.left=Math.min(100,cheapest/cap*100)+'%';tick.title=`${cheapest} EXP`;
        hud.classList.toggle('ready',ready);
        const costs=[...new Set(m.eligible().map(u=>m.costFor(u)))].filter(c=>c!==cheapest&&c<cap).sort((a,b)=>a-b);
        const tsig=costs.join(',')+'/'+cap;if(ticks.dataset.sig!==tsig){ticks.dataset.sig=tsig;ticks.replaceChildren(...costs.map(c=>{const t=el('div');t.className='xp-tick';t.style.left=(c/cap*100)+'%';t.title=`${c} EXP`;return t;}));}
        openBtn.textContent=m.pending?perkUi('close'):perkUi('open');
    };
    const render=(force=false)=>{
        m.refresh();updateHud();installDev();
        const p=scene.sim.gameOver?null:m.pending;
        const next=p?JSON.stringify([scene.sim.loot?.rev,scene.sim.loot?.gold,bagOpen,p.units.map(u=>[u.id,u.perk?.level]),p.unit?.id,p.unit?.perk?.offer,Math.floor(m.xp),m.canReroll(),m.canBanish(),m.safeRerolls,m.safeBanishes,m.bonusRerolls]):'';
        if(next===sig&&!force)return;
        if(dragItem&&!force)return; // не перебудовувати DOM посеред перетягування
        sig=next;hideTip();
        panel.replaceChildren();panel.style.display=p?'flex':'none';panel.className=p?'lvl-menu':'';if(!p){bagOpen=false;return;}
        const board=cx('div','lvl-board');
        const u=p.unit;
        const top=cx('header','lvl-top');top.append(cx('h2','',perkUi('title')),cx('small','',perkUi('hint')),cbtn('✕','lvl-close',()=>m.close()));top.lastChild.title=perkUi('close');
        board.append(top);
        const cols=cx('div','lvl-cols');
        if(u)cols.append(heroColumn(u),cardsColumn(u),statsColumn(u));
        board.append(cols,tabsRow(p));
        panel.append(xpColumn(),board);
        if(lootOn()){
            const bagBtn=cbtn('🎒','lvl-bag-btn'+(bagOpen?' open':''),()=>{bagOpen=!bagOpen;});bagBtn.title=LT('bag');
            if(scene.sim.loot.bag.length)bagBtn.append(cx('b','',String(scene.sim.loot.bag.length)));
            panel.append(bagBtn);
            if(bagOpen)panel.append(bagPanel());
        }
    };
    const toggle=()=>{if(m.pending)m.close();else m.open();render(true);};
    // Кнопки відлагодження в дев-панелі (клавіша ', вкладка «Прокачка»).
    function installDev(){
        const root=document.getElementById('panel');if(!root||root.querySelector('.perk-dev'))return;
        const box=el('div','margin:6px 0;padding:6px;border:1px solid #3a2f4a;display:flex;flex-direction:column;gap:6px;');box.className='perk-dev';
        const give=el('button','',perkUi('giveXp'));give.type='button';give.onclick=e=>{e.stopPropagation();m.earn(m.cap);give.blur();render(true);};
        const label=el('label','font-size:12px;display:flex;gap:6px;align-items:center;');const cb=el('input');cb.type='checkbox';cb.checked=m.freeAnywhere;cb.onchange=()=>{m.freeAnywhere=cb.checked;cb.blur();render(true);};
        label.append(cb,document.createTextNode(perkUi('anywhere')));box.append(give,label);
        // Лаба: кому — весь загін або один кіт; безкоштовні рівні, скидання рівня й карток.
        const row=el('div','display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12px;');
        const who=el('select');who.className='lab-target';
        const fillWho=()=>{const keep=who.value;who.replaceChildren(el('option','','Весь загін'));who.lastChild.value='all';
            for(const u of m.heroes()){const o=el('option','',`${u===scene.sim.squad.leader?'★ ':''}${catName(u)} (${HERO_CLASSES[u.classId].name}) · Lv ${u.perk?.level??1}${u.perk?.free?` +${u.perk.free}`:''}`);o.value=String(u.id);who.append(o);}
            who.value=[...who.options].some(o=>o.value===keep)?keep:'all';};
        who.addEventListener('focus',fillWho);who.addEventListener('mousedown',fillWho);fillWho();
        const targets=()=>{fillWho();return who.value==='all'?m.heroes():m.heroes().filter(u=>String(u.id)===who.value);};
        const devBtn=(text,fn,title='')=>{const b=el('button','',text);b.type='button';if(title)b.title=title;b.onclick=e=>{e.stopPropagation();b.blur();fn();fillWho();render(true);};return b;};
        // Видає рівні й одразу відкриває меню карток (дев-панель закривається, щоб його було видно).
        const levels=n=>devBtn(`+${n} рів.`,()=>{if(!m.grantFreeLevels(targets(),n))return;root.classList.add('hidden');m.close();m.open();},`${n} безкоштовних виборів картки кожному обраному коту`);
        row.append(el('span','','Кому:'),who,levels(1),levels(3),levels(5),
            devBtn('Скинути рівень',()=>m.resetLevels(targets()),'Рівень → 1, EXP → 0; картки лишаються'),
            devBtn('Скинути перки',()=>m.resetPerks(targets()),'Прибрати всі картки й стиль, рівень → 1'));
        box.append(row);
        // Ріст від рівня героїв (data/level-scaling.js): стати котів і сила/кількість ворогів. Зберігається в localStorage.
        const grow=el('div','display:grid;grid-template-columns:1fr 70px;gap:3px 8px;align-items:center;font-size:12px;');
        const fillGrow=()=>{grow.replaceChildren(el('b','grid-column:1/3;','Ріст від рівня героїв'));
            for(const [kind,key,label,step] of LEVEL_SCALING_FIELDS){
                const inp=el('input','width:70px;');inp.type='number';inp.step=String(step);inp.value=String(levelScalingTable(String(kind))[String(key)]);
                inp.onchange=()=>{setLevelScaling(String(kind),String(key),Number(inp.value));inp.blur();};
                inp.addEventListener('keydown',e=>e.stopPropagation());
                grow.append(el('span','',String(label)),inp);}
            const reset=el('button','grid-column:1/3;','Скинути до дефолтів');reset.type='button';reset.onclick=e=>{e.stopPropagation();reset.blur();resetLevelScaling();fillGrow();};
            grow.append(el('span','grid-column:1/3;opacity:.7;',`Рівень героїв зараз: ${heroAverageLevel(scene.sim.squad)} · ворогам ×${enemyLevelMult('hp',heroAverageLevel(scene.sim.squad)).toFixed(2)} ХП`),reset);};
        fillGrow();box.append(grow);
        (root.querySelector('.btns')??root.lastChild)?.after(box);
    }
    const onKey=e=>{
        if(e.repeat)return;
        if(e.key==='l'||e.key==='L'||e.key==='д'||e.key==='Д'){toggle();return;}
        const p=m.pending;if(!p?.unit)return;
        if(e.key==='Escape'){e.preventDefault();toggle();return;}
        const i=Number(e.key)-1,offer=p.unit.perk?.offer??[];
        if(i>=0&&i<offer.length){m.choose(p.unit,offer[i]);render(true);}
    };
    window.addEventListener('keydown',onKey);
    const onUpdate=()=>render();scene.events.on('postupdate',onUpdate);
    scene.events.once('shutdown',()=>{document.querySelector('.lvl-tip')?.remove();scene.events.off('postupdate',onUpdate);window.removeEventListener('keydown',onKey);panel.remove();hud.remove();document.querySelector('#panel .perk-dev')?.remove();});
    render(true);
}
