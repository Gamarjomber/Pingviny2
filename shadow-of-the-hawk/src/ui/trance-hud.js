function createTranceHud(scene, hud) {
    const el = document.createElement('div');
    el.id = 'trancehud';
    el.innerHTML = `<div class="efb-style-row"><div class="efb-style-values"><div class="trance-score"></div><div class="trance-mult"></div></div><div class="trance-rank"><img alt=""><span></span></div></div><div class="trance-meter" role="meter" aria-valuemin="0" aria-valuemax="100"><i class="trance-fill"></i></div>`;
    hud.append(el);

    const badge = el.querySelector('img');
    const rankText = el.querySelector('.trance-rank span');
    const score = el.querySelector('.trance-score');
    const multiplier = el.querySelector('.trance-mult');
    const meter = el.querySelector('.trance-meter');
    const fill = /** @type {HTMLElement} */ (el.querySelector('.trance-fill'));
    const meterLabels = {en:'Style meter',ja:'スタイルメーター',be:'Шкала стылю',pl:'Wskaźnik stylu',ru:'Метр стиля',uk:'Шкала стилю'};
    const nextLabels = {en:'to',ja:'次',be:'да',pl:'do',ru:'до',uk:'до'};
    meter.setAttribute('aria-label', meterLabels[GAME_LANGUAGE]);

    const trance = scene.sim.trance;
    let lastRank = '';
    let lastValue = -1;
    let lastScore = -1;
    function render() {
        const rank = trance.rank;
        // Keep the displayed gauge below the next threshold until the live rank changes.
        const value = Math.floor(trance.value);
        if (rank.name !== lastRank) {
            if(lastRank)efbFeedback(badge,1.52);
            lastRank = rank.name;
            const next = TRANCE_RANKS[TRANCE_RANKS.indexOf(rank) + 1];
            badge.src = UI_RANK_ART[rank.name];
            rankText.textContent = rank.name;
            multiplier.textContent = `×${rank.mult.toLocaleString(GAME_NUMBER_LOCALE)}${next ? ` · ${nextLabels[GAME_LANGUAGE]} ${next.name}` : ''}`;
        }
        if (trance.score !== lastScore) {
            lastScore = trance.score;
            score.textContent = lastScore.toLocaleString(GAME_NUMBER_LOCALE);
        }
        if (value !== lastValue) {
            lastValue = value;
            fill.style.width = value === 0 ? '0' : `calc((100% + 4px) * ${value / 100})`;
            meter.setAttribute('aria-valuenow', String(value));
        }
    }
    scene.events.on('postupdate', render);
    scene.events.once('shutdown', () => scene.events.off('postupdate', render));
    render();
}
