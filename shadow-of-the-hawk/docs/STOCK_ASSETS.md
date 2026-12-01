# Стокові ассети (assets/stock)

Архіви в `assets/stock/` — сирці. У гру потрапляє лише те, що нижче, у вигляді готових PNG із записами в `assets/manifest.json`.

| Ассет | Файл у грі | Де використано |
|---|---|---|
| skill icons by quintino pixels, 48×48 (54 іконки) | `assets/ui/skill-icons.png` (атлас 9×6) | Іконки карток бафів у меню прокачки (48 px на картці, 20 px у «Вже є»). Номер клітинки — `PERK_ICONS` у `src/gameplay/perks-data.js`, малює `perkIconElement()` у `src/ui/mastery-panel.js`. |
| Pixel Art Animations — Slashes, Slash 3 color3 64×64 (9 кадрів) | `assets/vfx/stock_slashes/rogue_sickle.png` → `vfx/rc3757/rogue_sickle_*.png` | Серпи тіні розбійниці (картка «Двійник»): обертовий півмісяць замість процедурної дуги (`drawRoguePerks`). |
| EPIC RPG World Pack (Ancient Ruins), NPC Merchant-icons-potion 32×32 (8 кадрів) | `assets/vfx/stock_potion/rogue_vial.png` → `vfx/rc3757/rogue_vial_*.png` | Склянки розбійниці (картка «Склянка»): анімоване зілля замість прямокутників. |

VFX імпортовано через `node tools/import-vfx-pixellab.cjs rogue_sickle rogue_vial` (ключі в `CLIPS`); вони з'являються в Animation Lab разом з іншими VFX.

Крит у ближньому бою: `rollDamage` пише `LAST_DAMAGE_ROLL_CRIT`, удари АА/розмаху/самурая/розбійниці передають прапорець у `EnemySystem.hurt(..., crit)`, подія `damage` має `crit`. `combat-view` програє анімацію `crit` і малює цифру `CRIT_DAMAGE_TEXT_COLOR` (червоний). Тест: `tests/rc3782_crit_assets.cjs`.

Не використано (поки): тайлсети, дерева, трава, стіни, пропси й портал (Forgotten Memories, Resurrected RPG, Ancient Ruins Tilesets/Props) — терейн, чекає рішення власника; сундуки 19.07c; торговець і «luck creature»; інші кольори й форми слешів; зілля/меч/лук торговця, крім зілля.
