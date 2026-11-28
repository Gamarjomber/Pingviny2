// Вікно рівня: обрати кота, якому дістається рівень, і 1 картку з його видачі.
// DOM, щоб текст читався незалежно від зуму світу. Симуляція на паузі, поки вікно відкрите.
var PERK_UI = Object.freeze({
    title:{en:'Level up',uk:'Новий рівень',ru:'Новый уровень'},
    hint:{en:'Combat is paused. Pick the cat that gets the level, then one card.',uk:'Бій на паузі. Оберіть кота, якому дістанеться рівень, і одну картку.',ru:'Бой на паузе. Выберите кота, которому достанется уровень, и одну карту.'},
    pickCat:{en:'Choose a cat',uk:'Оберіть кота',ru:'Выберите кота'},
    leader:{en:'Leader',uk:'Лідер',ru:'Лидер'},
    style:{en:'AA style',uk:'Стиль АА',ru:'Стиль АА'}, aa:{en:'AA upgrade',uk:'Посилення АА',ru:'Усиление АА'},
    perk:{en:'Buff',uk:'Баф',ru:'Бафф'}, key:{en:'KEY',uk:'КЛЮЧОВИЙ',ru:'КЛЮЧЕВОЙ'},
    rank:{en:'Rank',uk:'Ранг',ru:'Ранг'}, cost:{en:'Price',uk:'Ціна',ru:'Цена'},
    banish:{en:'Banish',uk:'Вигнати',ru:'Изгнать'}, reroll:{en:'Reroll',uk:'Перекинути',ru:'Перебросить'}, later:{en:'Later',uk:'Пізніше',ru:'Позже'},
    safe:{en:'Safe zone: rerolls {0}, banishes {1}',uk:'Сейф-зона: перекидань {0}, вигнань {1}',ru:'Сейф-зона: перебросов {0}, изгнаний {1}'},
    unsafe:{en:'Reroll and banish are free in safe zones. “Later” keeps the level until then.',uk:'Перекинути й вигнати можна безкоштовно в сейф-зонах. «Пізніше» зберігає рівень до неї.',ru:'Перебросить и изгнать можно бесплатно в сейф-зонах. «Позже» сохраняет уровень.'},
    anywhere:{en:'Debug: reroll/banish anywhere',uk:'Відлагодження: reroll/banish будь-де',ru:'Отладка: reroll/banish везде'},
    xp:{en:'XP',uk:'Досвід',ru:'Опыт'}, banked:{en:'Saved levels',uk:'Відкладені рівні',ru:'Отложенные уровни'},
    giveLevel:{en:'+1 level (debug)',uk:'+1 рівень (відлагодження)',ru:'+1 уровень (отладка)'},
    current:{en:'Standard',uk:'Стандарт',ru:'Стандарт'}, noCards:{en:'No cards left for this cat.',uk:'Для цього кота карток більше немає.',ru:'Для этого кота карт больше нет.'}
});
function perkUi(key,...args){return formatLocalizedText(perkText(PERK_UI[key]),args);}
function perkStyleName(u){const id=Object.keys(u.perk?.ranks??{}).find(id=>PERK_BY_ID[id]?.kind==='style');return id?perkText(PERK_BY_ID[id].name):perkUi('current');}
function installMasteryPanel(scene){
    const m=scene.sim.mastery;m.enabled=true;
    const panel=document.createElement('div');panel.id='mastery-panel';panel.style.cssText='position:fixed;inset:0;z-index:150;background:#0b0810e8;display:none;align-items:center;justify-content:center;padding:18px;color:#efdfc7;font:15px/1.4 ui-monospace,monospace;box-sizing:border-box;';
    const badge=document.createElement('div');badge.id='mastery-xp';badge.style.cssText='position:fixed;left:18px;bottom:18px;z-index:52;background:#211827dd;color:#efdfc7;border:1px solid #64516d;padding:6px 10px;font:13px monospace;pointer-events:none;';
    document.body.append(panel,badge);
    let sig='';
    const el=(tag,css='',text='')=>{const e=document.createElement(tag);if(css)e.style.cssText=css;if(text)e.textContent=text;return e;};
    const button=(text,css,onClick,disabled=false)=>{const b=el('button','font:inherit;cursor:pointer;color:#f4e9d7;border:1px solid #a58a66;'+css,text);b.type='button';b.disabled=disabled;if(disabled)b.style.opacity='.45';b.onclick=e=>{e.stopPropagation();onClick();b.blur();render(true);};return b;};
    const catLabel=u=>`${HERO_CLASSES[u.classId].name} · ${u===scene.sim.squad.leader?perkUi('leader'):'#'+u.id} · Lv ${u.perk?.level??1}`;
    const kindColor={style:'#c58cff',aa:'#7fb8e8',perk:'#a9c98c',key:'#ffb04a'};
    const card=(u,id)=>{
        const d=PERK_BY_ID[id],rank=perkRank(u,id),c=el('div','background:#2d2135;border:1px solid '+(d.kind==='key'?'#ffb04a':'#6a556e')+';padding:12px;display:flex;flex-direction:column;gap:6px;');
        const head=el('div','display:flex;justify-content:space-between;gap:8px;font-size:12px;');
        head.append(el('span','color:'+kindColor[d.kind],perkUi(d.kind)),el('span','color:#d0c5b4',d.tags.map(t=>PERK_TAGS[t].icon).join(' ')));
        const name=el('strong','font-size:16px;color:#f4e9d7',perkText(d.name));
        const rk=el('div','font-size:12px;color:#d0c5b4',d.max>1?`${perkUi('rank')} ${rank} → ${rank+1} / ${d.max}`:'');
        const desc=el('div','font-size:13px;color:#e6dccb',perkDescribe(d,rank+1));
        c.append(head,name,rk,desc);
        if(d.cost)c.append(el('div','font-size:12px;color:#ff8f7a',`${perkUi('cost')}: ${perkText(d.cost)}`));
        const row=el('div','display:flex;gap:8px;margin-top:auto;padding-top:6px;');
        const pick=button(perkText(d.name),'flex:1;background:#413047;padding:9px;',()=>m.choose(u,id));pick.setAttribute('data-perk',id);
        row.append(pick,button(perkUi('banish'),'background:#3a2328;padding:9px 10px;font-size:12px;',()=>m.banish(u,id),!m.canBanish()));
        c.append(row);return c;
    };
    const render=(force=false)=>{
        m.refresh();
        const p=scene.sim.gameOver?null:m.pending;
        badge.textContent=`${perkUi('xp')} ${Math.min(m.xp,m.cost)}/${m.cost}`+(m.banked?` · ${perkUi('banked')}: ${m.banked} (L)`:'');
        badge.style.pointerEvents=m.banked&&!p?'auto':'none';badge.style.cursor=m.banked&&!p?'pointer':'default';
        installDev();
        const next=p?JSON.stringify([p.units.map(u=>u.id),p.unit?.id,p.unit?.perk?.offer,m.canReroll(),m.canBanish(),m.safeRerolls,m.safeBanishes]):'';
        if(next===sig&&!force)return;sig=next;
        panel.replaceChildren();panel.style.display=p?'flex':'none';if(!p)return;
        const box=el('div','max-width:1100px;width:100%;max-height:92vh;overflow:auto;background:#201828;border:2px solid #9d815a;padding:22px;box-shadow:0 8px 32px #0009;');
        box.append(el('h2','margin:0 0 6px',perkUi('title')),el('p','margin:0 0 12px;color:#d0c5b4',perkUi('hint')));
        const cats=el('div','display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;');
        for(const u of p.units){
            const color='#'+HERO_CLASSES[u.classId].color.toString(16).padStart(6,'0'),on=p.unit===u;
            const b=button(catLabel(u),`background:${on?'#31523e':'#2d2135'};border-color:${on?'#a9c98c':color};padding:8px 10px;font-size:13px;`,()=>m.select(u));
            b.title=`${perkUi('style')}: ${perkStyleName(u)}`;b.setAttribute('data-unit',String(u.id));cats.append(b);
        }
        box.append(cats);
        if(!p.unit)box.append(el('p','color:#d0c5b4',perkUi('pickCat')));
        else{
            const offer=p.unit.perk?.offer??[];
            const grid=el('div','display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;');
            for(const id of offer)grid.append(card(p.unit,id));
            box.append(offer.length?grid:el('p','',perkUi('noCards')));
        }
        const footer=el('div','position:sticky;bottom:0;background:#201828;padding:14px 0 2px;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;');
        footer.append(el('span','font-size:12px;color:#d0c5b4',m.safe?perkUi('safe',m.freeAnywhere?'∞':m.safeRerolls,m.freeAnywhere?'∞':m.safeBanishes):perkUi('unsafe')));
        const actions=el('div','display:flex;gap:10px;');
        actions.append(button(perkUi('reroll'),'background:#39343e;padding:10px 16px;',()=>m.reroll(p.unit),!p.unit||!m.canReroll()));
        actions.append(button(perkUi('later'),'background:#39343e;padding:10px 16px;',()=>m.defer()));
        footer.append(actions);box.append(footer);panel.append(box);
    };
    // Кнопки відлагодження в дев-панелі справа (Tab).
    function installDev(){
        const root=document.getElementById('panel');if(!root||root.querySelector('.perk-dev'))return;
        const box=el('div','margin:6px 0;padding:6px;border:1px solid #3a2f4a;display:flex;flex-direction:column;gap:6px;');box.className='perk-dev';
        const give=el('button','',perkUi('giveLevel'));give.type='button';give.onclick=e=>{e.stopPropagation();m.xp+=m.cost;m.offer();give.blur();render(true);};
        const label=el('label','font-size:12px;display:flex;gap:6px;align-items:center;');const cb=el('input');cb.type='checkbox';cb.checked=m.freeAnywhere;cb.onchange=()=>{m.freeAnywhere=cb.checked;cb.blur();render(true);};
        label.append(cb,document.createTextNode(perkUi('anywhere')));box.append(give,label);
        (root.querySelector('.btns')??root.lastChild)?.after(box);
    }
    badge.onclick=()=>{if(m.openBanked())render(true);};
    const onKey=e=>{
        if(e.repeat)return;
        if((e.key==='l'||e.key==='L'||e.key==='д'||e.key==='Д')&&!m.pending){if(m.openBanked())render(true);return;}
        const p=m.pending;if(!p?.unit)return;const i=Number(e.key)-1,offer=p.unit.perk?.offer??[];
        if(i>=0&&i<offer.length){m.choose(p.unit,offer[i]);render(true);}
    };
    window.addEventListener('keydown',onKey);
    const onUpdate=()=>render();scene.events.on('postupdate',onUpdate);
    scene.events.once('shutdown',()=>{scene.events.off('postupdate',onUpdate);window.removeEventListener('keydown',onKey);panel.remove();badge.remove();document.querySelector('#panel .perk-dev')?.remove();});
    render(true);
}
