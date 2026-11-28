// =====================================================================
// SQUAD LIVE REACTIONS (full set)
// Class keys = game ids: knight, warrior, rogue, mage, priest,
// archer, swordsman, bard, gunner.
// Battle trance from the style rank: S = low, SS = mid, SSS = high (below S = low).
// Languages: English is built in; others load from lang/<code>.json (ru, uk, be, pl, ja).
// Portraits: portraits/<class>_<emotion>.png
//   emotions: neutral, happy, hurt, focused, frenzy, shocked
// =====================================================================

// priority: higher wins the queue. chance: how often a cat actually speaks.
// emotion: which portrait to show at each trance level.
const REACTION_EVENTS = {
  downed:      { priority: 100, chance: 1.0,  emotion: { low: 'hurt',    mid: 'hurt',    high: 'hurt'   } }, // this cat went down
  lowHp:       { priority: 90,  chance: 1.0,  emotion: { low: 'hurt',    mid: 'hurt',    high: 'frenzy' } }, // HP < 25%, once per dip
  lastStand:   { priority: 85,  chance: 1.0,  emotion: { low: 'focused', mid: 'focused', high: 'frenzy' } }, // only 2 cats left standing
  allyDown:    { priority: 80,  chance: 0.8,  emotion: { low: 'shocked', mid: 'shocked', high: 'frenzy' } }, // another cat went down
  bossAppear:  { priority: 70,  chance: 1.0,  emotion: { low: 'shocked', mid: 'focused', high: 'frenzy' } },
  eliteAppear: { priority: 65,  chance: 0.8,  emotion: { low: 'shocked', mid: 'focused', high: 'frenzy' } },
  revived:     { priority: 60,  chance: 1.0,  emotion: { low: 'happy',   mid: 'focused', high: 'frenzy' } }, // this cat picked back up
  tailCut:     { priority: 55,  chance: 0.8,  emotion: { low: 'focused', mid: 'focused', high: 'frenzy' } }, // tail bitten off, cut-off cats hold position
  bossKilled:  { priority: 50,  chance: 1.0,  emotion: { low: 'happy',   mid: 'happy',   high: 'frenzy' } },
  overwhelmed: { priority: 50,  chance: 0.6,  emotion: { low: 'shocked', mid: 'focused', high: 'frenzy' } }, // lots of enemies close by
  allyRevived: { priority: 45,  chance: 0.6,  emotion: { low: 'happy',   mid: 'happy',   high: 'frenzy' } }, // another cat picked up
  joined:      { priority: 40,  chance: 1.0,  emotion: { low: 'neutral', mid: 'focused', high: 'happy'  } }, // new cat joined
  runStart:    { priority: 35,  chance: 1.0,  emotion: { low: 'neutral', mid: 'focused', high: 'frenzy' } }, // leaving the gates / location start
  victory:     { priority: 30,  chance: 1.0,  emotion: { low: 'happy',   mid: 'happy',   high: 'frenzy' } }, // exit found
  regroup:     { priority: 30,  chance: 0.5,  emotion: { low: 'neutral', mid: 'happy',   high: 'frenzy' } }, // cut-off cats rejoin the tail
  healed:      { priority: 25,  chance: 0.4,  emotion: { low: 'happy',   mid: 'happy',   high: 'frenzy' } }, // healed noticeably
  streak:      { priority: 20,  chance: 0.5,  emotion: { low: 'happy',   mid: 'happy',   high: 'frenzy' } }, // 15+ kills in 5 s
  loot:        { priority: 15,  chance: 0.5,  emotion: { low: 'happy',   mid: 'happy',   high: 'happy'  } }, // chest / relic / item picked
  buff:        { priority: 15,  chance: 0.7,  emotion: { low: 'happy',   mid: 'focused', high: 'frenzy' } }, // blessing or buff chosen
  ability:     { priority: 10,  chance: 0.35, emotion: { low: 'focused', mid: 'focused', high: 'frenzy' } }, // class active ability used
};

const REACTION_RULES = {
  showTime: 3.0,         // seconds the line stays on screen
  gapAfter: 1.0,         // silence after a line before anyone else may speak
  globalCooldown: 4.0,   // min pause between lines for unimportant events
  catCooldown: 12.0,     // one cat can't talk more often than this
  lowHpThreshold: 0.25,  // "low HP" threshold
  typeSpeed: 40,         // characters per second (typewriter effect)
  queueMinPriority: 85,  // events this important wait for the current line instead of being dropped
  queueMaxWait: 6.0,     // a waiting line is dropped if it can't be said within this time
  // Battle trance comes from the style rank meter (like DMC). S..SSS is trance.
  // Ranks below S use the calm "low" lines too. Change the map to retune.
  rankToTrance: { D: 'low', C: 'low', B: 'low', A: 'low', S: 'low', SS: 'mid', SSS: 'high' },
};

// Until the new portraits exist, show these instead.
const REACTION_EMOTION_FALLBACK = { focused: 'neutral', frenzy: 'happy', shocked: 'hurt' };

// Names per class (each class has a fixed look, so names match it). Translations live in lang/<code>.json.
const REACTION_NAMES = {
  knight: ['Aldric', 'Gareth', 'Roderick', 'Cedric', 'Edmund', 'Osric', 'Bertram', 'Leofric'],
  warrior: ['Brandt', 'Gunnar', 'Ulric', 'Torvald', 'Wolfram', 'Harald', 'Konrad', 'Dag'],
  rogue: ['Tamsin', 'Sabine', 'Liesel', 'Mirela', 'Vesna', 'Ilse', 'Nadia', 'Elva'],
  mage: ['Morgana', 'Brigid', 'Rhiannon', 'Isolde', 'Calla', 'Edda', 'Seraphine', 'Ottilie'],
  priest: ['Agnes', 'Cecilia', 'Lucia', 'Beatrix', 'Clara', 'Odile', 'Maren', 'Elise'],
  archer: ['Tobias', 'Kaspar', 'Ewan', 'Fenn', 'Linus', 'Jory', 'Elric', 'Tomas'],
  swordsman: ['Akane', 'Kaede', 'Tomoe', 'Shizuka', 'Ayame', 'Sayo', 'Rin', 'Chiyo'],
  bard: ['Melisande', 'Rosalind', 'Colette', 'Vivienne', 'Odette', 'Fleur', 'Lisette', 'Amara'],
  gunner: ['Greta', 'Hilde', 'Katja', 'Ingrid', 'Sigrid', 'Dagny', 'Marta', 'Runa'],
};

const REACTION_CLASS_LABELS = {
  knight: 'Knight', warrior: 'Warrior', rogue: 'Rogue', mage: 'Fire Mage', priest: 'Priestess',
  archer: 'Archer', swordsman: 'Samurai', bard: 'Bard', gunner: 'Gunner',
};

