# Task: add live squad reactions to the game

You are working on our Phaser 3 game (cat snake roguelite, built with Vite into one HTML file). Add a "live reaction" system: when something happens to a cat in the squad (low HP, goes down, gets revived, etc.), a small panel pops up in the top-left HUD with that cat's portrait, name and a short line of speech.

Do not change gameplay, balance or existing UI except what is listed here.

## What you get

- `reactions.js`: names, all lines, event settings and the `ReactionSystem` class. Full code is at the bottom of this file. Use it as is.
- `portraits/<classId>_<emotion>.png`: 27 portraits, 9 classes x 3 emotions (`neutral`, `happy`, `hurt`). Class ids match the game: `knight, warrior, rogue, mage, priest, archer, swordsman, bard, gunner`.
- `bubble.css`: the look of the reaction panel (also at the bottom).

## How it must look and behave

1. The squad HP bar in the top-left is a chain of cat silhouettes, one per cat, each in its class colour. Keep it.
2. When a cat speaks, its silhouette in the chain gets a glowing outline in its class colour and bobs a little.
3. Right under that silhouette a panel pops in (scale-up animation, 0.2 s):
   - left: portrait in a dark square frame with a grey iron border, 4 small round studs in the corners, a thin stripe of the class colour along the bottom;
   - right: speech box with the cat's name (class colour, bold), the class name (small grey caps), and the line in italics, typed out letter by letter (40 chars/s);
   - a small triangle on top of the panel points up at the speaking silhouette;
   - a thin bar at the bottom shrinks to zero over the display time.
4. The panel stays 3 s, then fades out. Strictly one line at a time: cats never talk over each other and a new line never replaces one that is still showing. After a line ends there is 1 s of silence. While someone talks, `downed` and `lowHp` wait for their turn (up to 6 s), everything else is skipped. All of this is handled inside `ReactionSystem`; do not add your own queue.
5. For `hurt` emotion the portrait frame shakes briefly.
6. Panel must not go off-screen: clamp it inside the screen, but keep the triangle pointing at the right silhouette.

Easiest way: draw the panel as an HTML overlay `div` positioned over the canvas, using `bubble.css`. You need the screen position of the speaking cat's silhouette in the chain to place it. Doing it inside Phaser is also fine if it looks the same.

## Names

At the start of every run call `rx.assignNames(squad)`. Every cat gets a random unique name from one shared, gender-neutral list. When a cat joins mid-run, call `rx.nameNewCat(cat, squad)`. Show this name wherever the cat is named in the UI. Each cat object needs `id` (unique), `cls` (class id) and gets `name`.

## Wiring

Create one instance when a run starts and update it every frame:

```js
const rx = new ReactionSystem(showReaction);   // showReaction draws the panel
rx.assignNames(squad);
// in scene update(time, delta):
rx.update(delta / 1000);
```

`showReaction` receives `{ cat, text, emotion, portrait, duration }`. `portrait` is the file path `portraits/<cls>_<emotion>.png`. Because the game builds into a single HTML file, import the 27 PNGs so Vite inlines them, and map `cls_emotion` to the imported URL instead of using the raw path.

Call `rx.trigger(eventName, cat)` from these places in the game code:

| event | when | which cat |
|---|---|---|
| `lowHp` | cat HP drops below 25% of max (once, reset when it heals above 25%) | that cat |
| `downed` | a cat falls (the "cat fell, touch it with the head" state) | the fallen cat |
| `revived` | a fallen cat is picked up by the head | the revived cat |
| `allyDown` | right after `downed` | a random other alive cat |
| `tailBitten` | the head bites the tail and cats get cut off and hold position | the first cut-off cat |
| `streak` | 15+ enemy kills within 5 seconds (then reset the counter) | random alive cat |
| `bossAppear` | a boss or elite enemy spawns | random alive cat |
| `bossKilled` | boss dies | random alive cat |
| `joined` | a new cat joins the squad (camp, settlement, dungeon cage) | the new cat |
| `victory` | exit of the location is found | random alive cat |

The engine itself decides if the cat actually speaks (chance, cooldowns, one-at-a-time rule), so just call `trigger` every time the event happens.

## Done when

- Starting a run gives every cat a name; the names show in the panel.
- Each of the 10 events can be seen in play with the right portrait emotion.
- The panel appears under the correct silhouette in the chain and never covers the middle of the screen.
- No new console errors, FPS unchanged.

---

## reactions.js

