function createTranceHud(scene) {
    const old = document.getElementById(`trancehud`);
    if (old)
        old.remove();
    const el = document.createElement(`div`);
    el.id = `trancehud`;
    el.innerHTML = tr("327");
    const tempoLine=document.createElement('div');
    tempoLine.className='trance-tempo';tempoLine.hidden=true;
    el.appendChild(tempoLine);
    const tempoLabels=({en:['ATK','Skill'],ja:['攻撃','技'],be:['АТК','Навык'],pl:['ATK','Um.'],ru:['АТК','Навык'],uk:['АТК','Навичка']})[GAME_LANGUAGE]??['ATK','Skill'];
    document.body.appendChild(el);
    const labels = { focus: tr("rc3740.focus"), evacuate: tr("rc3740.evacuate"), collision: tr("rc3740.collision"), combo: tr("rc36.combo"), ranged: tr("328"), melee: tr("329"), sweep: tr("330"), multi: tr("331"), kill: tr("332"), heal: tr("333"), block: tr("334"), split: tr("335"), collect: tr("336"), dash: tr("337"), crossfire: tr("rc30.crossfire"), ability: tr("338"), revive: tr("339") };
    let last = -1000, sig = ``;
    const render = () => {
        if (scene.time.now - last < 100)
            return;
        last = scene.time.now;
        const t = scene.sim.trance, rank = t.rank, value = Math.round(t.value), next = `${rank.name}|${value}|${t.score}|${t.lastAction}`;
        if (next === sig)
            return;
        sig = next;
        el.style.setProperty(`--rank`, rank.color);
        el.querySelector(`.trance-rank`).textContent = rank.name;
        // Скін: значок рангу картинкою (текст лишається для тестів і читачів екрана).
        const rankArt = typeof UI_RANK_ART !== `undefined` ? UI_RANK_ART[rank.name] : undefined;
        /** @type {HTMLElement} */ (el.querySelector(`.trance-rank`)).style.backgroundImage = rankArt ? `url("${rankArt}")` : ``;
        el.querySelector(`.trance-mult`).textContent = `×${rank.mult}`;
        el.querySelector(`.trance-score`).textContent = t.score.toLocaleString(GAME_NUMBER_LOCALE) + tr("341");
        // Зі скіном смуга заходить під кінці рамки (по 17 px з кожного боку).
        el.querySelector(`.trance-fill`).setAttribute(`style`, document.documentElement.classList.contains(`ui-skin`) ? `width:calc((100% + 34px) * ${value / 100})` : `width:${value}%`);
        el.querySelector(`.trance-action`).textContent = labels[t.lastAction] ?? tr("342");
        const tempo=t.tempo, pct=n=>Math.round((n-1)*100);
        tempoLine.hidden=tempo.skill===1;
        tempoLine.textContent=`${tempoLabels[0]} +${pct(tempo.basic)}%  ·  ${tempoLabels[1]} +${pct(tempo.skill)}%`+(tempo.leader>1?`\nF +${pct(tempo.leader)}%`:'');
    };
    scene.events.on(`postupdate`, render);
    scene.events.once(`shutdown`, () => { scene.events.off(`postupdate`, render); el.remove(); });
}