// English lines (built in, also the fallback for any missing translation)
const REACTION_CLASSES = {
  knight: { lines: {
    runStart:    { low: ['Stay close and keep your eyes open.', 'Gates are open. Let\'s not waste daylight.'], mid: ['Shields up, we\'re going in.', 'Right, let\'s earn our keep.'], high: ['Come on, we\'ve got a princess to fetch!', 'Move it! Nobody\'s stopping us today!'] },
    joined:      { low: ['I\'ll watch your back.', 'Lead the way, I\'ll keep up.'], mid: ['Good. You could use another shield.', 'Just point me at the trouble.'], high: ['About time, I was getting bored.', 'Where do you want me?'] },
    lowHp:       { low: ['I\'ve had worse. Not much worse, though.', 'The shield\'s cracked, but I\'m still here.'], mid: ['I can take a few more of those.', 'That one went through. Doesn\'t matter.'], high: ['Is that really all you\'ve got?', 'I\'ll go down when I\'m good and ready!'] },
    healed:      { low: ['Thanks, that helps.', 'Much better. Back to work.'], mid: ['Patched up. Let them come.', 'Good as new. Well, nearly.'], high: ['That\'s the stuff. Back to the front!', 'Feels good. Let\'s hit them harder!'] },
    downed:      { low: ['Keep going... don\'t wait for me...', 'My legs won\'t listen...'], mid: ['Not here... not like this...', 'Get them out of here...'], high: ['Get up, old man... get up...', 'No... I\'m not done...'] },
    revived:     { low: ['I owe you one.', 'Right. Back in line.'], mid: ['On my feet. Let\'s finish this.', 'Took more than that to stop me.'], high: ['I\'m back, and I\'m annoyed!', 'You\'ll need a bigger stick than that!'] },
    allyDown:    { low: ['Someone grab them, quick!', 'We don\'t leave anyone behind.'], mid: ['Cover them, I\'m on my way!', 'Hold on, I\'ve got you!'], high: ['You\'ll pay for that one!', 'Get away from my people!'] },
    allyRevived: { low: ['Good. Fall back in.', 'Glad to have you back.'], mid: ['Up you get, soldier.', 'That\'s the spirit.'], high: ['Back together. Now we push!', 'There you are. Let\'s make them regret it!'] },
    lastStand:   { low: ['Just the two of us now. Stay calm.', 'We hold until it\'s over.'], mid: ['Two\'s enough if we\'re careful.', 'Back to back. Don\'t drift.'], high: ['Then we go down swinging!', 'Come on, all of you at once!'] },
    tailCut:     { low: ['I\'ll hold them here. Go!', 'This spot\'s mine for now.'], mid: ['They\'re not getting past this shield.', 'I\'ve got this corner covered.'], high: ['Let them break on me!', 'Nobody gets through while I\'m standing!'] },
    regroup:     { low: ['Back with the squad.', 'Good, we\'re whole again.'], mid: ['Coming through, make room!', 'Line\'s back together.'], high: ['Together again. Let\'s flatten them!', 'Back, and in a worse mood!'] },
    streak:      { low: ['Steady. Keep the line.', 'Good, clean work.'], mid: ['They\'re breaking against us!', 'That\'s it, keep it up!'], high: ['Flatten them all!', 'More! Send me more!'] },
    overwhelmed: { low: ['Too many. Close ranks.', 'Don\'t scatter, hold together.'], mid: ['They\'re all over us! Shields!', 'Push through, don\'t stop!'], high: ['Good. More of them to break!', 'Surround me, see what happens!'] },
    eliteAppear: { low: ['That one\'s different. Careful.', 'Big one. Keep an eye on it.'], mid: ['A real fighter. Let\'s test it.', 'Focus on the big one!'], high: ['Finally, someone worth the effort!', 'Leave that one to me!'] },
    bossAppear:  { low: ['There it is. Easy now.', 'Shields up, everyone.'], mid: ['So that\'s the beast.', 'Everyone on me!'], high: ['Come on, face me!', 'I\'ve been waiting for this!'] },
    bossKilled:  { low: ['One more grave on the road.', 'It\'s over. Let\'s move.'], mid: ['It fell. We\'re still standing.', 'Good fight, everyone.'], high: ['Down it goes! Who\'s next?', 'Ha! Didn\'t even scratch my shield!'] },
    loot:        { low: ['Take it, we\'ll need it.', 'Supplies. Good.'], mid: ['Finally something useful.', 'Grab it and keep moving.'], high: ['Spoils of war!', 'That\'s ours now!'] },
    buff:        { low: ['I feel steadier.', 'That\'s a good blessing.'], mid: ['Stronger. Let\'s put it to use.', 'I can feel that one.'], high: ['Now let me at them!', 'Nothing\'s stopping me now!'] },
    ability:     { low: ['Behind the shield!', 'Stay behind me!'], mid: ['Hold behind the wall!', 'Shield wall, now!'], high: ['Nothing gets past this!', 'Go on, break on it!'] },
    victory:     { low: ['Exit\'s here. Let\'s keep going.', 'One step closer to her.'], mid: ['We\'re through. Don\'t slow down.', 'Good work. Next room.'], high: ['We tore right through it!', 'Next one! Right now!'] },
  }},
  warrior: { lines: {
    runStart:    { low: ['Let\'s go earn some coin.', 'Finally, some actual work.'], mid: ['Who wants to get hit first?', 'My hands are itching for this.'], high: ['Out of my way, I\'m starting!', 'Blood and gold, let\'s go!'] },
    joined:      { low: ['Pay me and I\'ll swing.', 'Don\'t worry, I\'m the strong one.'], mid: ['You need muscle? You\'ve got it.', 'This is going to be fun.'], high: ['Where\'s the fight? Am I late?', 'Just give me something to hit!'] },
    lowHp:       { low: ['It\'s a scratch. Mostly.', 'Okay, that one actually hurt.'], mid: ['That\'s going to leave a scar!', 'Ow! Now I\'m angry.'], high: ['Ha! Is that it? Hit me again!', 'Pain just makes me louder!'] },
    healed:      { low: ['Oh, thanks.', 'Better than a drink, honestly.'], mid: ['Patched up. Back to chopping!', 'Good, because I wasn\'t done.'], high: ['Round two, here I come!', 'Now I\'m actually dangerous!'] },
    downed:      { low: ['You\'re kidding me...', 'Tell them I looked cool...'], mid: ['That was a cheap shot...', 'I just tripped, that\'s all...'], high: ['I was... still winning...', 'Not fair... I was on a roll...'] },
    revived:     { low: ['Ha! Too early to bury me!', 'Still got some chopping to do!'], mid: ['Miss me?', 'Right, where was I?'], high: ['Back from the dead and furious!', 'Who did that? You\'re first!'] },
    allyDown:    { low: ['Who did that?!', 'Get up, you lazy lump!'], mid: ['Hey! That\'s my friend!', 'Somebody\'s paying for that!'], high: ['I\'ll cut every last one of you!', 'Oh, you\'re going to regret that!'] },
    allyRevived: { low: ['Took you long enough.', 'Don\'t do that again, alright?'], mid: ['Up! Try to keep up!', 'Welcome back, sleepyhead!'], high: ['Up! We\'ve got work to do!', 'More hands for the mess. Love it!'] },
    lastStand:   { low: ['Just you and me, huh?', 'Fine. Bigger share for us.'], mid: ['Two against everyone? I like it.', 'Bad odds, good fun.'], high: ['Come on, I\'ll take you all!', 'Best day of my life!'] },
    tailCut:     { low: ['Finally, room to swing!', 'Leave these ones to me.'], mid: ['My own private party!', 'Look at all this space!'], high: ['Come here, all of you!', 'Line up, I\'ll take you one by one!'] },
    regroup:     { low: ['I\'m back. Did you miss me?', 'Done over there. Coming.'], mid: ['Saved a few for you!', 'Back with the gang!'], high: ['Back! Let\'s wreck the place!', 'We chop faster together!'] },
    streak:      { low: ['Keep counting, I\'m not stopping.', 'Not bad, eh?'], mid: ['More! Bring me more!', 'I\'m on a roll!'], high: ['Nobody can stop me now!', 'Is that all of them?!'] },
    overwhelmed: { low: ['That\'s a lot of them.', 'Okay, maybe a few too many.'], mid: ['More targets, more fun!', 'Surrounded? Perfect.'], high: ['Everyone at once? Yes, please!', 'Swing everywhere, hit everything!'] },
    eliteAppear: { low: ['Big guy. Fine by me.', 'That one looks tough.'], mid: ['Ooh, a big one!', 'Dibs on the big one!'], high: ['Come here, big boy!', 'Finally, a decent punching bag!'] },
    bossAppear:  { low: ['Huh. That\'s a big one.', 'Now that\'s a monster.'], mid: ['Finally, something my size!', 'That one\'s mine!'], high: ['I\'m cutting that thing in half!', 'Me first! Me first!'] },
    bossKilled:  { low: ['Told you it was mine.', 'Easy.'], mid: ['Down! Who\'s the best?', 'That was fun!'], high: ['I\'m the best there is!', 'Bring me another one!'] },
    loot:        { low: ['Shiny. I\'m taking it.', 'Please be gold, please be gold.'], mid: ['Loot! My favorite part!', 'That\'s my bonus right there.'], high: ['Mine! All of it!', 'Treasure and blood, my two loves!'] },
    buff:        { low: ['Huh. Feels good.', 'Stronger arms? Nice.'], mid: ['Now we\'re talking!', 'I feel huge!'], high: ['More! Give me more!', 'Nothing can stop me now!'] },
    ability:     { low: ['Get back!', 'Watch the blade!'], mid: ['Spin and win!', 'Everybody duck!'], high: ['Chop, chop, chop!', 'Nobody\'s safe!'] },
    victory:     { low: ['That\'s it? Kind of boring.', 'Next room!'], mid: ['Done. What\'s next?', 'Easy money!'], high: ['More! I want more!', 'Next room, right now!'] },
  }},
  rogue: { lines: {
    runStart:    { low: ['Let\'s see what\'s worth taking.', 'Quiet, and follow me.'], mid: ['I can smell treasure.', 'Time to get rich.'], high: ['Let\'s rob the whole kingdom blind!', 'Faster, the gold won\'t wait!'] },
    joined:      { low: ['We\'ll talk about my fee later.', 'Don\'t look at my purse.'], mid: ['You won\'t even notice I\'m here.', 'I\'m good with locks. And throats.'], high: ['I\'m in. Count my share!', 'Let\'s make some trouble!'] },
    lowHp:       { low: ['I hate blood. Especially mine.', 'Time to disappear for a bit...'], mid: ['That was way too close.', 'I\'m not paid enough for this.'], high: ['Ha, you missed my heart!', 'Still faster than you!'] },
    healed:      { low: ['I owe you. A little.', 'Thanks, that\'s nice.'], mid: ['Good as new. Better, actually.', 'Back to the shadows.'], high: ['Healed. Time to stab things!', 'Let\'s go again!'] },
    downed:      { low: ['This wasn\'t the plan...', 'Take my coins...'], mid: ['Should\'ve dodged that...', 'Don\'t touch my loot...'], high: ['I was so close...', 'Not my day...'] },
    revived:     { low: ['I owe you. Probably.', 'Knew you\'d come back for me.'], mid: ['Did anyone take my stuff?', 'I\'m back, and in a mood.'], high: ['Someone\'s paying for that!', 'Round two, and I\'m angry!'] },
    allyDown:    { low: ['More loot for the rest of us.', 'Ugh, pick them up, I suppose.'], mid: ['Hey, get up! You owe me money!', 'Not them! Cover me!'], high: ['Who did that? I\'ll find you!', 'Now it\'s personal!'] },
    allyRevived: { low: ['Fine. You can keep your share.', 'Back already?'], mid: ['Good. You still owe me.', 'Don\'t die on me again.'], high: ['Up! Let\'s make them pay!', 'Up! Plenty left to stab!'] },
    lastStand:   { low: ['Just us. Bigger cut each.', 'Terrible odds. My favorite kind.'], mid: ['Stay behind me. Or don\'t.', 'Let\'s disappear together.'], high: ['Let\'s dance, just the two of us!', 'All of them? Fine by me!'] },
    tailCut:     { low: ['I\'ll wait here. Quietly.', 'They won\'t get past me.'], mid: ['Perfect spot for an ambush.', 'Leave them to me.'], high: ['They walked right into me!', 'Closer. Come a bit closer!'] },
    regroup:     { low: ['Back. Nobody saw me.', 'Did you miss me?'], mid: ['Back, with fuller pockets.', 'Back with the gang.'], high: ['What did I miss?', 'Let\'s hit them together!'] },
    streak:      { low: ['In and out. Nobody saw a thing.', 'They never saw it coming.'], mid: ['This is too easy.', 'Stab, step, stab.'], high: ['Ha! You\'ll never catch me!', 'I\'m everywhere at once!'] },
    overwhelmed: { low: ['Too many eyes on me.', 'Time to get creative.'], mid: ['Crowds. I love crowds.', 'So many pockets to pick.'], high: ['A whole crowd of targets!', 'Come on, all of you!'] },
    eliteAppear: { low: ['That one\'s carrying something good.', 'Big and slow. Rich too, I hope.'], mid: ['I\'ll take its wallet first.', 'Keep it busy. I\'ll get behind it.'], high: ['That one\'s mine, gold and all!', 'Let me at it!'] },
    bossAppear:  { low: ['Big. Rich, maybe?', 'I\'ll go around the back.'], mid: ['Biggest wallet in the room.', 'Keep it busy, I\'ll do the rest.'], high: ['Jackpot! Let\'s take it down!', 'I\'m going for the heart!'] },
    bossKilled:  { low: ['Its pockets are mine now.', 'Clean work.'], mid: ['I call dibs on the loot!', 'Told you it was rich.'], high: ['What a haul!', 'Who\'s next? I\'m on a roll!'] },
    loot:        { low: ['Mine. Obviously.', 'Ooh, shiny.'], mid: ['Now that\'s worth a lot.', 'Don\'t mind me, just borrowing.'], high: ['Treasure! All of it!', 'I\'m rich! Richer, even!'] },
    buff:        { low: ['Lighter on my feet.', 'Nice trick.'], mid: ['Faster. I like it.', 'Nobody\'s catching me now.'], high: ['Can\'t touch me!', 'Watch this!'] },
    ability:     { low: ['Now you see me...', 'Behind you.'], mid: ['Right through you!', 'Too slow!'], high: ['Can\'t catch a shadow!', 'Catch me if you can!'] },
    victory:     { low: ['Nothing left to steal here.', 'Me first, obviously.'], mid: ['Done. Pockets full.', 'Let\'s go before they notice.'], high: ['Next vault! Hurry!', 'More rooms, more loot!'] },
  }},
  mage: { lines: {
    runStart:    { low: ['Let\'s light this place up.', 'I\'m in the mood to burn something.'], mid: ['My hands are itching.', 'Something\'s going to burn today.'], high: ['Fire! Let\'s go!', 'Let\'s burn it all down!'] },
    joined:      { low: ['I set things on fire. Get used to it.', 'Where are the enemies? Where?'], mid: ['Need heat? I am the heat.', 'Point me at something that burns.'], high: ['Let me burn something, please!', 'I\'m about to explode!'] },
    lowHp:       { low: ['I\'m burning... the bad way!', 'Any more and I\'ll explode!'], mid: ['Okay, now I\'m angry.', 'Ow! You\'ll burn for that!'], high: ['It hurts, so I\'ll burn hotter!', 'Pain just feeds the fire!'] },
    healed:      { low: ['Thanks. That\'s warmer.', 'Ah, much better.'], mid: ['Topped up! Back to burning!', 'Fully lit again!'], high: ['Back at full blaze!', 'Now I can burn twice as much!'] },
    downed:      { low: ['I\'m fading...', 'So cold...'], mid: ['My flame\'s going out...', 'Not yet... please...'], high: ['I was burning so bright...', 'Somebody... light me up...'] },
    revived:     { low: ['I\'m on fire again! Literally!', 'Anyone need warming up?'], mid: ['Back and blazing!', 'Who put me out? Who?!'], high: ['Reignited!', 'I\'m back, and I\'m furious!'] },
    allyDown:    { low: ['You\'ll burn for that!', 'No, no, no!'], mid: ['Get away from them!', 'Everything near them burns!'], high: ['I\'ll turn you all to ash!', 'Burn! Every last one of you!'] },
    allyRevived: { low: ['Phew. Stay warm.', 'Good, you\'re back.'], mid: ['Up! Stay behind the fire!', 'Don\'t scare me like that!'], high: ['Up! Watch them burn now!', 'Let\'s set this place alight!'] },
    lastStand:   { low: ['Just us and the fire.', 'Fine. Bigger flames, then.'], mid: ['Stay close, I\'ll burn a circle.', 'Two of us? Plenty of fuel.'], high: ['Everything burns! Everything!', 'If we go out, we go out in flames!'] },
    tailCut:     { low: ['Time to turn up the heat!', 'Stand back, this is a fire zone!'], mid: ['My own little bonfire!', 'Nobody crosses the fire line!'], high: ['A whole area to burn!', 'Come closer, it\'s nice and warm!'] },
    regroup:     { low: ['Back. Smells like smoke, huh?', 'Rejoining. Still hot.'], mid: ['Back! I left a crater!', 'Did you see that fire?'], high: ['Let\'s burn together!', 'More fire, more fun!'] },
    streak:      { low: ['Crispy.', 'That\'s a lot of ash.'], mid: ['Ha-ha! More!', 'Burn, burn, burn!'], high: ['Everything\'s burning!', 'I can\'t stop now!'] },
    overwhelmed: { low: ['That\'s a lot of kindling.', 'Too many. I need more fire.'], mid: ['Perfect! One big bonfire!', 'Bunch up, I\'ll burn you all!'], high: ['A whole forest to burn!', 'Closer! All of you!'] },
    eliteAppear: { low: ['That one won\'t burn easily.', 'Thick hide. Hmm.'], mid: ['Let\'s see how it burns.', 'Bigger target, bigger flame!'], high: ['I\'ll melt it!', 'That one\'s firewood!'] },
    bossAppear:  { low: ['That\'ll burn nicely.', 'Bigger means more fire!'], mid: ['Oh, it\'s huge! I love it!', 'Biggest bonfire yet!'], high: ['Burn, you monster!', 'I\'ll roast you alive!'] },
    bossKilled:  { low: ['Smells roasted.', 'Ash. Perfect.'], mid: ['Well done. Very well done.', 'Look at it smoke!'], high: ['More! Bring me more!', 'Nothing survives me!'] },
    loot:        { low: ['Does it burn?', 'Ooh, sparkly.'], mid: ['Something shiny! For me?', 'I\'ll grab it before it melts.'], high: ['Gimme, gimme!', 'More power! More stuff!'] },
    buff:        { low: ['Ooh, that\'s warm.', 'Tingly.'], mid: ['Hotter! Yes!', 'My fire\'s growing!'], high: ['I\'m a volcano!', 'Endless fire!'] },
    ability:     { low: ['Fireball!', 'Stand back!'], mid: ['Eat flame!', 'Here it comes!'], high: ['Meteor!', 'Everything burns!'] },
    victory:     { low: ['Leaving nothing but ash.', 'Already? I was just warming up.'], mid: ['Done! Nice and toasty.', 'Next room, more fire!'], high: ['More rooms to burn!', 'Keep the fire going!'] },
  }},
  priest: { lines: {
    runStart:    { low: ['Stay close to each other, please.', 'May the light go with us.'], mid: ['I\'m with you, all of you.', 'Let\'s bring her home.'], high: ['The heavens walk with us!', 'Light, give us strength!'] },
    joined:      { low: ['I\'ll look after everyone.', 'We\'re all coming home.'], mid: ['Call me if you get hurt.', 'I\'ll keep you on your feet.'], high: ['The light is with you now!', 'Nobody falls while I\'m here!'] },
    lowHp:       { low: ['I can still heal...', 'Don\'t worry about me.'], mid: ['I\'m hurt, but I can go on.', 'Light, hold me up...'], high: ['I won\'t stop healing!', 'I\'m not done yet!'] },
    healed:      { low: ['Thank you, truly.', 'That\'s better.'], mid: ['Now I can help again.', 'Back to work.'], high: ['Renewed! I can feel the light!', 'Now I can heal everyone!'] },
    downed:      { low: ['Pray for me...', 'The light... it\'s fading...'], mid: ['Keep them safe...', 'I\'m sorry...'], high: ['Don\'t stop fighting...', 'The light... carries on...'] },
    revived:     { low: ['Thank you for not leaving me.', 'I\'m with you again.'], mid: ['I\'m here. Who needs me?', 'I\'m back. Let me help.'], high: ['The light came back!', 'Get up, all of you!'] },
    allyDown:    { low: ['Hold on! I\'m coming!', 'No... not you.'], mid: ['Stay with me! Please!', 'Bring them to me!'], high: ['I won\'t let you go!', 'Light, bring them back!'] },
    allyRevived: { low: ['Thank the stars.', 'Welcome back.'], mid: ['There you are. Breathe.', 'You\'re safe now.'], high: ['The light holds us all!', 'Nobody leaves us today!'] },
    lastStand:   { low: ['Just us now. Stay close.', 'I\'m still here.'], mid: ['I\'ll keep you alive. I promise.', 'Behind me, I\'ll shield you.'], high: ['Light, protect us!', 'We\'re not alone!'] },
    tailCut:     { low: ['I\'ll keep this spot safe.', 'Go. I\'ll pray us through.'], mid: ['This ground is mine to guard.', 'I\'ll hold here, trust me.'], high: ['Light, guard this place!', 'Darkness won\'t pass here!'] },
    regroup:     { low: ['I\'m back. Is everyone alright?', 'Together again.'], mid: ['Coming back. Who needs healing?', 'I\'m here, I\'m here.'], high: ['Together, the light\'s stronger!', 'Back! Let\'s shine!'] },
    streak:      { low: ['May they rest.', 'Forgive us for this.'], mid: ['The light guides our blows.', 'We\'re doing it!'], high: ['The darkness is retreating!', 'Shine, all of you!'] },
    overwhelmed: { low: ['So many... stay calm.', 'Don\'t panic. Breathe.'], mid: ['Stay close to me!', 'I\'ll keep you all standing!'], high: ['Light, burn them away!', 'We won\'t break!'] },
    eliteAppear: { low: ['That one\'s dangerous.', 'Please be careful.'], mid: ['Focus on that one, I\'ll heal you.', 'Stay strong, everyone.'], high: ['Light, strike it down!', 'We can do this!'] },
    bossAppear:  { low: ['Heavens, give us strength.', 'Stay together.'], mid: ['Don\'t be afraid. I\'m here.', 'Everyone, close to me.'], high: ['Light against the dark!', 'It won\'t take us!'] },
    bossKilled:  { low: ['May it find peace.', 'We\'re alive. Thank the stars.'], mid: ['It\'s over. Rest a moment.', 'We did it. Together.'], high: ['The light wins!', 'Well done, all of you!'] },
    loot:        { low: ['A gift. Let\'s share it.', 'Something to help us.'], mid: ['This will be useful.', 'A blessed find.'], high: ['A gift from above!', 'The heavens provide!'] },
    buff:        { low: ['I feel blessed.', 'Such a warm feeling.'], mid: ['My light is stronger.', 'Now I can heal more.'], high: ['The light\'s overflowing!', 'I\'m shining!'] },
    ability:     { low: ['Light, shelter us.', 'Stay safe.'], mid: ['Barrier up!', 'You\'re under my protection!'], high: ['Holy shield!', 'Nothing will hurt you now!'] },
    victory:     { low: ['One step closer to her.', 'Check the wounded, please.'], mid: ['We made it through.', 'Thank you, everyone.'], high: ['Onward, in the light!', 'Nothing can stop us now!'] },
  }},
  archer: { lines: {
    runStart:    { low: ['Arrows ready. I think.', 'I\'ll stay at the back.'], mid: ['I can do this.', 'Quiver\'s full, let\'s go.'], high: ['I\'m ready! Really ready!', 'Let\'s go hunting!'] },
    joined:      { low: ['I\'m a good shot, honest.', 'Can I come with you?'], mid: ['I won\'t slow you down.', 'I\'ll watch your backs.'], high: ['Let me shoot something!', 'I\'m in! Let\'s go!'] },
    lowHp:       { low: ['I-I\'m hit!', 'I\'m fine. No, I\'m not.'], mid: ['Ouch! Keep shooting, keep shooting...', 'That really hurt!'], high: ['I can still aim!', 'I\'m not stopping now!'] },
    healed:      { low: ['Oh, thank you!', 'That\'s so much better.'], mid: ['Good! Back to the bow.', 'Thanks! I owe you one.'], high: ['Healed! Shooting again!', 'Wow, I feel great!'] },
    downed:      { low: ['I was too slow...', 'It\'s dark...'], mid: ['Sorry... I tried...', 'My bow...'], high: ['Just one more shot...', 'I almost had it...'] },
    revived:     { low: ['You came back for me?', 'Thank you! Thank you!'], mid: ['I\'m okay! I\'m okay!', 'Back! Where\'s my bow?'], high: ['I\'m back! Let me at them!', 'A second chance! Not wasting it!'] },
    allyDown:    { low: ['They\'re down! What do we do?!', 'Covering! Get to them!'], mid: ['Get away from them!', 'I\'ll cover you!'], high: ['Leave them alone!', 'You\'re all targets now!'] },
    allyRevived: { low: ['Phew! You scared me.', 'Thank goodness!'], mid: ['You\'re okay! Great!', 'Up! I\'ve got your back.'], high: ['Up! Let\'s get them!', 'Yes! Now we fight!'] },
    lastStand:   { low: ['Just us? Oh no...', 'Okay. Okay. Breathe.'], mid: ['I won\'t run. I promise.', 'I\'ll cover you with every arrow.'], high: ['I\'m not scared anymore!', 'Every arrow counts!'] },
    tailCut:     { low: ['Holding here! Covering!', 'I\'ve got a clear shot from here!'], mid: ['Good spot. I can see everything.', 'Nobody gets close!'], high: ['Perfect sniping spot!', 'Come on, I can see all of you!'] },
    regroup:     { low: ['I\'m back! Did I do okay?', 'Rejoining!'], mid: ['Back with the group!', 'Caught up!'], high: ['Back! Keep them coming!', 'Together! Let\'s go!'] },
    streak:      { low: ['Got another one!', 'Didn\'t miss!'], mid: ['I\'m actually good at this!', 'Bullseye! Again!'], high: ['I can\'t miss!', 'Rain of arrows!'] },
    overwhelmed: { low: ['There\'s so many!', 'Where do I even aim?!'], mid: ['Too many to miss!', 'Just shoot, just shoot!'], high: ['Targets everywhere! Great!', 'Can\'t miss in a crowd!'] },
    eliteAppear: { low: ['That one looks scary.', 'Is it... bigger than the others?'], mid: ['Aiming for the weak spot.', 'Big target. Good.'], high: ['I\'ll pin it to the wall!', 'I\'ve got my eye on you!'] },
    bossAppear:  { low: ['It\'s... huge.', 'Aiming for the eye.'], mid: ['Okay. Big. Breathe. Shoot.', 'I can see its weak spot!'], high: ['Right between the eyes!', 'Take this!'] },
    bossKilled:  { low: ['Was that my arrow?', 'I did it!'], mid: ['We did it! We actually did it!', 'It\'s down! It\'s down!'], high: ['Yes! Did you see that shot?!', 'Best shot of my life!'] },
    loot:        { low: ['Ooh! What\'s that?', 'Can I keep it?'], mid: ['New arrows? Please be arrows!', 'Nice find!'], high: ['Treasure! Wow!', 'Look what I found!'] },
    buff:        { low: ['My aim feels steadier.', 'Oh, that\'s nice.'], mid: ['My eyes feel sharper!', 'I feel faster!'], high: ['I could hit a fly now!', 'My arrows won\'t stop!'] },
    ability:     { low: ['Volley!', 'Arrows up!'], mid: ['Everyone, shoot!', 'Rain them down!'], high: ['Fill the sky!', 'Arrow storm!'] },
    victory:     { low: ['I see the exit!', 'All clear.'], mid: ['We made it!', 'Exit\'s this way!'], high: ['Next area! Let\'s go!', 'Woo! Keep going!'] },
  }},
  swordsman: { lines: {
    runStart:    { low: ['The road starts here.', 'I\'m ready.'], mid: ['Blade drawn. Let\'s go.', 'Walk with purpose.'], high: ['Let the blades dance!', 'My blade sings today!'] },
    joined:      { low: ['My blade is yours.', 'Lead. I\'ll follow.'], mid: ['I fight beside you now.', 'Show me the enemy.'], high: ['My sword is hungry. Let\'s go.', 'Point, and I\'ll cut.'] },
    lowHp:       { low: ['It\'s only pain.', 'I can take one more blow.'], mid: ['Wounded, still standing.', 'Focus. Breathe.'], high: ['Blood sharpens the mind!', 'This only makes me faster!'] },
    healed:      { low: ['Thank you.', 'Whole again.'], mid: ['Restored. The road goes on.', 'Thank you. I\'ll keep fighting.'], high: ['Whole again. Now they fall.', 'My blade is back!'] },
    downed:      { low: ['Not like this...', 'My blade... take it...'], mid: ['Forgive me, master...', 'The road... ends here...'], high: ['Just one more cut...', 'I\'m not... finished...'] },
    revived:     { low: ['I owe you my life. I won\'t forget.', 'The road goes on.'], mid: ['I rise again.', 'Death turned me away.'], high: ['Back, and I won\'t fall twice!', 'They\'ll regret that!'] },
    allyDown:    { low: ['Get up and fight.', 'I\'ll avenge you.'], mid: ['Who struck them? Show yourself.', 'I\'ve got you. Get up.'], high: ['Your blood calls for theirs!', 'Vengeance! Now!'] },
    allyRevived: { low: ['Good. Stand straight.', 'You\'re alive. Keep fighting.'], mid: ['Welcome back to the road.', 'Stay at my side.'], high: ['Up! Our blades together!', 'Now we cut as one!'] },
    lastStand:   { low: ['Two blades. It\'s enough.', 'A good place to stand.'], mid: ['Back to back. No fear.', 'It ends here, for us or for them.'], high: ['A worthy last battle!', 'Come! My blade is waiting!'] },
    tailCut:     { low: ['None shall pass.', 'I\'ll stand here.'], mid: ['This ground is mine to guard.', 'Come closer, if you dare.'], high: ['One more step and you fall!', 'Line up. I\'ll cut you all down!'] },
    regroup:     { low: ['Returning.', 'The line is whole.'], mid: ['I\'m back. The work is done.', 'At your side again.'], high: ['Together! Strike as one!', 'Back! Let\'s finish this!'] },
    streak:      { low: ['One cut, one enemy.', 'They never felt it.'], mid: ['The blade moves on its own.', 'Flow like water.'], high: ['A storm of steel!', 'Nobody can stand before me!'] },
    overwhelmed: { low: ['Many enemies. One blade.', 'Calm mind, clean cuts.'], mid: ['Surrounded. Good.', 'More enemies, more practice.'], high: ['Come! All of you at once!', 'Dance with me!'] },
    eliteAppear: { low: ['A skilled one.', 'Respect your enemy.'], mid: ['Finally, a real opponent.', 'Let\'s test each other.'], high: ['Face me, champion!', 'Your head is mine!'] },
    bossAppear:  { low: ['A worthy opponent.', 'At last.'], mid: ['I\'ve trained for this.', 'Let our blades decide.'], high: ['I\'ll cut you in two!', 'Show me your strength!'] },
    bossKilled:  { low: ['You fought well.', 'Back to the sheath.'], mid: ['An honorable end.', 'It\'s finished.'], high: ['It wasn\'t even close!', 'Who\'s next?!'] },
    loot:        { low: ['Take what we need.', 'Useful.'], mid: ['A good find.', 'This will serve us.'], high: ['Worth the blood!', 'Spoils for the victor!'] },
    buff:        { low: ['My mind is clear.', 'I feel lighter.'], mid: ['My blade is sharper.', 'Strength flows.'], high: ['I am the blade!', 'Faster than thought!'] },
    ability:     { low: ['One draw.', 'Strike.'], mid: ['Cut!', 'Step and strike!'], high: ['A thousand cuts!', 'Blade storm!'] },
    victory:     { low: ['This battle is over.', 'Onward.'], mid: ['The road opens.', 'Well done, all of you.'], high: ['Next battle! Now!', 'My blade isn\'t tired yet!'] },
  }},
  bard: { lines: {
    runStart:    { low: ['A new chapter begins!', 'Gather round, the story starts.'], mid: ['Let\'s give them a show!', 'Music, maestro! Off we go!'], high: ['A grand adventure! Louder!', 'Strike up the war song!'] },
    joined:      { low: ['You need a chronicler.', 'I\'ll sing, you do the hero stuff.'], mid: ['Every hero needs a soundtrack.', 'Mind if I tag along? I\'m catchy.'], high: ['The legend just got better!', 'Let\'s make this story epic!'] },
    lowHp:       { low: ['This will be a sad ballad...', 'A string snapped... and so did I.'], mid: ['Ow! Dramatic, but ow!', 'Not my good side!'], high: ['A tragic solo! I\'m still playing!', 'The show must go on!'] },
    healed:      { low: ['Ah, sweet relief!', 'Thank you, darling.'], mid: ['Tuned up and ready!', 'Back in harmony!'], high: ['Encore! I\'m back!', 'Full voice! Here we go!'] },
    downed:      { low: ['Finish the song for me...', 'The final note...'], mid: ['What a dramatic exit...', 'Remember my best verse...'], high: ['Not the finale... not yet...', 'Curtain call...'] },
    revived:     { low: ['Encore! Encore!', 'The song isn\'t over!'], mid: ['A miraculous return! Write that down!', 'Back by popular demand!'], high: ['The star returns!', 'Second act! Even louder!'] },
    allyDown:    { low: ['I\'ll write a song about you!', 'Don\'t you dare die in my ballad!'], mid: ['No! You\'re a main character!', 'Get up! This isn\'t your ending!'], high: ['A song of vengeance!', 'You\'ll regret ruining my story!'] },
    allyRevived: { low: ['Back for the second verse!', 'What a comeback!'], mid: ['Applause for our survivor!', 'That\'s going in the song!'], high: ['The crowd goes wild!', 'Plot twist! They\'re back!'] },
    lastStand:   { low: ['A duet, then.', 'Every legend has this moment.'], mid: ['The two of us against the world!', 'What a dramatic finale!'], high: ['The greatest ballad ever sung!', 'Let\'s make it legendary!'] },
    tailCut:     { low: ['Solo time! Hit it!', 'This stage is mine!'], mid: ['A solo performance! Watch!', 'The spotlight\'s on me now!'], high: ['Center stage! Come and get it!', 'The crowd is all mine!'] },
    regroup:     { low: ['Back with the choir!', 'The band\'s back together.'], mid: ['Solo\'s over! Back to the band!', 'Rejoining the chorus!'], high: ['Full band! Let\'s rock!', 'Together, louder!'] },
    streak:      { low: ['Now that\'s a verse!', 'Dance, enemies, dance!'], mid: ['What a rhythm!', 'Faster tempo!'], high: ['The crowd\'s going wild!', 'Rock and roll!'] },
    overwhelmed: { low: ['Quite the audience.', 'Too many critics.'], mid: ['A packed house!', 'Everyone wants a ticket!'], high: ['Sold out show!', 'Mosh pit! Yes!'] },
    eliteAppear: { low: ['A villain enters the stage.', 'Ooh, a rival.'], mid: ['Every story needs a villain!', 'What a dramatic entrance!'], high: ['A villain worthy of my song!', 'Let\'s duel, darling!'] },
    bossAppear:  { low: ['Oh, what a chorus this will be!', 'Louder music!'], mid: ['The big bad! Finally!', 'Here comes the climax!'], high: ['The ultimate showdown!', 'Maximum volume!'] },
    bossKilled:  { low: ['They\'ll sing of this for years!', 'Final chord!'], mid: ['And the crowd cheers!', 'Bravo, everyone!'], high: ['Standing ovation!', 'Best show ever!'] },
    loot:        { low: ['A prop for the show!', 'Ooh, pretty.'], mid: ['Treasure! A song about treasure!', 'That\'ll look great on stage.'], high: ['Gold and glory! Cue the applause!', 'Shiny things for the star!'] },
    buff:        { low: ['My voice feels stronger.', 'In tune with the world.'], mid: ['Perfect pitch!', 'Now that\'s inspiration!'], high: ['I\'m a legend!', 'Unstoppable melody!'] },
    ability:     { low: ['A little tune!', 'Listen to this!'], mid: ['War song!', 'Everyone, feel the rhythm!'], high: ['Power chord!', 'Song of fury!'] },
    victory:     { low: ['End of the chapter!', 'Did anyone write that down?'], mid: ['Applause! Next stage!', 'A fine verse, that one.'], high: ['On to the next act!', 'The tour continues!'] },
  }},
  gunner: { lines: {
    runStart:    { low: ['Loaded. Let\'s get this over with.', 'I\'ll keep my distance, you keep them busy.'], mid: ['Powder\'s dry. That\'s a good start.', 'Targets ahead, I can smell them.'], high: ['Try to stay out of my line of fire.', 'Let\'s make some noise.'] },
    joined:      { low: ['I get paid up front.', 'I shoot, I don\'t chat. Nothing personal.'], mid: ['Just tell me what to aim at.', 'I don\'t miss. Remember that.'], high: ['Point me at them and step aside.', 'Fine, let\'s go hunting.'] },
    lowHp:       { low: ['Got clipped. I\'ll live.', 'Ugh. That\'s going to sting tomorrow.'], mid: ['That one got through. My mistake.', 'Bleeding a bit, still aiming.'], high: ['Is that all? I\'ve had worse hangovers.', 'I\'ll shoot better angry.'] },
    healed:      { low: ['Thanks. I owe you a drink.', 'That\'s better, thanks.'], mid: ['Good, my hands stopped shaking.', 'Patched up. Back to work.'], high: ['Fixed. Now where were we?', 'Much better. Now they\'re in trouble.'] },
    downed:      { low: ['Should\'ve reloaded sooner...', 'It\'s all going grey...'], mid: ['I got too close... stupid...', 'Out of powder... and luck...'], high: ['Just one more shot...', 'I\'m not done... not yet...'] },
    revived:     { low: ['Thanks. I\'ll pretend that never happened.', 'Back on my feet, back to my spot.'], mid: ['Up. Reloading.', 'Still breathing, apparently.'], high: ['Back, and somebody\'s going to pay for that.', 'Up and angry. Bad news for them.'] },
    allyDown:    { low: ['One of ours is down. I\'ll cover.', 'Pick them up, I\'ve got this.'], mid: ['Get them up, I\'ll keep them off you.', 'Covering fire! Move!'], high: ['You just made my list.', 'Oh, you\'re going to regret that.'] },
    allyRevived: { low: ['Good. Don\'t do that again.', 'Back in line, then.'], mid: ['Stay behind me this time.', 'You scared me. A little.'], high: ['You\'re up. Now let\'s push.', 'Good. Now we make them pay.'] },
    lastStand:   { low: ['Two of us. I\'ve seen worse odds.', 'Plenty of ammo for this.'], mid: ['Stay close and count my shots.', 'We hold here. No running.'], high: ['Let them come. I\'m ready.', 'Every bullet counts now.'] },
    tailCut:     { low: ['I\'ll hold this spot.', 'Nice spot. I can work with this.'], mid: ['Clear line of sight. Lovely.', 'Nobody\'s getting close to me.'], high: ['Perfect angle. Come on, then.', 'It\'s a shooting gallery out here.'] },
    regroup:     { low: ['Back with you.', 'Missed me? Don\'t answer that.'], mid: ['My spot\'s clear. Coming over.', 'Back together. Good.'], high: ['Back. Let\'s finish this.', 'With you again. Keep moving.'] },
    streak:      { low: ['Every shot\'s landing today.', 'Not bothering to save powder.'], mid: ['Three down. Next.', 'They make this too easy.'], high: ['I can\'t miss today.', 'Keep them coming, I\'m warmed up.'] },
    overwhelmed: { low: ['Too many. Picking my targets.', 'I need some distance.'], mid: ['Crowd\'s packed tight. Good for me.', 'No shortage of targets, at least.'], high: ['Lots of targets. Lovely.', 'I\'m emptying everything.'] },
    eliteAppear: { low: ['Big one. Noted.', 'That one goes first.'], mid: ['I\'ve got my sights on it.', 'Head shot. Give me a second.'], high: ['You\'re mine.', 'Right between the eyes, coming up.'] },
    bossAppear:  { low: ['Big target. Hard to miss.', 'One good bullet should do it.'], mid: ['Lining it up.', 'That\'s the biggest target yet.'], high: ['Don\'t blink.', 'This won\'t take long.'] },
    bossKilled:  { low: ['Target down.', 'Reloading.'], mid: ['Confirmed. It\'s dead.', 'Clean shot, if I say so myself.'], high: ['Next.', 'That was almost too easy.'] },
    loot:        { low: ['Ammo? No. Pity.', 'Take it, it\'s yours.'], mid: ['That might come in handy.', 'Pack it up.'], high: ['Not a bad haul.', 'Grab it and keep moving.'] },
    buff:        { low: ['Steadier hands. Good.', 'I\'ll take it.'], mid: ['Faster reload. Nice.', 'I like this one.'], high: ['Now we\'re talking.', 'I really can\'t miss now.'] },
    ability:     { low: ['Volley!', 'Fire!'], mid: ['All barrels, fire!', 'Emptying the lot!'], high: ['Full barrage!', 'Everything, right now!'] },
    victory:     { low: ['Exit\'s here. Let\'s pull back.', 'Area\'s clear.'], mid: ['Clear. Let\'s move.', 'Done here. Finally.'], high: ['Next one.', 'Keep moving and keep shooting.'] },
  }},
};

