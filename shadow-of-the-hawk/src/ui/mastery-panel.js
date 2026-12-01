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
function perkUi(key,...args){return formatLocalizedText(perkText(PERK_UI[key]),args);}
function perkStyleName(u){const id=Object.keys(u.perk?.ranks??{}).find(id=>PERK_BY_ID[id]?.kind==='style');return id?perkText(PERK_BY_ID[id].name):perkUi('current');}
function installMasteryPanel(scene){
    const m=scene.sim.mastery;m.enabled=true;
    const el=(tag,css='',text='')=>{const e=document.createElement(tag);if(css)e.style.cssText=css;if(text)e.textContent=text;return e;};
    const panel=el('div','position:fixed;inset:0;z-index:150;background:#0b0810e8;display:none;align-items:center;justify-content:center;padding:18px;color:#efdfc7;font:15px/1.4 ui-monospace,monospace;box-sizing:border-box;');panel.id='mastery-panel';
    // Шкала EXP і кнопка меню (внизу зліва).
    const hud=el('div','position:fixed;left:18px;bottom:18px;z-index:52;display:flex;gap:8px;align-items:stretch;font:12px ui-monospace,monospace;color:#efdfc7;');hud.id='mastery-xp';
    const barBox=el('div','width:260px;background:#211827e6;border:1px solid #64516d;padding:5px 8px;display:flex;flex-direction:column;gap:4px;');
    const barText=el('div','display:flex;justify-content:space-between;');const track=el('div','position:relative;height:9px;background:#2b1d33;border:1px solid #000;');
    const fill=el('div','position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,#3fb3d8,#7fe0ff);transition:width .15s linear;');
    const tick=el('div','position:absolute;top:-2px;bottom:-2px;width:2px;background:#ffd27a;');tick.title='';
    track.append(fill,tick);barBox.append(barText,track);
    const openBtn=el('button','font:inherit;cursor:pointer;color:#f4e9d7;background:#413047;border:1px solid #a58a66;padding:0 12px;',perkUi('open'));openBtn.type='button';
    openBtn.onclick=e=>{e.stopPropagation();openBtn.blur();toggle();};
    hud.append(barBox,openBtn);document.body.append(panel,hud);
    let sig='',lastScroll=0;
    const button=(text,css,onClick,disabled=false)=>{const b=el('button','font:inherit;cursor:pointer;color:#f4e9d7;border:1px solid #a58a66;'+css,text);b.type='button';b.disabled=disabled;if(disabled){b.style.opacity='.45';b.style.cursor='default';}b.onclick=e=>{e.stopPropagation();onClick();b.blur();render(true);};return b;};
    const kindColor={style:'#c58cff',aa:'#7fb8e8',perk:'#a9c98c',key:'#ffb04a'};
    const catName=u=>u.name?displayReactionName(u):HERO_CLASSES[u.classId].name;
    // Картка кота: сплеш-арт, ім'я, рівень, ціна наступного рівня.
    const catCard=(u,selected)=>{
        const color='#'+HERO_CLASSES[u.classId].color.toString(16).padStart(6,'0'),can=m.affordable(u);
        const c=el('button',`flex:0 0 132px;display:flex;flex-direction:column;align-items:stretch;gap:3px;padding:6px;cursor:pointer;font:inherit;color:#f4e9d7;background:${selected?'#31523e':'#2d2135'};border:2px solid ${selected?'#a9c98c':color};`);c.type='button';
        const img=el('img','width:100%;height:118px;object-fit:cover;object-position:top;background:#140f19;');img.src=HERO_DOSSIERS[u.classId]?.portrait??'';img.alt='';img.draggable=false;
        c.append(img,el('strong','font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;',catName(u)),
            el('span','font-size:11px;color:#d0c5b4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;',`${HERO_CLASSES[u.classId].name}${u===scene.sim.squad.leader?' · '+perkUi('leader'):''}`),
            el('span','font-size:12px;color:'+(can?'#9fe39a':'#9a8fa3'),`Lv ${u.perk?.level??1} · ${u.perk?.free?`free ×${u.perk.free}`:`${m.costFor(u)} EXP`}`));
        c.setAttribute('data-unit',String(u.id));c.onclick=e=>{e.stopPropagation();c.blur();m.select(u);render(true);};
        return c;
    };
    const offerCard=(u,id)=>{
        const d=PERK_BY_ID[id],rank=perkRank(u,id),can=m.affordable(u),c=el('div','background:#2d2135;border:1px solid '+(d.kind==='key'?'#ffb04a':'#6a556e')+';padding:12px;display:flex;flex-direction:column;gap:6px;');
        const head=el('div','display:flex;justify-content:space-between;gap:8px;font-size:12px;');
        head.append(el('span','color:'+kindColor[d.kind],perkUi(d.kind)),el('span','color:#d0c5b4',d.tags.map(t=>PERK_TAGS[t].icon).join(' ')));
        const title=el('div','display:flex;align-items:center;gap:10px;'),icon=perkIconElement(id,48);if(icon)title.append(icon);title.append(el('strong','font-size:16px;color:#f4e9d7',perkText(d.name)));
        c.append(head,title,el('div','font-size:12px;color:#d0c5b4',d.max>1?`${perkUi('rank')} ${rank} → ${rank+1} / ${d.max}`:''),el('div','font-size:13px;color:#e6dccb',perkDescribe(d,rank+1)));
        if(d.cost)c.append(el('div','font-size:12px;color:#ff8f7a',`${perkUi('cost')}: ${perkText(d.cost)}`));
        const row=el('div','display:flex;gap:8px;margin-top:auto;padding-top:6px;');
        const pick=button(perkText(d.name),'flex:1;background:'+(can?'#413047':'#2a2430')+';padding:9px;',()=>m.choose(u,id),!can);pick.setAttribute('data-perk',id);
        row.append(pick,button(perkUi('banish'),'background:#3a2328;padding:9px 10px;font-size:12px;',()=>m.banish(u,id),!m.canBanish()));
        c.append(row);return c;
    };
    const ownedList=u=>{
        const box=el('div','display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0 12px;');
        box.append(el('span','color:#d0c5b4;font-size:13px;',`${perkUi('owned')}:`));
        box.append(el('span','font-size:12px;padding:3px 7px;border:1px solid #c58cff;color:#e7d3ff;',`${perkUi('style')}: ${perkStyleName(u)}`));
        const ids=Object.keys(u.perk?.ranks??{}).filter(id=>PERK_BY_ID[id]&&PERK_BY_ID[id].kind!=='style');
        if(!ids.length)box.append(el('span','font-size:12px;color:#9a8fa3',perkUi('none')));
        for(const id of ids){const d=PERK_BY_ID[id],chip=el('span',`font-size:12px;padding:3px 7px;border:1px solid ${kindColor[d.kind]};display:inline-flex;align-items:center;gap:5px;`),icon=perkIconElement(id,20);if(icon)chip.append(icon);chip.append(`${perkText(d.name)}${d.max>1?` ${u.perk.ranks[id]}/${d.max}`:''}`);box.append(chip);}
        return box;
    };
    const updateHud=()=>{
        const cap=Math.max(1,m.cap),pct=Math.min(100,m.xp/cap*100),cheapest=m.cost;
        barText.replaceChildren(el('span','','EXP'),el('span','',`${Math.floor(m.xp)} / ${cap}`));
        fill.style.width=pct+'%';tick.style.left=Math.min(100,cheapest/cap*100)+'%';tick.title=`${cheapest} EXP`;
        fill.style.background=m.xp>=cheapest?'linear-gradient(90deg,#d8a33f,#ffe07f)':'linear-gradient(90deg,#3fb3d8,#7fe0ff)';
        openBtn.textContent=m.pending?perkUi('close'):perkUi('open');
    };
    const render=(force=false)=>{
        m.refresh();updateHud();installDev();
        const p=scene.sim.gameOver?null:m.pending;
        const next=p?JSON.stringify([p.units.map(u=>[u.id,u.perk?.level]),p.unit?.id,p.unit?.perk?.offer,Math.floor(m.xp),m.canReroll(),m.canBanish(),m.safeRerolls,m.safeBanishes]):'';
        if(next===sig&&!force)return;sig=next;
        const strip0=panel.querySelector('.perk-strip');if(strip0)lastScroll=strip0.scrollLeft;
        panel.replaceChildren();panel.style.display=p?'flex':'none';if(!p)return;
        const box=el('div','max-width:1100px;width:100%;max-height:94vh;overflow:auto;background:#201828;border:2px solid #9d815a;padding:20px;box-shadow:0 8px 32px #0009;box-sizing:border-box;');box.className='ui-panel';
        const top=el('div','display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;');
        top.append(el('h2','margin:0',perkUi('title')),el('span','color:#7fe0ff',`EXP ${Math.floor(m.xp)} / ${m.cap}`));
        box.append(top,el('p','margin:4px 0 10px;color:#d0c5b4;font-size:13px;',perkUi('hint')));
        // Стрічка котів зі сплеш-артами: прокрутка вліво-вправо (колесо, стрілки, перетягування смуги).
        const stripRow=el('div','display:flex;align-items:center;gap:6px;');
        const strip=el('div','display:flex;gap:10px;overflow-x:auto;padding:4px 2px 10px;scroll-behavior:smooth;flex:1;');strip.className='perk-strip';
        for(const u of p.units)strip.append(catCard(u,p.unit===u));
        strip.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){strip.scrollLeft+=e.deltaY;e.preventDefault();}},{passive:false});
        const arrow=(t,dx)=>{const b=el('button','font:inherit;cursor:pointer;color:#f4e9d7;background:#2d2135;border:1px solid #6a556e;padding:30px 6px;',t);b.type='button';b.onclick=e=>{e.stopPropagation();strip.scrollLeft+=dx;b.blur();};return b;};
        stripRow.append(arrow('◀',-284),strip,arrow('▶',284));box.append(stripRow);
        requestAnimationFrame(()=>{strip.style.scrollBehavior='auto';strip.scrollLeft=lastScroll;strip.style.scrollBehavior='smooth';});
        const u=p.unit;
        if(u){
            box.append(el('div','font-size:14px;margin-top:4px;color:'+(m.affordable(u)?'#9fe39a':'#d0c5b4'),`${catName(u)} — ${perkUi('next',u.perk?.level??1,(u.perk?.level??1)+1,m.costFor(u))}${u.perk?.free?` · free ×${u.perk.free}`:''}`),ownedList(u));
            const offer=u.perk?.offer??[];
            if(!m.affordable(u))box.append(el('p','margin:0 0 8px;color:#ff8f7a;font-size:13px;',perkUi('need',m.costFor(u),Math.floor(m.xp))));
            const grid=el('div','display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;');
            for(const id of offer)grid.append(offerCard(u,id));
            box.append(offer.length?grid:el('p','',perkUi('noCards')));
        }
        const footer=el('div','position:sticky;bottom:-20px;background:#201828;padding:14px 0 4px;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;');
        footer.append(el('span','font-size:12px;color:#d0c5b4',m.safe?perkUi('safe',m.freeAnywhere?'∞':m.safeRerolls,m.freeAnywhere?'∞':m.safeBanishes):perkUi('unsafe')));
        const actions=el('div','display:flex;gap:10px;');
        actions.append(button(perkUi('reroll'),'background:#39343e;padding:10px 16px;',()=>m.reroll(p.unit),!p.unit||!m.canReroll()));
        actions.append(button(perkUi('close'),'background:#526e3b;padding:10px 16px;',()=>m.close()));
        footer.append(actions);box.append(footer);panel.append(box);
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
        (root.querySelector('.btns')??root.lastChild)?.after(box);
    }
    const onKey=e=>{
        if(e.repeat)return;
        if(e.key==='l'||e.key==='L'||e.key==='д'||e.key==='Д'){toggle();return;}
        const p=m.pending;if(!p?.unit)return;const i=Number(e.key)-1,offer=p.unit.perk?.offer??[];
        if(i>=0&&i<offer.length){m.choose(p.unit,offer[i]);render(true);}
    };
    window.addEventListener('keydown',onKey);
    const onUpdate=()=>render();scene.events.on('postupdate',onUpdate);
    scene.events.once('shutdown',()=>{scene.events.off('postupdate',onUpdate);window.removeEventListener('keydown',onKey);panel.remove();hud.remove();document.querySelector('#panel .perk-dev')?.remove();});
    render(true);
}
