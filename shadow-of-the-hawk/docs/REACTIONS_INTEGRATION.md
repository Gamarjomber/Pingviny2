# Task: add live squad reactions to the game

You are working on our Phaser 3 game (cat snake roguelite, built with Vite into one HTML file). Add a "live reaction" system: when something happens in a run (a cat gets low on HP, goes down, a boss appears, etc.), a small panel pops up in the top-left HUD with one cat's portrait, name and a short line of speech. Lines change with the battle trance (the S / SS / SSS style rank).

Do not change gameplay, balance or existing UI except what is listed here.

## What you get

- `reactions.js`: names, 1080 English lines (9 classes x 20 events x 3 trance levels x 2 variants), event settings and the `ReactionSystem` class. Use it as is.
- `lang/ru.json, uk.json, be.json, pl.json, ja.json`: the same 1080 lines in Russian, Ukrainian, Belarusian, Polish and Japanese, plus translated class names.
- `portraits/<classId>_<emotion>.png`: portraits per class. Class ids match the game: `knight, warrior, rogue, mage, priest, archer, swordsman, bard, gunner`. All 6 emotions are included: `neutral, happy, hurt, focused, frenzy, shocked` (54 files). If a file is ever missing, use `REACTION_EMOTION_FALLBACK` from reactions.js.
- `bubble.css`: the look of the reaction panel (also at the bottom).

## How it must look and behave

1. The squad HP bar in the top-left is a chain of cat silhouettes, one per cat, each in its class colour. Keep it.
2. When a cat speaks, its silhouette in the chain gets a glowing outline in its class colour and bobs a little.
3. Right under that silhouette a panel pops in (scale-up animation, 0.2 s):
   - left: portrait in a dark frame with a grey iron border, 4 small round studs in the corners, a thin stripe of the class colour along the bottom;
   - right: speech box with the cat's name (class colour, bold), the class name (small grey caps), and the line in italics, typed out letter by letter (40 chars/s);
   - a small triangle on top of the panel points up at the speaking silhouette;
   - a thin bar at the bottom shrinks to zero over the display time.
4. The panel stays 3 s, then fades out. Strictly one line at a time: cats never talk over each other and a new line never replaces one that is still showing. After a line ends there is 1 s of silence. While someone talks, very important events (`downed`, `lowHp`, `lastStand`) wait for their turn (up to 6 s), everything else is skipped. All of this is handled inside `ReactionSystem`; do not add your own queue.
5. For `hurt` emotion the portrait frame shakes briefly.
6. The panel must not go off-screen: clamp it inside the screen, but keep the triangle pointing at the right silhouette.

Easiest way: draw the panel as an HTML overlay `div` positioned over the canvas, using `bubble.css`. You need the screen position of the speaking cat's silhouette in the chain to place it. Doing it inside Phaser is also fine if it looks the same.

## Languages

Load every file from `lang/` at startup and register it with `rx.addLanguage(json)`. When the player picks a language in Settings, call `rx.setLanguage(code)` (`en`, `ru`, `uk`, `be`, `pl`, `ja`). If the game has no language setting yet, add one to the Settings scene. If a line or a language is missing, the engine falls back to English by itself.

Show the class name from `classLabel` (passed to `showReaction`), not a hardcoded English name. Make sure the panel font can show Cyrillic, Polish letters and Japanese; if the current font can't, use a fallback font stack for the panel only.

## Names

