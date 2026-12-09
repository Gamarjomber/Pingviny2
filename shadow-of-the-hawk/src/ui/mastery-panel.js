// Шкала EXP і меню прокачки. Шкала копить досвід із запасом на кілька рівнів;
// меню відкривається кнопкою, клавішею L або само, коли шкала повна. Бій на паузі, поки меню відкрите.
var PERK_UI = Object.freeze({
    title:{en:'Squad progression',uk:'Розвиток загону',ru:'Развитие отряда'},
    hint:{en:'Click a cat, then pick one of its cards. You can buy several levels while EXP lasts.',uk:'Натисніть на кота, потім оберіть одну з його карток. Можна купити кілька рівнів, поки вистачає EXP.',ru:'Нажмите на кота, затем выберите одну из его карт. Можно купить несколько уровней, пока хватает EXP.'},
    open:{en:'Upgrades (L)',uk:'Прокачка (L)',ru:'Прокачка (L)'}, close:{en:'Close (L)',uk:'Закрити (L)',ru:'Закрыть (L)'},
    leader:{en:'Leader',uk:'Лідер',ru:'Лидер'},
    style:{en:'Attack styles',uk:'Стилі атак',ru:'Стили атак'}, aa:{en:'Attack upgrades',uk:'Посилення атак',ru:'Усиление атак'},
    perk:{en:'Bonuses',uk:'Бонуси',ru:'Бонусы'}, key:{en:'Keystones',uk:'Ключові',ru:'Ключевые'},
    rank:{en:'Rank',uk:'Ранг',ru:'Ранг'}, cost:{en:'Price',uk:'Ціна',ru:'Цена'},
    banish:{en:'Exclude',uk:'Виключити',ru:'Исключить'}, reroll:{en:'Refresh choices',uk:'Оновити вибір',ru:'Обновить выбор'},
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
    const panel=el('div','display:none;');panel.id='mastery-panel';panel.hidden=true;
    const stopFit=efbFit(panel);
    // Шкала EXP і кнопка меню (внизу зліва).
    // RC37.90: шкала EXP — сегментована, з переливом; позначки — ціни наступних рівнів котів; світиться, коли можна прокачатись.
    const hud=el('div');hud.id='mastery-xp';hud.className='xp-hud';
    const barBox=el('div');barBox.className='xp-box';
    const barText=el('div');barText.className='xp-text';const track=el('div');track.className='xp-track';
    const fill=el('div');fill.className='xp-fill';const ticks=el('div');ticks.className='xp-ticks';
    const tick=el('div');tick.className='xp-tick main';tick.title='';
    track.append(fill,ticks,tick);barBox.append(barText,track);
    const openBtn=el('button');openBtn.type='button';openBtn.className='xp-open';
    openBtn.append(el('kbd','','L'),el('span','',tr('470')));
    openBtn.setAttribute('aria-controls',panel.id);
    openBtn.onclick=e=>{e.stopPropagation();openBtn.blur();toggle();};
    hud.append(barBox,openBtn);document.body.append(panel,hud);
    let xpPulse=null;
    const offXp=scene.sim.bus.on('xpCollected',()=>{
        if(xpPulse?.playState==='running')return;
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
            xpPulse=track.animate([{filter:'brightness(1.43)'},{filter:'brightness(1)'}],{duration:225});
    });
    scene.events.once('shutdown',()=>{offXp();xpPulse?.cancel();});
    let sig='';
    // ─────────────── RC37.91: меню прокачки за концептом власника ───────────────
    // Ліворуч вертикальна шкала EXP; у центрі три колонки: герой на п'єдесталі зі слотами спорядження,
    // три бафи стовпчиком, пергамент зі статами; внизу — вкладки котів кольором класу;
    // справа внизу — сумка: інвентар у правій нижній чверті екрана, речі перетягуються на героя.
    const kindColor={style:'#c58cff',aa:'#7fb8e8',perk:'#a9c98c',key:'#ffb04a'};
    const unitCls=u=>lootClassOf(u);
    const catName=u=>u.name?displayReactionName(u):HERO_CLASSES[unitCls(u)].name;
    const hex=c=>'#'+c.toString(16).padStart(6,'0');
    const cx=(tag,cls='',text='')=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=='')e.textContent=text;return e;};
    const cbtn=(text,cls,onClick,disabled=false)=>{const b=cx('button',cls,text);b.type='button';b.disabled=disabled;b.onclick=e=>{e.stopPropagation();b.blur();if(!b.disabled){onClick();render(true);}};return b;};
    const scrollPanes=['.efb-roster-list','.efb-bag-grid','.efb-stats-scroll','.efb-learned-perks'];
    let squadOpen=false,showOffer=false,ownsPause=false,selected=null,selectedOffer=null,dragItem=null,perkFilter='all';
    const feedbackMs=2200;
    let upgradeFeedback=null,levelFeedback=null;
    const lootOn=()=>!!scene.sim.loot?.enabled;
    const growthSnapshot=u=>effectiveStats(scene.sim.squad,u).cur;
    const formatCurrentStat=(key,value)=>Number.isFinite(value)
        ?Number(value.toFixed(1)).toLocaleString(GAME_NUMBER_LOCALE)+(['hp','attack','range','healing'].includes(key)?'':'%')
        :'—';
    const showGrowth=(unit,before,perk=null)=>{
        const after=growthSnapshot(unit);
        const changes=new Map();
        for(const [key,value] of Object.entries(after)){
            const previous=formatCurrentStat(key,before[key]);
            if(previous!==formatCurrentStat(key,value))changes.set(key,previous);
        }
        upgradeFeedback={unit,changes,perk,until:showOffer?null:performance.now()+feedbackMs};
    };
    const hideTip=()=>efbHideTooltip();
    // Equipment and the shared bag use the same commands as the loot system.
    const roster = () => lootOn() ? scene.sim.loot.allHeroes() : [scene.sim.squad.leader, ...scene.sim.squad.aliveUnits(), ...scene.sim.squad.fallen];
    const selectHero = u => {
        if(selected!==u)panel.querySelector('.efb-learned-perks')?.scrollTo(0,0);
        selected = u;
        if (m.pending?.units.includes(u)) m.select(u);
        showOffer = false;
        render(true);
    };
    const stopDrag = () => {
        dragItem = null;
        for (const target of panel.querySelectorAll('.drop')) target.classList.remove('drop');
    };
    const targetSlot = (u, key) => {
        const L = scene.sim.loot;
        if (!dragItem || !lootCompatible(u, dragItem)) return null;
        const owner = L.ownerOf(dragItem);
        if (owner === u && !key) return null;
        const slot = L.pickSlot(u, key);
        return slot && u.gear?.[slot] !== dragItem ? slot : null;
    };
    const acceptDrop = (el, allowed, action) => {
        el.ondragover = event => {
            if (!dragItem) return;
            event.stopPropagation();
            if (!allowed()) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = 'move';
            el.classList.add('drop');
        };
        el.ondragleave = () => el.classList.remove('drop');
        el.ondrop = event => {
            if (!dragItem) return;
            event.preventDefault();event.stopPropagation();
            if (allowed()) action();
            stopDrag();render(true);
        };
    };
    const gearDrop = (el,u,key=null) => acceptDrop(el,()=>!!targetSlot(u,key),()=>{
        const L=scene.sim.loot,item=dragItem,slot=targetSlot(u,key);
        const owner=L.ownerOf(item);
        if (owner && !L.unequip(owner,item)) return;
        if (L.equip(u,item,false,slot)) selected=u;
    });
    const itemTile = (item, owner=null, slot=null) => {
        const tile=cx('button','slot hov'+(item?'':' empty'),item?'':'+');
        tile.type='button';
        if (owner) {tile.dataset.dropSlot=slot;gearDrop(tile,owner,slot);}
        if (!item) {tile.setAttribute('aria-label',LT('itemSlot',LOOT_GEAR_SLOTS.indexOf(slot)+1));return tile;}
        tile.append(efbItemArt(item.base));
        tile.dataset.itemId=String(item.uid);
        tile.style.setProperty('--item-color',LOOT_TIER_COLOR[item.tier]);
        tile.setAttribute('aria-label',lootItemName(item));
        if (item.up) tile.append(cx('small','lvl-item-up','+'+item.up));
        if (item.curse) tile.append(cx('small','lvl-item-lock','🔒'));
        efbBindTooltip(tile,()=>{
            const tip=lootItemCard(item);
            if(owner||!selected||!lootCompatible(selected,item))return tip;
            const key=scene.sim.loot.pickSlot(selected);
            if(!key){tip.append(cx('p','efb-gear-compare',tr('ui.cursedEquipment')));return tip;}
            const equipped=selected.gear?.[key];
            if(!equipped)return tip;
            const changes=efbGearDeltas(item,equipped);
            if(changes.length){
                const compare=cx('section','efb-gear-compare');
                compare.append(cx('strong','',tr('ui.compareGear',lootItemName(equipped))),...changes);
                tip.append(compare);
            }
            return tip;
        });
        tile.draggable=!owner||(!item.curse&&item.tier!=='common');
        if (tile.draggable) {
            tile.ondragstart=event=>{dragItem=item;hideTip();event.dataTransfer.setData('text/plain',String(item.uid));event.dataTransfer.effectAllowed='move';};
            tile.ondragend=stopDrag;
        }
        if (owner) tile.oncontextmenu=event=>{event.preventDefault();event.stopPropagation();if(scene.sim.loot.unequip(owner,item))render(true);};
        else tile.onclick=()=>{if(selected&&scene.sim.loot.equip(selected,item))render(true);};
        return tile;
    };
    const progressBar=(value,color)=>{
        const bar=cx('div','bar'),fill=cx('i');
        fill.style.width=`${Math.max(0,Math.min(100,value))}%`;fill.style.setProperty('--t',color);
        bar.append(fill);return bar;
    };
    const silhouette=(u,width,height)=>{
        const cls=unitCls(u),icon=cx('div','cat'),mask=cx('div');
        icon.style.width=`${width}px`;icon.style.height=`${height}px`;
        mask.style.backgroundColor=hex(HERO_CLASSES[cls].color);
        mask.style.maskImage=`url("${spriteFrames[cls][0]}")`;
        icon.append(mask);return icon;
    };
    const canUpgrade=u=>m.pending?.units.includes(u)&&m.affordable(u);
    const upgradeButton=u=>cbtn(`▲ ${m.costFor(u)} XP`,'efb-upgrade hov'+(canUpgrade(u)?' ok':''),()=>{
        selected=u;m.select(u);selectedOffer=null;showOffer=true;
    },!m.pending?.units.includes(u));
    const rosterColumn = heroes => {
        const left=cx('section','efb-squad-roster');
        const list=cx('div','efb-roster-list');
        left.append(list);
        for (const u of heroes) {
            const row=cx('div',`fx ${u===selected?'gold':'dk'} efb-roster-row`);
            row.dataset.unit=String(u.id);
            row.style.setProperty('--p','4px 6px');
            const pick=cbtn('','efb-hero-pick hov',()=>selectHero(u));
            pick.setAttribute('aria-pressed',String(u===selected));
            const meta=cx('div','efb-hero-meta'),name=cx('div','efb-hero-name');
            name.append(cx('span','',catName(u)),cx('small','m',LT('level',u.perk?.level??1)));
            meta.append(name,progressBar(100*u.hp/Math.max(1,u.maxHp),u.hp/u.maxHp<.3?'#e0453a':hex(HERO_CLASSES[unitCls(u)].color)));
            pick.append(silhouette(u,46,54),meta);row.append(pick);
            if(lootOn()){
                for(const slot of LOOT_GEAR_SLOTS)row.append(itemTile(u.gear?.[slot],u,slot));
                gearDrop(row,u);
            }
            row.append(upgradeButton(u));list.append(row);
        }
        if (lootOn()) left.append(equipmentPanel(selected),bagPanel());
        return left;
    };
    const equipmentPanel=u=>{
        const section=cx('section','efb-equipment');
        section.append(cx('h3','h',efbCardLabel('gear')));
        const equipment=cx('div','efb-squad-equipment');
        for(const slot of LOOT_GEAR_SLOTS){
            const item=u.gear?.[slot],card=cx('article','fx dk efb-equipment-card');
            const body=cx('div','efb-equipment-summary');
            if(item){
                const title=cx('strong','',lootItemName(item));
                title.style.color=LOOT_TIER_COLOR[item.tier];
                body.append(title);
                const stats=Object.entries(lootItemStats(item)).filter(([,value])=>value).map(([key,value])=>`${efbStatBonus(key,value)} ${LT('stat.'+key)}`);
                if(stats.length)body.append(cx('small','m',stats.join(' · ')));
            }else body.append(cx('span','m',LT('none')));
            card.append(itemTile(item,u,slot),body);
            gearDrop(card,u,slot);equipment.append(card);
        }
        section.append(equipment);return section;
    };
    const portraitColumn=u=>{
        const column=cx('section','efb-squad-portrait');
        const frame=efbFigure(unitCls(u),'ornate',catName(u));
        frame.classList.add('efb-portrait-frame');
        if (lootOn()) gearDrop(frame,u);
        column.append(frame);
        return column;
    };
    const perksColumn=u=>{
        const column=cx('section','efb-squad-detail');
        const heading=cx('div','efb-hero-heading');
        heading.append(cx('h2','',catName(u)),cx('span','tag',`${HERO_CLASSES[unitCls(u)].name} · ${LT('level',u.perk?.level??1)}`));
        const vitals=cx('div','efb-hero-vitals');
        const health=cx('div','efb-hero-health');
        health.append(cx('small','',`${LT('stat.hp')} ${Math.ceil(u.hp)} / ${u.maxHp}`),progressBar(100*u.hp/Math.max(1,u.maxHp),u.hp/u.maxHp<.3?'#d16d58':'#a2bf85'));
        const xp=cx('div','efb-hero-xp');
        xp.append(cx('span',levelFeedback?'efb-growth-level':'',levelFeedback?tr('pv.mastery.squad',levelFeedback.old,levelFeedback.current):`XP · ${Math.floor(m.xp).toLocaleString(GAME_NUMBER_LOCALE)}`),upgradeButton(u));
        vitals.append(health,xp);
        column.append(heading,vitals,statsColumn(u));
        const cards=Object.keys(u.perk?.ranks??{}).filter(id=>perkRank(u,id)>0&&PERK_BY_ID[id]);
        const filters=cx('nav','efb-perk-filters');
        for(const kind of ['all','style','aa','perk','key']){
            const count=kind==='all'?cards.length:cards.filter(id=>PERK_BY_ID[id].kind===kind).length;
            const tab=cbtn(`${kind==='all'?efbCardLabel('all'):perkUi(kind)} · ${count}`,perkFilter===kind?'on':'',()=>{if(perkFilter!==kind)panel.querySelector('.efb-learned-perks')?.scrollTo(0,0);perkFilter=kind;});
            tab.setAttribute('aria-pressed',String(perkFilter===kind));filters.append(tab);
        }
        column.append(filters);
        const list=cx('div','list efb-learned-perks');
        for(const id of cards){
            const def=PERK_BY_ID[id],level=perkRank(u,id);
            if(perkFilter!=='all'&&def.kind!==perkFilter)continue;
            const card=cx('article','fx dk efb-ability-card efb-learned-card');
            card.tabIndex=0;card.dataset.perkId=id;card.style.setProperty('--p','4px 8px');
            const icon=perkIconElement(id,44);if(icon)card.append(icon);
            const copy=cx('div','efb-ability-info');
            const previousRank=upgradeFeedback?.unit===u&&upgradeFeedback.perk?.id===id?upgradeFeedback.perk.rank:null;
            copy.append(cx('strong','',perkText(def.name)),efbPerkDetails(def,level,false,false,previousRank));
            if(previousRank!==null)card.classList.add('efb-growth-card');
            card.append(copy);efbBindTooltip(card,()=>efbPerkTooltip(def,level,false));list.append(card);
        }
        if(!list.childElementCount)list.append(cx('p','efb-perks-empty m',tr('ui.noLearned')));
        column.append(list);
        return column;
    };

    // ── Три бафи ──
    const offerCard=(u,id,i)=>{
        const d=PERK_BY_ID[id],rank=perkRank(u,id),can=m.affordable(u);
        const c=cx('div','lvl-card kind-'+d.kind+(can?'':' locked')+(id===selectedOffer?' selected':''));c.setAttribute('data-perk',id);c.style.setProperty('--perk-kind',kindColor[d.kind]);
        const pick=cx('button','lvl-card-pick');pick.type='button';pick.disabled=!can;pick.setAttribute('aria-pressed',String(id===selectedOffer));
        const heading=cx('div','lvl-card-heading');
        const icon=perkIconElement(id,96);if(icon)heading.append(icon);
        const body=cx('div','lvl-card-body');
        const top=cx('div','lvl-card-top');top.append(cx('span','lvl-card-kind',perkUi(d.kind)),cx('span','lvl-card-tags',d.tags.map(t=>perkText(PERK_TAGS[t])).join(' · ')),cx('kbd','',String(i+1)));
        top.firstChild.style.color=kindColor[d.kind];
        const title=cx('div','lvl-card-title');
        title.append(top,cx('strong','lvl-card-name',perkText(d.name)));heading.append(title);
        const ranks=cx('div','lvl-card-ranks');
        ranks.append(efbRankPips(rank,d.max,true),cx('small','lvl-card-rank',`${perkUi('rank')} ${rank} → ${rank+1} / ${d.max}`));
        const description=efbPerkDescription(d,rank||1,rank+1);
        description.classList.add('lvl-card-desc');
        body.append(ranks,description);
        if(d.cost)body.append(cx('small','lvl-card-cost',`${perkUi('cost')}: ${perkText(d.cost)}`));
        pick.append(heading,body);
        // Клік по картці одразу бере баф — окремої кнопки «Взяти» немає.
        pick.onclick=e=>{
            e.stopPropagation();
            chooseOffer(u,id);
        };
        const ban=cbtn('✕','lvl-card-ban',()=>m.banish(u,id),!m.canBanish());ban.title=perkUi('banish');
        c.append(pick,ban);return c;
    };
    const selectOffer=(id,focus=false)=>{
        selectedOffer=id;render(true);
        if(focus)(/** @type {HTMLElement} */ (panel.querySelector('.lvl-card.selected .lvl-card-pick')))?.focus();
    };
    function chooseOffer(u,id){
        const before=growthSnapshot(u);
        const oldRank=perkRank(u,id);
        const oldSquadLevel=heroAverageLevel(scene.sim.squad);
        if(!m.choose(u,id))return;
        showGrowth(u,before,{id,rank:oldRank});
        const level=heroAverageLevel(scene.sim.squad);
        if(level>oldSquadLevel)levelFeedback={old:oldSquadLevel,current:level,until:performance.now()+feedbackMs};
        selectedOffer=null;
        render(true);
    }
    const cardsColumn=u=>{
        const col=cx('section','lvl-cards'),offer=u.perk?.offer??[];
        if(!offer.includes(selectedOffer))selectedOffer=offer[0]??null;
        const head=cx('header','lvl-cards-head');
        head.append(cx('span',m.affordable(u)?'ok':'need',m.affordable(u)?perkUi('next',u.perk?.level??1,(u.perk?.level??1)+1,m.costFor(u)):perkUi('need',m.costFor(u),Math.floor(m.xp))));
        if(levelFeedback)head.prepend(cx('span','efb-growth-level',tr('pv.mastery.squad',levelFeedback.old,levelFeedback.current)));
        if(u.perk?.free)head.append(cx('span','ok',LT('freePicks',u.perk.free)));
        const heading=cx('div','efb-level-heading');
        heading.append(silhouette(u,56,64),cx('strong','',catName(u)));
        col.append(heading,head);
        if(!offer.length)col.append(cx('p','lvl-empty',perkUi('noCards')));
        offer.forEach((id,i)=>col.append(offerCard(u,id,i)));
        const foot=cx('footer','lvl-cards-foot');
        // Реролл по центру; зліва — ліміти сейф-зони, справа — закрити.
        const reroll=cbtn('⟳ '+perkUi('reroll')+((m.bonusRerolls??0)>0?' ✦'+m.bonusRerolls:'')+' · R','fx gold hov lvl-reroll',()=>{m.reroll(u);selectedOffer=null;},!m.canReroll());
        foot.append(cx('small','m lvl-foot-info',m.safe?perkUi('safe',m.freeAnywhere?'∞':m.safeRerolls,m.freeAnywhere?'∞':m.safeBanishes):perkUi('unsafe')),reroll,cbtn('Esc · '+tr('589'),'hov lvl-foot-close',()=>{showOffer=false;}));
        col.append(foot);return col;
    };
    const statsColumn=u=>{
        const col=cx('section','lvl-stats');col.setAttribute('aria-label',LT('statsTitle'));
        const table=cx('table','efb-stat-table');
        const head=cx('thead'),titles=cx('tr');
        for(const name of ['',efbCardLabel('now'),efbCardLabel('gear'),efbCardLabel('level')])titles.append(cx('th','',name));
        if(lootOn())titles.append(cx('th','',efbCardLabel('improve')));
        head.append(titles);table.append(head);
        const body=cx('tbody'),current=effectiveStats(scene.sim.squad,u).cur;
        const keys=lootOn()?Array.from(new Set([...statPointKeys(u),'damage','range'])):['hp','attack','attackSpeed','range'];
        const items=Object.values(u.gear??{}).filter(Boolean);
        const bonuses=items.reduce((sum,item)=>{
            for(const [k,v] of Object.entries(efbGearBonuses(item)))sum[k]=(sum[k]??0)+v;
            return sum;
        },{});
        for(const k of keys){
            const row=cx('tr');const heading=cx('th','',k==='range'?tr('434'):LT('stat.'+k));heading.scope='row';
            const now=formatCurrentStat(k,current[k]);
            const previous=upgradeFeedback?.unit===u?upgradeFeedback.changes.get(k):undefined;
            const currentCell=cx('td','',now);
            if(previous!==undefined){
                currentCell.className='efb-growth-stat';
                currentCell.replaceChildren(cx('span','m',previous),' → ',cx('strong','',now));
            }
            row.append(heading,currentCell,cx('td','efb-stat-gear',efbStatBonus(k,bonuses[k])),cx('td','efb-stat-level',efbStatBonus(k,STAT_LEVEL_GROWTH[k])));
            body.append(row);
            if(!lootOn())continue;
            const purchase=cx('td','efb-stat-purchase');row.append(purchase);
            if(STAT_POINT_VALUE[k]){
                const loot=scene.sim.loot,pts=u.statPoints?.[k]??0,added=efbStatBonus(k,STAT_POINT_VALUE[k]);
                const action=cbtn(pts>=STAT_POINT_MAX?LT('statMax'):`${added} · ${statPointCost(u,k)} XP`,'efb-stat-buy',()=>{
                    const before=growthSnapshot(u);
                    if(loot.buyStat(u,k))showGrowth(u,before);
                },!m.heroes().includes(u)||!loot.canBuyStat(u,k));
                action.dataset.stat=k;action.title=`${efbCardLabel('improve')} ${heading.textContent}`;purchase.append(action);
            }
        }
        const scroll=cx('div','efb-stats-scroll');
        table.append(body);scroll.append(table);col.append(scroll);return col;
    };
    const bagPanel=()=>{
        const L=scene.sim.loot,box=cx('section','efb-shared-bag');
        box.append(cx('h3','h',`${LT('bag')} · ${L.bag.length}`));
        const grid=cx('div','efb-bag-grid');
        for(const item of L.bag)grid.append(itemTile(item));
        for(let i=L.bag.length;i<12;i++)grid.append(cx('span','slot empty','+'));
        acceptDrop(grid,()=>!!L.ownerOf(dragItem),()=>{
            const owner=L.ownerOf(dragItem);
            if(owner)L.unequip(owner,dragItem);
        });
        box.append(grid);return box;
    };
    const updateHud=()=>{
        const cap=Math.max(1,m.cap),pct=Math.min(100,m.xp/cap*100),cheapest=m.cost;
        const ready=m.xp>=cheapest&&m.eligible().length>0;
        const levelText=levelFeedback?tr('pv.mastery.squad',levelFeedback.old,levelFeedback.current):'';
        const status=levelText||(ready?'★ '+LT('xpReady'):'EXP');
        const value=`${Math.floor(m.xp)} / ${cap}`;
        if(barText.firstChild?.textContent!==status||barText.lastChild?.textContent!==value){
            const label=el('span','',status);
            if(levelText)label.className='efb-growth-level';
            barText.replaceChildren(label,el('span','',value));
        }
        fill.style.width=pct+'%';tick.style.left=Math.min(100,cheapest/cap*100)+'%';tick.title=`${cheapest} EXP`;
        hud.classList.toggle('ready',ready);
        const costs=[...new Set(m.eligible().map(u=>m.costFor(u)))].filter(c=>c!==cheapest&&c<cap).sort((a,b)=>a-b);
        const tsig=costs.join(',')+'/'+cap;if(ticks.dataset.sig!==tsig){ticks.dataset.sig=tsig;ticks.replaceChildren(...costs.map(c=>{const t=el('div');t.className='xp-tick';t.style.left=(c/cap*100)+'%';t.title=`${c} EXP`;return t;}));}
        openBtn.setAttribute('aria-expanded',String(squadOpen));
    };
    const render=(force=false)=>{
        const now=performance.now();
        if(upgradeFeedback){
            if(upgradeFeedback.until===null&&!showOffer)upgradeFeedback.until=now+feedbackMs;
            if(upgradeFeedback.until!==null&&upgradeFeedback.until<=now)upgradeFeedback=null;
        }
        if(levelFeedback?.until<=now)levelFeedback=null;
        m.refresh();updateHud();installDev();
        if (scene.sim.gameOver && squadOpen) closeSquad();
        if (m.pending && !squadOpen) {squadOpen=true;showOffer=true;selected=m.pending.unit;}
        if (!squadOpen) {
            if (panel.childElementCount) panel.replaceChildren();
            panel.style.display='none';panel.hidden=true;sig='';return;
        }
        const heroes=roster();
        if (!heroes.includes(selected)) selected=m.pending?.unit??heroes[0];
        if (!selected) return;
        if (showOffer && m.pending?.unit!==selected) showOffer=false;
        const next=JSON.stringify([scene.sim.loot?.rev,showOffer,selectedOffer,heroes.map(u=>[u.id,u.hp,u.perk?.level]),selected.id,selected.perk?.offer,Math.floor(m.xp),m.canReroll(),m.canBanish(),m.safeRerolls,m.safeBanishes,m.bonusRerolls,upgradeFeedback?.until,levelFeedback?.current]);
        if((next===sig&&!force)||(dragItem&&!force))return;
        const previous=scrollPanes.map(pane=>panel.querySelector(pane)?.scrollTop??0);
        sig=next;hideTip();stopDrag();
        panel.replaceChildren();panel.style.display='block';panel.hidden=false;panel.className='efb-squad-window';
        const screen=cx('div','scr efb-squad-surface');
        const top=cx('header','efb-squad-head');
        top.append(cx('h2','ttl',tr('470')),cbtn('Esc · '+tr('589'),'hov efb-squad-close',closeSquad));
        const columns=cx('div','efb-squad-columns');
        columns.append(portraitColumn(selected),perksColumn(selected),rosterColumn(heroes));
        screen.append(top,columns);panel.append(screen);
        scrollPanes.forEach((pane,index)=>columns.querySelector(pane)?.scrollTo(0,previous[index]));
        if(showOffer){
            const overlay=cx('div','ov efb-offer-overlay');
            overlay.append(cardsColumn(selected));panel.append(overlay);
        }
    };
    function openSquad(){
        if (scene.sim.gameOver || scene.sim.loot?.blocking || squadOpen) return;
        if (!m.pending) m.open();
        squadOpen=true;showOffer=false;selected=m.pending?.unit??roster()[0];
        if (!m.pending) {ownsPause=true;scene.scene.pause();}
        scene.input.keyboard?.resetKeys();render(true);
    }
    function closeSquad(){
        m.close();squadOpen=false;showOffer=false;selected=null;upgradeFeedback=null;hideTip();stopDrag();
        if (ownsPause) {ownsPause=false;scene.scene.resume();}
        scene.input.keyboard?.resetKeys();
    }
    const toggle=()=>{if(squadOpen){closeSquad();render(true);}else openSquad();};
    scene.events.on('efb-open-squad',openSquad);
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
        if (e.repeat && !squadOpen) return;
        if(e.code==='KeyL'||e.key==='д'||e.key==='Д'){
            if (dossierDialog || document.querySelector('#efb-pause-dialog') || devPanelState.open || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
            e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)toggle();return;
        }
        if (!squadOpen) return;
        if (!['Tab','Enter',' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) e.stopImmediatePropagation();
        if(e.repeat)return;
        if(e.key==='Escape'){
            e.preventDefault();
            if (showOffer) {showOffer=false;render(true);} else toggle();
            return;
        }
        const p=m.pending;if(!showOffer||!p?.unit)return;
        const i=Number(e.key)-1,offer=p.unit.perk?.offer??[];
        if(i>=0&&i<offer.length){e.preventDefault();selectOffer(offer[i]);}
        if(e.key==='Enter'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();chooseOffer(p.unit,selectedOffer);}
        if(e.code==='KeyR'&&m.canReroll()){e.preventDefault();m.reroll(p.unit);selectedOffer=null;render(true);}
    };
    window.addEventListener('keydown',onKey,true);
    const onUpdate=()=>render();scene.events.on('postupdate',onUpdate);
    scene.events.once('shutdown',()=>{hideTip();stopFit();scene.events.off('efb-open-squad',openSquad);scene.events.off('postupdate',onUpdate);window.removeEventListener('keydown',onKey,true);panel.remove();hud.remove();document.querySelector('#panel .perk-dev')?.remove();});
    render(true);
}