// ---------------------------------------------------------------------
// Reaction engine. Usage:
//   const rx = new ReactionSystem(show);   // show({cat, name, text, emotion, trance, lang, classLabel, portrait, duration})
//   rx.assignNames(squad);                 // at run start, squad = [{id:'k1', cls:'knight'}, ...]
//   rx.nameNewCat(cat, squad);             // when a cat joins mid-run
//   rx.setTrance('SS');                    // current style rank from the DMC-style meter
//   rx.addLanguage(json);                  // register lang/<code>.json (ru, uk, be, pl, ja)
//   rx.setLanguage('pl');                  // switch language; English is the fallback
//   rx.trigger('lowHp', cat);              // from game events
//   rx.update(dt);                         // every frame (dt in seconds)
// ---------------------------------------------------------------------
class ReactionSystem {
  constructor(show) {
    this.show = show;
    this.time = 0;
    this.trance = 'low';
    this.lang = 'en';
    this.langs = {};          // code -> { classLabels, lines }
    this.lastGlobal = -999;
    this.lastByCat = {};
    this.lastLine = {};       // avoid the same line twice in a row
    this.current = null;      // line currently on screen
    this.pending = null;      // one important line waiting for its turn
  }

  // Every cat gets a random unique name that fits its class
  assignNames(squad) {
    const used = new Set();
    for (const cat of squad) this.nameNewCat(cat, squad, used);
  }

