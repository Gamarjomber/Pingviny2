// Modal uses DOM so it stays readable independently of world zoom. Fixed simulation pauses, not wall time.
function installMasteryPanel(scene){
    const m=scene.sim.mastery;m.enabled=true;
    const panel=document.createElement('div');panel.id='mastery-panel';panel.style.cssText='position:fixed;inset:0;z-index:150;background:#0b0810e8;display:none;align-items:center;justify-content:center;padding:18px;color:#efdfc7;font:16px/1.4 monospace;box-sizing:border-box;';
    const badge=document.createElement('div');badge.id='mastery-xp';badge.style.cssText='position:fixed;left:18px;bottom:18px;z-index:52;background:#211827dd;color:#efdfc7;border:1px solid #64516d;padding:6px 10px;font:13px monospace;pointer-events:none;';
    document.body.append(panel,badge);let last=null;
    const text=(en,ru)=>GAME_LANGUAGE==='ru'?ru:en;
    const labels={damage:['Damage','Урон'],rate:['Attack rate','Темп атаки'],range:['Range','Дальность'],healing:['Healing','Лечение'],skillCd:['Skill cooldown −','КД авто −'],leaderCd:['F cooldown −','КД F −'],ward:['Shield','Щит'],guardArc:['Block angle','Угол блока'],fieldRadius:['Field radius','Радиус поля'],fieldLife:['Field duration','Жизнь поля'],cc:['CC duration','Длительность CC'],pathTime:['Path duration','Время маршрута'],pathRadius:['Path radius','Ширина следа'],targets:['Extra targets','Доп. цели'],decoys:['Extra distracted enemies','Доп. отвлечённых'],commandTime:['F duration','Время F'],markTime:['Mark duration','Время метки'],traps:['Extra traps','Доп. ловушки'],rescueHeal:['Rescue healing','Лечение при сборе'],song:['Song power','Сила гимна']};
    const additive=new Set(['fieldLife','pathTime','commandTime','markTime','targets','decoys','traps']);
    const count=new Set(['targets','decoys','traps']);
    const describe=(def,rank)=>Object.entries(def[2]).map(([key,value])=>{const n=value*rank;return `${text(...labels[key])} ${count.has(key)?'+'+Math.floor(n+1e-7):additive.has(key)?'+'+n.toFixed(1)+'s':(key.endsWith('Cd')?'':' +')+Math.round(n*100)+'%'}`;}).join(' · ');
    const render=(force=false)=>{
        m.refresh();
        badge.textContent=`${text('Squad level','Уровень отряда')} ${m.level} · ${m.eligible().length?`${text('XP','Опыт')} ${Math.min(m.xp,m.cost)}/${m.cost}`:text('All living heroes at max','Все живые герои на максимуме')}`;
        const p=scene.sim.gameOver?null:m.pending;if(p===last&&!force)return;last=p;panel.replaceChildren();panel.style.display=p?'flex':'none';if(!p)return;
        const box=document.createElement('div');box.style.cssText='max-width:1100px;width:100%;max-height:90vh;overflow:auto;background:#201828;border:2px solid #9d815a;padding:24px;box-shadow:0 8px 32px #0009;';
        const title=document.createElement('h2');title.textContent=`${text('Squad level','Уровень отряда')} ${m.level} → ${m.level+1}`;title.style.margin='0 0 8px';box.append(title);
        const hint=document.createElement('p');hint.textContent=text('Combat is paused. Upgrade every eligible hero in one squad level-up. Existing specializations are preselected.','Бой на паузе. Прокачай всех доступных героев за один уровень отряда. Выбранные ранее специализации отмечены автоматически.');box.append(hint);
        const cards=document.createElement('div');cards.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(205px,1fr));gap:12px;';
        for(const u of p.units.filter(u=>m.heroes().includes(u))){const card=document.createElement('div');card.style.cssText='background:#2d2135;border:1px solid #6a556e;padding:12px;';
            const name=document.createElement('h3');name.style.color='#'+HERO_CLASSES[u.classId].color.toString(16).padStart(6,'0');name.textContent=`${HERO_CLASSES[u.classId].name} · ${u===scene.sim.squad.leader?text('Leader','Лидер'):'#'+u.id} · Lv ${u.mastery?.level??1} → ${(u.mastery?.level??1)+1}`;card.append(name);
            for(const b of u.mastery?.branch?[u.mastery.branch]:['a','b']){const def=MASTERY_DEFS[u.classId][b],button=document.createElement('button');button.type='button';button.setAttribute('data-unit',String(u.id));button.setAttribute('data-branch',b);button.setAttribute('aria-pressed',String(p.choices.get(u)===b));button.style.cssText='display:block;width:100%;text-align:left;margin-top:10px;background:#413047;border:1px solid #a58a66;color:#f4e9d7;padding:10px;cursor:pointer;font:inherit;';const strong=document.createElement('strong');strong.textContent=text(def[0],def[1]);const desc=document.createElement('div');desc.style.cssText='font-size:12px;margin-top:6px;color:#d0c5b4;';desc.textContent=describe(def,masteryRank(u)+1);const next=masteryRank(u)+2;
            if(next===4)desc.textContent+=' · '+text('Catalyst splash +10% radius, +1 target','Катализатор: +10% радиус, +1 цель');
            if(next===5)desc.textContent+=' · '+text(...MASTERY_CAPSTONES[u.classId]);button.append(strong,desc);if(p.choices.get(u)===b){button.style.background='#31523e';button.style.borderColor='#a9c98c';strong.textContent='✓ '+strong.textContent;}button.onclick=()=>{if(m.choose(u,b)){button.blur();render(true);}};card.append(button);}
            cards.append(card);}
        box.append(cards);
        const footer=document.createElement('div');footer.style.cssText='position:sticky;bottom:0;background:#201828;padding:12px 0 2px;display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;';
        const progress=document.createElement('span');progress.textContent=`${text('Heroes ready','Герои готовы')}: ${p.units.filter(u=>p.choices.has(u)).length}/${p.units.length}`;
        const confirm=document.createElement('button');confirm.id='mastery-confirm';confirm.type='button';confirm.textContent=text('Upgrade squad','Прокачать отряд');confirm.disabled=!m.ready;confirm.style.cssText=`background:${m.ready?'#526e3b':'#39343e'};color:#f4e9d7;border:1px solid #a58a66;padding:12px 20px;font:inherit;cursor:${m.ready?'pointer':'default'};`;confirm.onclick=()=>{if(m.commit())render(true);};footer.append(progress,confirm);box.append(footer);panel.append(box);
    };
    const onUpdate=()=>render();scene.events.on('postupdate',onUpdate);scene.events.once('shutdown',()=>{scene.events.off('postupdate',onUpdate);panel.remove();badge.remove();});render();
}