```js
// =====================================================================
// SQUAD LIVE REACTIONS
// Class keys = game ids: knight, warrior, rogue, mage, priest,
// archer, swordsman, bard, gunner.
// Portraits: portraits/<class>_<emotion>.png, emotion = neutral | happy | hurt
// =====================================================================

const REACTION_EVENTS = {
  //            priority (higher wins), portrait emotion, chance to speak
  downed:     { priority: 100, emotion: 'hurt',    chance: 1.0 },  // this cat went down
  lowHp:      { priority: 90,  emotion: 'hurt',    chance: 1.0 },  // HP < 25%, once per dip
  allyDown:   { priority: 80,  emotion: 'hurt',    chance: 0.7 },  // another cat went down (a neighbour speaks)
  bossAppear: { priority: 70,  emotion: 'neutral', chance: 1.0 },  // boss / elite spawned
  revived:    { priority: 60,  emotion: 'happy',   chance: 1.0 },  // cat picked back up
  tailBitten: { priority: 55,  emotion: 'happy',   chance: 0.8 },  // tail bitten off: cut-off cats hold position
  bossKilled: { priority: 50,  emotion: 'happy',   chance: 1.0 },
  joined:     { priority: 40,  emotion: 'neutral', chance: 1.0 },  // new cat joined the squad
  victory:    { priority: 30,  emotion: 'happy',   chance: 1.0 },  // exit found
  streak:     { priority: 20,  emotion: 'happy',   chance: 0.5 },  // 15+ kills in 5 s
};

const REACTION_RULES = {
  showTime: 3.0,         // seconds the bubble stays
  globalCooldown: 4.0,   // min pause between any two lines
  catCooldown: 12.0,     // one cat can't talk more often than this
  lowHpThreshold: 0.25,  // "low HP" threshold
  typeSpeed: 40,         // characters per second (typewriter effect)
  gapAfter: 1.0,         // silence after a line ends before anyone else may speak
  queueMinPriority: 90,  // events this important wait for the current line instead of being dropped
  queueMaxWait: 6.0,     // a waiting line is dropped if it can't be said within this time
};

// One shared pool of gender-neutral names. Any cat of any class can get any name.
const REACTION_NAMES = [
  'Ash', 'Soot', 'Ember', 'Rook', 'Wren', 'Moss', 'Flint', 'Sable', 'Thorn', 'Rue',
  'Briar', 'Cinder', 'Smudge', 'Pip', 'Wisp', 'Sage', 'Rowan', 'Quill', 'Bramble', 'Mist',
  'Nettle', 'Juniper', 'Onyx', 'Pebble', 'Kestrel', 'Tallow', 'Lark', 'Shade', 'Patch', 'Echo',
  'Hollow', 'Fern', 'Rune', 'Slate', 'Tinder', 'Gale', 'Brindle', 'Mote', 'Vesper', 'Haze',
];

const REACTION_CLASSES = {
  knight: { lines: {
    lowHp:      ['Still standing. For now.', 'Shield cracked... holding.'],
    downed:     ['Go on... without me...', 'I can\'t... get up...'],
    revived:    ['Thank you. I owe you.', 'Back in formation.'],
    allyDown:   ['Pick them up! Now!', 'We leave no one behind!'],
    streak:     ['Hold the line!', 'Just like that.'],
    bossAppear: ['Shields up.', 'There it is. Steady.'],
    bossKilled: ['One more grave.', 'It\'s done. Move out.'],
    tailBitten: ['Holding this ground!', 'I\'ll hold them here. Go!'],
    joined:     ['My shield is yours.', 'Lead. I\'ll cover you.'],
    victory:    ['Exit found. Onward.', 'The princess is waiting.'],
  }},
  warrior: { lines: {
    lowHp:      ['A scratch! Just a scratch!', 'Okay... that one hurt.'],
    downed:     ['No way...', 'Tell them I was awesome...'],
    revived:    ['Ha! Too early to bury me!', 'I\'m not done chopping!'],
    allyDown:   ['Who dared?!', 'Get up, weakling!'],
    streak:     ['More! Bring more!', 'Keep counting!'],
    bossAppear: ['Finally, something big!', 'That one\'s mine!'],
    bossKilled: ['Told you. Mine!', 'Easy!'],
    tailBitten: ['Finally, room to swing!', 'Leave these to me!'],
    joined:     ['Pay me and I swing.', 'Who\'s the strongest here? Me.'],
    victory:    ['That\'s it? Boring.', 'Next!'],
  }},
  rogue: { lines: {
    lowHp:      ['I hate blood. Mine, anyway.', 'Time to vanish...'],
    downed:     ['This wasn\'t the plan...', 'Take my coins...'],
    revived:    ['I owe you. Probably.', 'Knew you\'d come back.'],
    allyDown:   ['More loot for the rest of us.', 'Ugh... pick them up, I guess.'],
    streak:     ['In and out. Nobody saw a thing.', 'They never saw it.'],
    bossAppear: ['Big. And rich?', 'I\'ll go around the back.'],
    bossKilled: ['Its pockets are mine.', 'Clean work.'],
    tailBitten: ['I\'ll hang back. Quietly.', 'They won\'t get past me.'],
    joined:     ['We\'ll talk price later.', 'Don\'t look at my purse.'],
    victory:    ['Nothing left to steal here.', 'Me first, obviously.'],
  }},
  mage: { lines: {
    lowHp:      ['I\'m burning... the bad way!', 'Any more and I\'ll explode!'],
    downed:     ['Fading...', 'So cold...'],
    revived:    ['I\'m on fire again! Literally!', 'Anyone want to warm up?'],
    allyDown:   ['You\'ll burn for that!', 'No no no!'],
    streak:     ['BURN! EVERYTHING BURNS!', 'Ha-ha-ha! More!'],
    bossAppear: ['That will burn nicely.', 'Bigger means more fire!'],
    bossKilled: ['Smells roasted.', 'Ashes. Perfect.'],
    tailBitten: ['Time to turn up the heat!', 'Stand back. Burning zone!'],
    joined:     ['I set things on fire. Get used to it.', 'Where are the enemies? Where?!'],
    victory:    ['Leaving only ashes.', 'Already? I was just warming up!'],
  }},
  priest: { lines: {
    lowHp:      ['I... can still heal...', 'Don\'t worry about me.'],
    downed:     ['Pray for me...', 'The light... fades...'],
    revived:    ['Thank you for not leaving me.', 'I\'m with you again.'],
    allyDown:   ['Hold on! I\'m coming!', 'No... not you.'],
    streak:     ['May they rest.', 'Forgive us for this.'],
    bossAppear: ['Heavens, give us strength.', 'Stay together.'],
    bossKilled: ['May it find peace.', 'We live. Thank the stars.'],
    tailBitten: ['I\'ll keep this spot safe.', 'Go. I\'ll pray us through.'],
    joined:     ['I\'ll look after everyone.', 'Everyone comes home.'],
    victory:    ['One step closer to her.', 'Check the wounded.'],
  }},
  archer: { lines: {
    lowHp:      ['I-I\'m hit!', 'I\'m fine. No, I\'m not.'],
    downed:     ['I was too slow...', 'It\'s dark...'],
    revived:    ['You came back for me?', 'Thank you! Thank you!'],
    allyDown:   ['They\'re down! What do we do?!', 'Covering! Get to them!'],
    streak:     ['Got another one!', 'Didn\'t miss!'],
    bossAppear: ['It\'s... huge.', 'Aiming for the eye.'],
    bossKilled: ['Was that my arrow?', 'I did it!'],
    tailBitten: ['Holding position! Covering!', 'I\'ve got a clear shot from here!'],
    joined:     ['I\'m a good shot. Honest.', 'Can I come with you?'],
    victory:    ['I see the exit!', 'All clear.'],
  }},
  swordsman: { lines: {
    lowHp:      ['Pain is only a thought.', 'I can take one more blow.'],
    downed:     ['Not like this...', 'My blade... take it...'],
    revived:    ['A life debt. I won\'t forget.', 'The path continues.'],
    allyDown:   ['Rise and fight.', 'I will avenge you.'],
    streak:     ['One cut, one foe.', 'They never felt it.'],
    bossAppear: ['A worthy opponent.', 'At last.'],
    bossKilled: ['You fought well.', 'Back to the sheath.'],
    tailBitten: ['None shall pass.', 'I stand here.'],
    joined:     ['My blade is yours.', 'Lead. I will follow.'],
    victory:    ['This battle is over.', 'Onward.'],
  }},
  bard: { lines: {
    lowHp:      ['This will be a sad ballad...', 'A string snapped... and so did I.'],
    downed:     ['Finish the song for me...', 'The final note...'],
    revived:    ['Encore! Encore!', 'The song isn\'t over!'],
    allyDown:   ['I\'ll write a song about you!', 'Don\'t you dare die in my ballad!'],
    streak:     ['Now that\'s a verse!', 'Dance, enemies, dance!'],
    bossAppear: ['Oh, what a chorus this will be!', 'Louder music!'],
    bossKilled: ['They\'ll sing of this for years!', 'Final chord!'],
    tailBitten: ['Solo time! Hit it!', 'This stage is mine!'],
    joined:     ['You need a chronicler.', 'I sing, you do the hero stuff.'],
    victory:    ['End of the chapter!', 'Did anyone write that down?'],
  }},
  gunner: { lines: {
    lowHp:      ['Wounded. Still shooting.', 'Unpleasant.'],
    downed:     ['...Didn\'t reload in time.', 'Everything\'s going grey...'],
    revived:    ['Yeah. Thanks.', 'Back to position.'],
    allyDown:   ['One down. Covering.', 'Pick them up. I\'ve got this.'],
    streak:     ['Every shot lands.', 'Not saving powder.'],
    bossAppear: ['Big target. Good.', 'One bullet is enough.'],
    bossKilled: ['Target down.', 'Reloading.'],
    tailBitten: ['Holding position.', 'Good spot. Firing.'],
    joined:     ['Payment up front.', 'I shoot. I don\'t talk.'],
    victory:    ['Exit. Pulling back.', 'Clear.'],
  }},
};

// ---------------------------------------------------------------------
// Reaction engine. Usage:
//   const rx = new ReactionSystem(show);   // show({cat, text, emotion, portrait, duration})
//   rx.assignNames(roster);                // at run start, roster = [{id:'k1', cls:'knight'}, ...]
//   rx.nameNewCat(cat, roster);            // when a cat joins mid-run
//   rx.trigger('lowHp', cat);              // from game events
//   rx.update(dt);                         // every frame (dt in seconds)
// ---------------------------------------------------------------------
class ReactionSystem {
  constructor(show) {
    this.show = show;
    this.time = 0;
    this.lastGlobal = -999;
    this.lastByCat = {};
    this.lastLine = {};       // avoid the same line twice in a row
    this.current = null;      // line currently on screen
    this.pending = null;      // one important line waiting for its turn
  }

  // Random unique name for every cat in the squad
  assignNames(roster) {
    const used = new Set();
    for (const cat of roster) {
      const pool = REACTION_NAMES.filter(n => !used.has(n));
      cat.name = pool[Math.floor(Math.random() * pool.length)];
      used.add(cat.name);
    }
  }

  nameNewCat(cat, roster) {
    const used = new Set(roster.map(c => c.name));
    const pool = REACTION_NAMES.filter(n => !used.has(n));
    cat.name = pool[Math.floor(Math.random() * pool.length)] || 'Stray';
  }

  // Only one line on screen at a time. Nobody interrupts.
  isBusy() {
    return this.current && this.time < this.current.until + REACTION_RULES.gapAfter;
  }

  trigger(event, cat, fromQueue = false) {
    const ev = REACTION_EVENTS[event];
    const cls = REACTION_CLASSES[cat?.cls];
    if (!ev || !cls) return false;
    if (!fromQueue && Math.random() > ev.chance) return false;

    const now = this.time;
    if (this.isBusy()) {
      // someone is talking: very important events wait in a single slot, the rest are dropped
      if (ev.priority >= REACTION_RULES.queueMinPriority && (!this.pending || ev.priority > this.pending.priority)) {
        this.pending = { event, cat, priority: ev.priority, at: now };
      }
      return false;
    }
    if (!fromQueue) {
      if (ev.priority < 80 && now - this.lastGlobal < REACTION_RULES.globalCooldown) return false;
      if (ev.priority < 90 && now - (this.lastByCat[cat.id] ?? -999) < REACTION_RULES.catCooldown) return false;
    }

    const options = cls.lines[event];
    const key = cat.cls + ':' + event;
    let text = options[Math.floor(Math.random() * options.length)];
    if (options.length > 1 && text === this.lastLine[key]) text = options.find(t => t !== text);
    this.lastLine[key] = text;

    this.lastGlobal = now;
    this.lastByCat[cat.id] = now;
    this.current = { cat, priority: ev.priority, until: now + REACTION_RULES.showTime };
    this.show({ cat, text, emotion: ev.emotion, portrait: `portraits/${cat.cls}_${ev.emotion}.png`, duration: REACTION_RULES.showTime });
    return true;
  }

  update(dt) {
    this.time += dt;
    if (this.pending && !this.isBusy()) {
      const p = this.pending; this.pending = null;
      if (this.time - p.at <= REACTION_RULES.queueMaxWait) this.trigger(p.event, p.cat, true);
    }
  }
}

if (typeof module !== 'undefined') module.exports = { REACTION_EVENTS, REACTION_RULES, REACTION_NAMES, REACTION_CLASSES, ReactionSystem };

```

## bubble.css

The demo used these CSS variables: `--c` = class colour (set on the panel), `--ox` = x of the triangle inside the panel in px, `--iron:#8a8178`, `--leather:#5a4232`, `--panel:#1d1519`, `--muted:#9c8a7a`, text colour `#efe3cf`.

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