  nameNewCat(cat, squad, used = new Set(squad.map(c => c.name))) {
    const pool = (REACTION_NAMES[cat.cls] || []).filter(n => !used.has(n));
    cat.name = pool[Math.floor(Math.random() * pool.length)] || 'Stray';
    used.add(cat.name);
  }

  // Name in the current language (cat.name always stays the English key)
  displayName(cat) {
    return this.langs[this.lang]?.names?.[cat.name] || cat.name;
  }

  addLanguage(data) {
    if (data && data.code && data.lines) this.langs[data.code] = data;
  }

  setLanguage(code) {
    this.lang = (code === 'en' || this.langs[code]) ? code : 'en';
  }

  classLabel(cls) {
    return this.langs[this.lang]?.classLabels?.[cls] || REACTION_CLASS_LABELS[cls] || cls;
  }

  // Pass the current style rank: 'D' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'SSS'
  // (or directly 'low' | 'mid' | 'high').
  setTrance(rank) {
    const t = REACTION_RULES.rankToTrance[rank] || rank;
    if (t === 'low' || t === 'mid' || t === 'high') this.trance = t;
  }

  // Only one line on screen at a time. Nobody interrupts.
  isBusy() {
    return this.current && this.time < this.current.until + REACTION_RULES.gapAfter;
  }

