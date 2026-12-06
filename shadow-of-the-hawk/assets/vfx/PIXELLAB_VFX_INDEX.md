# Нові VFX з PixelLab (2026-11-29)

**Підключено в гру (RC37.72, з дозволу власника).** Імпорт: `node tools/import-vfx-pixellab.cjs` нарізає атласи в `vfx/rc3757/<ключ>_N.png` і записує `manifest.json`, `VFX_CLIPS`, `VFX_LAYOUT`. Кожна папка має свій README з розміром кадру, fps і точкою прив'язки.

## Де використано

| Ключ у грі | Папка | Здібність | Код |
| --- | --- | --- | --- |
| `hammer_spin` | paladin_hammer_spin | Паладин: стиль АА «Потужний кидок», молот у польоті | perk-effects.js, drawKnightPerks |
| `plasma_barrier` | plasma_barrier_arc | Паладин (knight): здібність лідера F, дуга-бар'єр перед собою | leader-arts-view.js, drawPaladinWall |
| `paladin_barrier` | paladin_light_barrier | Паладин: «Аура захисту» на весь радіус (83), непрозорість 60%; також «Я захищу!» (бульбашка до заблокованого удару) | perk-effects.js, drawKnightPerks |
| `flame_pillar` | flame_pillar_burst | Маг: стиль АА «Стовп вогню», вибух після телеграфу | perk-effects.js, drawMagePerks |
| `meteor_strike` | meteor_strike_camera | Маг: автокаст «Метеор», падіння й вибух | perk-effects.js, drawMagePerks |
| `wax_pentagram` | wax_pentagram | Маг: «Вогняний ритуал» (1.5 с = кліп) | perk-effects.js, drawMagePerks |
| `fire_shield` | fire_absorb_shield | Маг: «Щит саламандри» і щит «Дару фенікса» | perk-effects.js, drawMagePerks |
| `signal_flare` | signal_flare_arrow | Лучник: F, сигнальна стріла злітає з точки запуску | leader-arts-view.js |
| `light_dome` | light_dome_pop | Жрець: F, купол-зона, лопається разом зі сплеском | leader-arts-view.js |
| `priest_barrier` | priest_light_barrier | Жрець: щити, які дає жрець (ward), серп перед котом | squad-view.js, stampPriestWard |
| `mage_breath` | rc3757 | Маг: стиль АА «Вогнемет», струмінь на всю дальність (петля) | perk-effects.js, drawMagePerks |
| `orb` | rc3757 | Маг: стиль АА «Вогняні сфери», сфери навколо мага й у польоті | perk-effects.js, drawMagePerks |
| `fire_bullet` | rc3757 | Мушкетерка: куля АА (і постріл F) | combat-view.js, малювання снарядів |
| `bomb_black` / `bomb_red` / `bomb_green` / `bomb_blue` | bomb_fuse | Розбійниця: бомби («Бомба», «Сюрприз»); колір за арсеналом: без арсеналу — чорна, напалм — червона, отрута — зелена із зіркою, фугас — синя | perk-effects.js, drawRoguePerks |
| `bomb_blast` | bomb_explosion | Розбійниця: вибух бомби (усі типи; отрута додає зелений дим) | rogue-perks.js explode → drawRoguePerks |
| `holy_impact` | rc3757 | Жриця: пасивка, промінь з неба (1.2 с на екрані) | class-passives-view.js, drawClassPassives |

Процедурна графіка лишається запасним варіантом, якщо текстура не завантажилась. Усі ключі є в Animation Lab (галерея VFX і списки класів).

| Папка | Що це | Кадр | Кадрів / fps | Тип |
| --- | --- | --- | --- | --- |
| `paladin_hammer_spin/` | Молот паладина, що обертається (заміна процедурного молота в `src/rendering/perk-effects.js`, `drawKnightPerks`) | 40×40 | 8 / ~14 (70 мс) | петля |
| `flame_pillar_burst/` | Вогняний стовп, що вистрілює з землі й опадає | 62×112 | 13 / 15 | одноразовий |
| `fire_absorb_shield/` | Вогняний щит, що поглинає вогонь і трохи горить | 80×98 | 12 / 12 | петля |
| `light_dome_pop/` | Прозорий жовтувато-білий купол-аура, обрізаний по землі, лопається наприкінці | 100×80 | 16 / 12 | одноразовий |
| `wax_pentagram/` | Темно-червона воскова пентаграма на землі, проступає й місцями палає | 96×96 | 18 / 12 | одноразовий |
| `meteor_strike_camera/` | Метеор, що падає з боку камери й вибухає | 110×156 | 18 / 18 | одноразовий |
| `signal_flare_arrow/` | Сигнальна стріла-ракета, летить вгору й вибухає салютом | 82×204 | 12 / 12 | одноразовий |
| `plasma_barrier_arc/` | Біло-блакитний бар'єр-дуга, об який б'ється атака, з плазмовими хвостами | 99×101 | 12 / 12 | петля |
| `priest_light_barrier/` | Priest: прозорий тендітний бар'єр світла з маленькими білими зірочками | 28×86 | 16 / 12 | петля |
| `paladin_light_barrier/` | Paladin: прозорий тендітний круглий бар'єр світла з маленькими білими зірочками | 80×80 | 16 / 12 | петля |
| `priest_leader_ability_bubble/` | Priest Leader Ability: прозора жовтувато-біла бульбашка-аура 3/4, з ударними хвилями й キラキラ, лопається (ще не підключено) | 64×64 | 18 / ~9 (70–200 мс) | одноразовий |
| `bomb_fuse/` | Бомба з палаючим ґнотом, 4 реколори: чорна, червона, зелена з білою зіркою, синя | 24×28 | 8 / ~14 (70 мс) | петля |
| `bomb_explosion/` | Вибух бомби: спалах, вогняні клуби, ударна хвиля, іскри, уламки, дим | 84×83 | 20 / 16 | одноразовий |

## Формат

- `paladin_hammer_spin.png` — горизонтальна смуга 8×1 (frameWidth/Height 40). Решта — сітка кадрів + `*.json` атлас (JSON Array, TexturePacker), який Phaser вантажить через `this.load.atlas(key, png, json)`; у кожному кадрі є `duration` у мс.
- `*.gif` — лише прев'ю.
- Масштабувати тільки цілими множниками з nearest-фільтром.

## Як підключати в цьому проєкті

Інші VFX реєструються в `src/engine/bootstrap-assets.js` (ключі `"__SHADOW_ASSET_vfx/..."`) і `assets/manifest.json`. Для перегляду в Animation Lab їх додають у `src/scenes/animation-lab.js`.