At the start of every run call `rx.assignNames(squad)`. Every cat gets a random unique name from its class list (8 names per class, they match the character's look). When a cat joins mid-run, call `rx.nameNewCat(cat, squad)`. Each cat object needs `id` (unique) and `cls` (class id) and gets `name` (English key). Wherever the cat is named in the UI, show `rx.displayName(cat)`: it returns the name in the current language (Cyrillic and Japanese versions are in the lang files).

## Battle trance

The game already has a style rank meter like in Devil May Cry (D ... A, S, SS, SSS). Ranks S to SSS are battle trance. Lines and faces get wilder with it:
- below S and S: `low` lines (calm);
- SS: `mid` lines (fired up);
- SSS: `high` lines (battle frenzy).

Pass the current rank letter every frame with `rx.setTrance(rank)`, e.g. `rx.setTrance('SS')`. The mapping is `REACTION_RULES.rankToTrance` in reactions.js; do not hardcode it anywhere else.

## Wiring

Create one instance when a run starts and update it every frame:

```js
const rx = new ReactionSystem(showReaction);   // showReaction draws the panel
rx.assignNames(squad);
// in scene update(time, delta):
rx.setTrance(styleRank);   // 'D' ... 'SSS' from the style meter
rx.update(delta / 1000);
```

`showReaction` receives `{ cat, name, text, emotion, trance, lang, classLabel, portrait, duration }`. `portrait` is the path `portraits/<cls>_<emotion>.png`. Because the game builds into a single HTML file, import the PNGs so Vite inlines them, and map `cls_emotion` to the imported URL instead of using the raw path (with the fallback above).

Call `rx.trigger(eventName, cat)` from these places:

| event | when | which cat speaks |
|---|---|---|
| `runStart` | squad leaves the gates / a new location starts | random cat |
| `joined` | a new cat joins (camp, settlement, dungeon cage) | the new cat |
| `lowHp` | cat HP drops below 25% of max (once; reset when it heals above 25%) | that cat |
| `healed` | cat gets healed by 30%+ of max HP at once (priest aura, settlement) | that cat |
| `downed` | a cat falls ("touch it with the head" state) | the fallen cat |
| `revived` | a fallen cat is picked up by the head | the revived cat |
| `allyDown` | right after `downed` | random other alive cat |
| `allyRevived` | right after `revived` | random other alive cat |
| `lastStand` | only 2 cats are left standing (once per location) | random of the two |
| `tailCut` | the head bites the tail and cats get cut off and hold position | first cut-off cat |
| `regroup` | cut-off cats rejoin the tail | first rejoined cat |
| `streak` | 15+ kills within 5 seconds (then reset the counter) | random alive cat |
| `overwhelmed` | 40+ enemies within 300 px of the leader (max once per 20 s) | random alive cat |
| `eliteAppear` | an elite enemy spawns | random alive cat |
| `bossAppear` | a boss spawns | random alive cat |
| `bossKilled` | boss dies | random alive cat |
| `loot` | chest opened, relic or item picked up | random alive cat |
| `buff` | the player picks a buff or blessing | random alive cat |
| `ability` | the leader uses its active ability (F) | the leader |
| `victory` | exit of the location is found | random alive cat |

The engine itself decides if the cat actually speaks (chance, cooldowns, one-at-a-time rule), so just call `trigger` every time the event happens.

## Done when

- Starting a run gives every cat a name; the names show in the panel.
- Each of the 20 events can be seen in play; lines differ at S, SS and SSS rank.
- Switching the language in Settings changes the lines and class names right away, in all 6 languages.
- The panel appears under the correct silhouette and never covers the middle of the screen.
- All 6 portrait emotions show up in play (frenzy mostly at SSS).
- No new console errors, FPS unchanged.

---

## reactions.js

Take it from the archive and use it as is. It holds the engine, the English lines and all settings.

## bubble.css

CSS variables used: `--c` = class colour (set on the panel), `--ox` = x of the triangle inside the panel in px, `--iron:#8a8178`, `--leather:#5a4232`, `--panel:#1d1519`, `--muted:#9c8a7a`, text colour `#efe3cf`.

```css
  /* ---------- reaction bubble ---------- */
  .rx{position:absolute;top:78px;display:flex;align-items:stretch;gap:0;min-width:320px;max-width:400px;
    transform-origin:var(--ox) -14px;animation:pop .22s cubic-bezier(.2,1.6,.4,1) both;z-index:5}
  .rx.out{animation:fade .25s ease-in forwards}
  @keyframes pop{from{transform:scale(.3);opacity:0}to{transform:scale(1);opacity:1}}
  @keyframes fade{to{transform:translateY(-6px) scale(.96);opacity:0}}
  .rx::before{ /* bubble tail pointing at the silhouette */
    content:"";position:absolute;top:-13px;left:var(--ox);width:0;height:0;margin-left:-9px;
    border:9px solid transparent;border-bottom:13px solid var(--iron);border-top:0}
  .rx::after{content:"";position:absolute;top:-9px;left:var(--ox);margin-left:-6px;
    border:6px solid transparent;border-bottom:10px solid var(--panel);border-top:0}

  .frame{position:relative;width:104px;height:84px;flex:none;background:#0d0a0b;
    border:3px solid var(--iron);outline:2px solid #000;box-shadow:inset 0 0 0 2px var(--leather),inset 0 -18px 24px rgba(0,0,0,.55)}
  .frame img{position:absolute;inset:2px;width:calc(100% - 4px);height:calc(100% - 4px);object-fit:cover;object-position:50% 20%}
  .frame .stud{position:absolute;width:7px;height:7px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#d8cfc4,#5b544e 70%);
    box-shadow:0 0 0 1px #000;z-index:2}
  .s1{top:-5px;left:-5px}.s2{top:-5px;right:-5px}.s3{bottom:-5px;left:-5px}.s4{bottom:-5px;right:-5px}
  .frame .stripe{position:absolute;left:0;right:0;bottom:0;height:5px;background:var(--c);z-index:1;box-shadow:0 -1px 0 #000}
  .frame.hurt{animation:shake .35s linear 2}
  @keyframes shake{25%{transform:translateX(-2px)}75%{transform:translateX(2px)}}

  .bubble{position:relative;flex:1;margin-left:-3px;padding:9px 14px 10px 14px;background:var(--panel);
    border:3px solid var(--iron);border-left:none;outline:2px solid #000;
    box-shadow:inset 0 0 0 2px var(--leather),inset 0 0 30px rgba(0,0,0,.5);
    clip-path:polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,10px 100%,0 calc(100% - 10px))}
  .who{display:flex;align-items:baseline;gap:8px;margin-bottom:4px}
  .name{font-weight:800;font-size:15px;color:var(--c);letter-spacing:.02em;text-shadow:0 1px 0 #000}
  .cls{font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.12em}
  .line{font-size:15px;line-height:1.3;min-height:20px;font-style:italic}
  .line .cur{display:inline-block;width:6px;color:var(--muted);animation:blink .7s steps(1) infinite}
  @keyframes blink{50%{opacity:0}}
  .timer{position:absolute;left:0;bottom:0;height:3px;background:var(--c);opacity:.6;animation:shrink linear forwards}
  @keyframes shrink{from{width:100%}to{width:0}}


```

Panel HTML structure:

```html
<div class="rx" style="--c:CLASS_COLOR; --ox:ARROW_X px; left:Xpx">
  <div class="frame [hurt]">
    <img src="PORTRAIT">
    <i class="stud s1"></i><i class="stud s2"></i><i class="stud s3"></i><i class="stud s4"></i><i class="stripe"></i>
  </div>
  <div class="bubble">
    <div class="who"><span class="name">NAME</span><span class="cls">CLASS</span></div>
    <div class="line"><span class="t">TYPED TEXT</span></div>
    <div class="timer" style="animation-duration:3s"></div>
  </div>
</div>
```

Class colours from the game: knight `#4785d8`, warrior `#c94d55`, rogue `#a16ac8`, mage `#f1843e`, priest `#f1e9d9`, archer `#7eab4f`, swordsman `#48a6a5`, bard `#e58b81`, gunner `#606870`.
