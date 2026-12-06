// Скін інтерфейсу (рамки й плашки — пак «Even Falcons Bleed · UI», assets/ui/efb): картинки з assets/ui → CSS-змінні на :root (--ui-<ключ>: url(...)).
// Самі правила (9-slice рамки, плашки кнопок, ранги, курсор) — у ui/game.css, блок «UI skin».
var UI_SKIN = {
    frame: '__SHADOW_ASSET_ui/efb/f_panel.png__',               // рамка панелі, 9-slice 52/56/52
    plate: '__SHADOW_ASSET_ui/efb/p_btn_a.png__',               // кнопка-плашка
    'plate-on': '__SHADOW_ASSET_ui/efb/p_btn_gold.png__',       // кнопка-плашка: наведена / вибрана
    slot: '__SHADOW_ASSET_ui/efb/f_sq.png__',                 // слот (вкладка досьє)
    'slot-on': '__SHADOW_ASSET_ui/efb/f_sq.png__',
    banner: '__SHADOW_ASSET_ui/efb/p_banner.png__',             // банер з шипами (заголовок)
    plaque: '__SHADOW_ASSET_ui/efb/f_dlg.png__',             // табличка повідомлення
    bar: '__SHADOW_ASSET_ui/efb/f_bar.png__',                   // рамка смуги прогресу, 3-slice 60/30/60
    portrait: '__SHADOW_ASSET_ui/portrait-frame.webp__',   // рамка портрета в репліці
    pause: '__SHADOW_ASSET_ui/efb/p_b_pause.png__',
    cursor: '__SHADOW_ASSET_ui/cursor.png__',
    fill: '__SHADOW_ASSET_ui/efb/fill_bar.png__'             // текстура заповнення смуг (EXP)
};
// Значки рангу бойового трансу (D..SSS).
var UI_RANK_ART = {
    D: '__SHADOW_ASSET_ui/rank-D.webp__', C: '__SHADOW_ASSET_ui/efb/rank_C.png__', B: '__SHADOW_ASSET_ui/efb/rank_B.png__',
    A: '__SHADOW_ASSET_ui/efb/rank_A.png__', S: '__SHADOW_ASSET_ui/efb/rank_S.png__', SS: '__SHADOW_ASSET_ui/efb/rank_SS.png__',
    SSS: '__SHADOW_ASSET_ui/rank-SSS.webp__'
};
function applyUiSkin() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    const root = document.documentElement.style;
    for (const [key, src] of Object.entries(UI_SKIN)) root.setProperty(`--ui-${key}`, `url("${src}")`);
    document.documentElement.classList.add('ui-skin');
}
applyUiSkin();