  trigger(event, cat, fromQueue = false) {
    const ev = REACTION_EVENTS[event];
    const set = this.langs[this.lang]?.lines?.[cat?.cls]?.[event] || REACTION_CLASSES[cat?.cls]?.lines[event];
    if (!ev || !set) return false;
    if (!fromQueue && Math.random() > ev.chance) return false;

    const now = this.time;
    if (this.isBusy()) {
      if (ev.priority >= REACTION_RULES.queueMinPriority && (!this.pending || ev.priority > this.pending.priority)) {
        this.pending = { event, cat, priority: ev.priority, at: now };
      }
      return false;
    }
    if (!fromQueue) {
      if (ev.priority < 80 && now - this.lastGlobal < REACTION_RULES.globalCooldown) return false;
      if (ev.priority < 90 && now - (this.lastByCat[cat.id] ?? -999) < REACTION_RULES.catCooldown) return false;
    }

    const trance = this.trance;
    const options = set[trance];
    const key = this.lang + ':' + cat.cls + ':' + event + ':' + trance;
    let text = options[Math.floor(Math.random() * options.length)];
    if (options.length > 1 && text === this.lastLine[key]) text = options.find(t => t !== text);
    this.lastLine[key] = text;

    const emotion = ev.emotion[trance];
    this.lastGlobal = now;
    this.lastByCat[cat.id] = now;
    this.current = { cat, priority: ev.priority, until: now + REACTION_RULES.showTime };
    this.show({ cat, name: this.displayName(cat), text, emotion, trance, lang: this.lang, classLabel: this.classLabel(cat.cls), portrait: `portraits/${cat.cls}_${emotion}.png`, duration: REACTION_RULES.showTime });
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

if (typeof module !== 'undefined') module.exports = { REACTION_CLASS_LABELS, REACTION_EVENTS, REACTION_RULES, REACTION_EMOTION_FALLBACK, REACTION_NAMES, REACTION_CLASSES, ReactionSystem };
