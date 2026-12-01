// Скін інтерфейсу: картинки з assets/ui → CSS-змінні на :root (--ui-<ключ>: url(...)).
// Самі правила (9-slice рамки, плашки кнопок, ранги, курсор) — у ui/game.css, блок «UI skin».
var UI_SKIN = {
    frame: '__SHADOW_ASSET_ui/frame.webp__',               // рамка панелі, 9-slice 52/56/52
    plate: '__SHADOW_ASSET_ui/plate.webp__',               // кнопка-плашка
    'plate-on': '__SHADOW_ASSET_ui/plate-on.webp__',       // кнопка-плашка: наведена / вибрана
    slot: '__SHADOW_ASSET_ui/slot.webp__',                 // слот (вкладка досьє)
    'slot-on': '__SHADOW_ASSET_ui/slot-on.webp__',
    banner: '__SHADOW_ASSET_ui/banner.webp__',             // банер з шипами (заголовок)
    plaque: '__SHADOW_ASSET_ui/plaque.webp__',             // табличка повідомлення
    bar: '__SHADOW_ASSET_ui/bar.webp__',                   // рамка смуги прогресу, 3-slice 60/30/60
    portrait: '__SHADOW_ASSET_ui/portrait-frame.webp__',   // рамка портрета в репліці
    pause: '__SHADOW_ASSET_ui/btn-pause.webp__',
    cursor: '__SHADOW_ASSET_ui/cursor.png__'
};
// Значки рангу бойового трансу (D..SSS).
var UI_RANK_ART = {
    D: '__SHADOW_ASSET_ui/rank-D.webp__', C: '__SHADOW_ASSET_ui/rank-C.webp__', B: '__SHADOW_ASSET_ui/rank-B.webp__',
    A: '__SHADOW_ASSET_ui/rank-A.webp__', S: '__SHADOW_ASSET_ui/rank-S.webp__', SS: '__SHADOW_ASSET_ui/rank-SS.webp__',
    SSS: '__SHADOW_ASSET_ui/rank-SSS.webp__'
};
function applyUiSkin() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    const root = document.documentElement.style;
    for (const [key, src] of Object.entries(UI_SKIN)) root.setProperty(`--ui-${key}`, `url("${src}")`);
    document.documentElement.classList.add('ui-skin');
}
applyUiSkin();
