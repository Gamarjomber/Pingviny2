'use strict';
// Бафи самурая (gameplay/samurai-perks.js): стилі АА, Кровотеча, посилення, автокасти, синергії.
const fs=require('node:fs'),assert=require('node:assert/strict'),core=require(process.argv[2]);
const {Fn,en,perkState,perkApply,formationStats,PERK_BY_ID,SAMURAI_PERKS}=core;const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(cls='mage',roster=['swordsman','knight']){
    const s=new Fn({...en,tacticalCommand:false},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;
    const q=s.squad;q.leader.classId=cls;q.leader.id='leader';const units=roster.map(c=>q.addUnit(c));
    const ps=s.passives;ps.update=()=>{};ps.incoming=(u,d)=>d;
    const sw=units.find(u=>u.classId==='swordsman')??(cls==='swordsman'?q.leader:null);
    s.rng.next=()=>.99;                                   // за замовчуванням — без критів
    return {s,q,p:s.perks,sm:s.perks.samurai,sw,units};
}
const input=(o={})=>({orders:[],targetAngle:null,turnAxis:0,dash:false,brake:false,ability:false,...o});
const spawn=(s,x,y,hp=5000)=>{const e=s.enemies.spawn('wolf',x,y);e.hp=e.maxHp=hp;e.state='recover';e.hitCd=99;s.enemies.rebuildGrid();return e;};
const give=(u,id,n=1)=>{perkState(u);for(let i=0;i<n;i++)perkApply(u,id);};
const dealtBy=(s,u)=>{const box={by:{},sum:0};s.bus.on('damage',e=>{if(e.kind==='enemy'&&e.attackerId===(u.id??'leader')){box.by[e.enemyId]=(box.by[e.enemyId]??0)+e.amount;box.sum+=e.amount;}});return box;};
// Годинник ворогів іде разом із кроком, як у грі.
const tick=(sm,sec)=>{for(let i=0;i<Math.round(sec*120);i++){sm.enemies.clock+=1/120;sm.update(1/120);}};
const aa=(s,u)=>{u.atkCd=0;s.combat.updateUnit(u,0);};
const near=(a,b,eps=1e-6)=>Math.abs(a-b)<eps;

test('clan style (standard): two slashes 0.5 s apart, 80% to everyone in front, +20% crit chance',()=>{
    const {s,sm,sw}=setup();const a=spawn(s,sw.x+16,sw.y),b=spawn(s,sw.x+14,sw.y+8),d=dealtBy(s,sw);const atk=sm.attack(sw);
    aa(s,sw);assert(near(d.by[a.id],atk*.8)&&near(d.by[b.id],atk*.8),'first slash hits both');
    tick(sm,.45);assert(near(d.by[a.id],atk*.8),'not yet');tick(sm,.1);assert(near(d.by[a.id],atk*1.6),'second slash at 0.5 s');
    s.rng.next=()=>.25;const c=spawn(s,sw.x+16,sw.y-6);const before=d.by[c.id]??0;sm.clanSlash(sw,0,32,1,1);assert(d.by[c.id]-before>atk*.8*1.4,'10% + 20% crit chance');
});
test('precise strike: one chop along a line, 100% to all on it, 10% Bleed chance; bleed ticks from Attack',()=>{
    const {s,sm,sw}=setup();give(sw,'swordsman.style.precise');const list=[12,24,34].map(dx=>spawn(s,sw.x+dx,sw.y)),d=dealtBy(s,sw),atk=sm.attack(sw);
    let i=0;s.rng.next=()=>(i++%2===0?.99:.05);aa(s,sw);   // по черзі: кидок криту (ні), кидок кровотечі (так)
    for(const e of list)assert(d.by[e.id]>=atk-1e-6,'hit');assert(list.every(e=>e.bleed?.stacks===1),'bleed stack');
    s.rng.next=()=>.99;const e=list[0],hp=e.hp;e.bleed.stacks=4;tick(sm,1.02);assert(near(hp-e.hp,atk*.15*4,1e-3),String(hp-e.hp));
    const f=spawn(s,900,900);for(let i=0;i<15;i++)sm.addBleed(sw,f);assert.equal(f.bleed.stacks,SAMURAI_PERKS.bleed.maxStacks);
});
test('wanderer blade: the 2.5 s charge runs even with no enemies; the ready strike waits for one in range, then 2 hits (+1 per 10% attack speed)',()=>{
    const {s,sm,sw}=setup();give(sw,'swordsman.style.wanderer');const d=dealtBy(s,sw);
    tick(sm,2.6);assert.equal(sw.sf.charge,0,'charged with nobody around');assert.equal(sw.sf.flurry,0);tick(sm,3);assert.equal(d.sum,0,'waits');
    const e=spawn(s,sw.x+14,sw.y),atk=sm.attack(sw);tick(sm,.3);assert(near(d.by[e.id],atk*1.5*2),String(d.by[e.id]/atk));assert(sw.sf.charge>2,'recharging');
    core.setClassStat('swordsman','attackSpeed',120);const {s:s2,sm:m2,sw:w2}=setup();give(w2,'swordsman.style.wanderer');const e2=spawn(s2,w2.x+14,w2.y),d2=dealtBy(s2,w2);
    tick(m2,3.2);core.resetClassStats();assert(near(d2.by[e2.id],m2.attack(w2)*1.5*4,1e-3),'+2 strikes at +20%: '+(d2.by[e2.id]/m2.attack(w2)));
});
test('sword master: double range, a cutting wave through enemies, −30% speed for 1 s',()=>{
    const {s,sm,sw}=setup();give(sw,'swordsman.style.master');const a=spawn(s,sw.x+20,sw.y),b=spawn(s,sw.x+44,sw.y),d=dealtBy(s,sw),atk=sm.attack(sw);
    aa(s,sw);tick(sm,.3);assert(near(d.by[a.id],atk*1.2)&&near(d.by[b.id],atk*1.2));assert(b.slowMult<=.7+1e-9&&b.slowTime>0);
});
test('rampage (moved from the rogue; Light Blade removed): 5 kills within 1.5 s → +33% crit for 2 s, cooldown 12 s',()=>{
    const {s,sm,sw}=setup();assert(!PERK_BY_ID['swordsman.blade'],'light blade removed');give(sw,'swordsman.rampage');s.rng.next=()=>.99;
    for(let i=0;i<5;i++)sm.strike(sw,spawn(s,900+i*30,900,1),5);assert(near(sw.sf.rampUntil,s.enemies.clock+2),'2 s at rank 1');
    s.rng.next=()=>.4;assert(sm.strike(sw,spawn(s,1300,900),1).crit,'10% + 33% crit');
    const until=sw.sf.rampUntil;s.rng.next=()=>.99;for(let i=0;i<5;i++)sm.strike(sw,spawn(s,900+i*30,1000,1),5);assert.equal(sw.sf.rampUntil,until,'cooldown 12 s');
    s.enemies.clock+=2.01;s.rng.next=()=>.4;assert(!sm.strike(sw,spawn(s,1300,1000),1).crit,'bonus over');
});
test('opening (隙あり), sudden death',()=>{
    const {s,q,sm,sw}=setup();give(sw,'swordsman.suki');give(sw,'swordsman.sudden');
    const e=spawn(s,900,900);s.rng.next=()=>.15;assert(!sm.strike(sw,e,10).crit,'10% base');s.enemies.slow(e,.7,2);assert(sm.strike(sw,e,10).crit,'+10% on slowed');
    s.rng.next=()=>.99;sm.strike(sw,e,10);sm.strike(sw,e,10);assert.equal(sw.sf.sudden,3,'1 from the first non-crit + 2');for(let i=0;i<9;i++)sm.strike(sw,e,10);assert.equal(sw.sf.sudden,5,'max 5');
    s.rng.next=()=>0;const d=dealtBy(s,sw);sm.strike(sw,e,10);assert(near(d.sum,10*1.5*(1+5*.04)),String(d.sum));
});
test('mortal cut: a crit on 5+ bleed stacks removes them and deals 150% Attack per 5',()=>{
    const {s,sm,sw}=setup();give(sw,'swordsman.mortal');const e=spawn(s,900,900),d=dealtBy(s,sw);for(let i=0;i<10;i++)sm.addBleed(sw,e);
    s.rng.next=()=>0;sm.strike(sw,e,1);assert.equal(e.bleed,null);assert(near(d.sum,1*1.5+sm.attack(sw)*1.5*2),String(d.sum));
});
test('iai: the first attack on a target +50% and 1 s stun; the next one is normal',()=>{
    const {s,sm,sw}=setup();give(sw,'swordsman.iai');const e=spawn(s,900,900),d=dealtBy(s,sw);
    sm.strike(sw,e,10,{aa:true});assert(near(d.sum,15));assert(e.slowMult<=.05);sm.strike(sw,e,10,{aa:true});assert(near(d.sum,25));
});
test('yokogiri: every 40 s a strike around 100%; crits (once per 0.9 s) cut 1 s',()=>{
    const {s,sm,sw}=setup();give(sw,'swordsman.yokogiri');const e=spawn(s,sw.x+30,sw.y),d=dealtBy(s,sw);
    tick(sm,1);s.rng.next=()=>0;sm.strike(sw,spawn(s,900,900),1);sm.strike(sw,spawn(s,950,900),1);assert(near(sw.sf.yoko,38,1e-3),'one cut per 0.9 s: '+sw.sf.yoko);
    s.rng.next=()=>.99;tick(sm,38.05);assert(near(d.by[e.id],sm.attack(sw)),String(d.by[e.id]));
});
test('concentration: a stack per second without damage; all go into the next damage of any kind (+60% each)',()=>{
    const {s,sm,sw}=setup();give(sw,'swordsman.focus');tick(sm,3.05);assert.equal(sw.sf.focus,3);
    const e=spawn(s,sw.x+16,sw.y),d=dealtBy(s,sw);aa(s,sw);assert(near(d.by[e.id],sm.attack(sw)*.8*(1+3*.6)));assert.equal(sw.sf.focus,0);
    e.dead=true;s.enemies.rebuildGrid();tick(sm,9);assert.equal(sw.sf.focus,5,'max 5');
    const t=spawn(s,900,900),d2=dealtBy(s,sw);sm.strike(sw,t,10,{source:'perk'});assert(near(d2.sum,10*(1+5*.6)),'autocast too: '+d2.sum);
});
test('I’ll hold them: below 50% the samurai leaves the squad, knocks back and hits 100% around',()=>{
    const {s,q,sm,sw}=setup();give(sw,'swordsman.hold');const e=spawn(s,sw.x+20,sw.y),d=dealtBy(s,sw);
    q.damageUnit(sw,sw.maxHp*.6,'direct');assert.equal(sw.mode,'hold');assert(!q.chain.includes(sw));assert(near(d.by[e.id],sm.attack(sw)));
});
test('lightning strike: 3 crits within 2 s → the samurai becomes lightning, flies to the farthest enemy, hits the path, waits 1 s, flies back',()=>{
    const {s,sm,sw}=setup();give(sw,'swordsman.lightning');const t=spawn(s,900,900),path=spawn(s,sw.x+60,sw.y),far=spawn(s,sw.x+120,sw.y),d=dealtBy(s,sw);
    s.rng.next=()=>0;sm.strike(sw,t,1);s.rng.next=()=>.99;sm.strike(sw,t,1);s.rng.next=()=>0;sm.strike(sw,t,1);assert(!sw.sf.bolt,'2 crits — not yet');sm.strike(sw,t,1);
    const b=sw.sf.bolt;assert(b&&b.phase==='go','a non-crit in between does not break the 3 crits');assert.equal(s.perks.viewOverride(sw).alpha,0,'hidden: only lightning');
    s.rng.next=()=>.99;tick(sm,.2);assert.equal(b.phase,'hold');assert(d.by[path.id]>0&&d.by[far.id]>0,'path and target');const v=s.perks.viewOverride(sw);assert.equal(v.alpha,1);assert(Math.hypot(v.x-far.x,v.y-far.y)<10);
    tick(sm,1.02);assert.equal(b.phase,'back');tick(sm,.2);assert.equal(sw.sf.bolt,null,'back in the squad');
});
test('lightning strike: at most 5 procs in 10 s; +30% crit damage; the return flight hits enemies on its way at any distance',()=>{
    const {s,sm,sw}=setup();give(sw,'swordsman.lightning');const c=core.SAMURAI_PERKS.lightning;assert.equal(c.procs,5);assert.equal(c.procWindow,10);assert.equal(c.critDamage,.3);
    spawn(s,sw.x+120,sw.y);let n=0;for(let i=0;i<8;i++){if(sm.tryLightning(sw,sm.clock))n++;sw.sf.bolt=null;}assert.equal(n,5,'5 procs in the window');
    sm.enemies.clock+=10.01;assert(sm.tryLightning(sw,sm.clock),'the window slid');
    const e=spawn(s,2000,2000);s.rng.next=()=>0;const plain=sm.strike(sw,e,10).dealt,boosted=sm.strike(sw,e,10,{critDamage:.3}).dealt;s.rng.next=()=>.99;
    assert(Math.abs(boosted/plain-(core.critMultOf(sw)+.3)/core.critMultOf(sw))<1e-6,'crit damage +30 points');
    const {s:s3,sm:sm3,sw:w3}=setup();give(w3,'swordsman.lightning');const far=spawn(s3,w3.x+120,w3.y),d=dealtBy(s3,w3);sm3.tryLightning(w3,sm3.clock);
    tick(sm3,.2+1.02);w3.x+=900;const mid=spawn(s3,w3.x-400,w3.y);tick(sm3,.2);assert.equal(w3.sf.bolt,null);assert(d.by[mid.id]>0,'hit on the way back, 900 units away');
});
test('melee lifesteal: 50% of damage dealt, at most once per 3 s, at most 30 HP per heal; ranged cats get none',()=>{
    const {s,q,units}=setup('mage',['swordsman','gunner']);const sw=units[0],g=units[1];assert.deepEqual({...core.MELEE_LIFESTEAL},{pct:50,cd:3,cap:30});
    sw.maxHp=1000;sw.hp=10;g.hp=10;const e=spawn(s,2000,2000,1e6);s.enemies.hurt(e,20,e.x,e.y,0,'melee',sw);const h1=sw.hp;assert(Math.abs(h1-10-Math.min(30,20*.5*core.unitStats(sw).healing/100))<1e-6,String(h1));
    s.enemies.hurt(e,500,e.x,e.y,0,'melee',sw);assert.equal(sw.hp,h1,'cooldown');s.enemies.clock+=3.01;s.enemies.hurt(e,500,e.x,e.y,0,'melee',sw);assert(Math.abs(sw.hp-h1-30)<1e-6,'cap 30 HP: '+(sw.hp-h1));
    s.enemies.hurt(e,500,e.x,e.y,0,'ranged',g);assert.equal(g.hp,10,'musketeer: no lifesteal');
});
test('I’ll hold them is never offered to a samurai leader',()=>{
    const {q,sw}=setup('swordsman',['knight']);core.perkState(q.leader);assert(!core.perkPool(q.leader).some(d=>d.id==='swordsman.hold'));
    const {sw:unit}=setup();core.perkState(unit);assert(core.perkPool(unit).some(d=>d.id==='swordsman.hold'),'a samurai in the squad gets it');
});
test('aftertaste: a kill gives the next AA +50% range, cooldown 5 s',()=>{
    const {s,sm,sw}=setup();give(sw,'swordsman.aftertaste');const v=spawn(s,900,900,1);sm.strike(sw,v,10);assert(sw.sf.afterUntil>s.enemies.clock);
    assert(near(sm.reach(sw,30),45));assert(near(sm.reach(sw,30),30),'used up');
});
test('like the wind: a squad dash hits every enemy the leader passes for 100% and +30% attack speed',()=>{
    const {s,q,sm,sw}=setup();give(sw,'swordsman.wind');const r0=formationStats(q,sw).rate,e=spawn(s,q.leader.x+10,q.leader.y),d=dealtBy(s,sw);
    q.leader.dashTimeLeft=.2;s.bus.emit('dash',{});sm.update(1/120);assert(near(d.by[e.id],sm.attack(sw)));assert(near(formationStats(q,sw).rate/r0,1.3));
});
test('rush to position: faster on the way to the Deploy point, hits every enemy it runs into once',()=>{
    const {s,q,sm,sw}=setup();give(sw,'swordsman.charge');sw.x=2000;sw.y=2000;sw.mode='travel';const e=spawn(s,2010,2000),d=dealtBy(s,sw);
    sm.update(1/120);assert(near(sw.deployRush,1.4),'+40% speed');assert(near(d.by[e.id],sm.attack(sw)*.6),'60% on collision');
    sm.update(1/120);assert(near(d.by[e.id],sm.attack(sw)*.6),'once per run');
    sw.mode='hold';sw.deployArrived=true;sm.update(1/120);assert.equal(sw.deployRush,1,'arrived: normal speed');
});
test('readiness: +10 Attack at 90%+ HP',()=>{
    const {q,sm,sw}=setup();const a0=sm.attack(sw);give(sw,'swordsman.ready');assert(near(sm.attack(sw)-a0,10*formationStats(q,sw).damage));sw.hp=sw.maxHp*.8;assert(near(sm.attack(sw),a0));
});
test('last battle: below 5% → 2 s immortal and +80% damage',()=>{
    const {q,sm,sw}=setup();give(sw,'swordsman.laststand');const d0=formationStats(q,sw).damage;q.damageUnit(sw,9999,'direct');
    assert(sw.hp>=1&&sw.mode!=='down');assert(near(formationStats(q,sw).damage/d0,1.8));sw.hurtGrace=0;q.damageUnit(sw,9999,'direct');assert(sw.hp>=1,'still immortal');
    tick(sm,2.05);sw.hurtGrace=0;q.damageUnit(sw,9999,'direct');assert(sw.hp<=0||sw.mode==='down','mortal again');
});
test('concentration: spent by ANY samurai damage (class skill, F, perk), not by bleed ticks or other cats',()=>{
    const {s,q,sm,sw,units}=setup();give(sw,'swordsman.focus');tick(sm,2.05);assert.equal(sw.sf.focus,2);
    const e=spawn(s,sw.x+40,sw.y),hp0=e.hp,own={id:sw.id,classId:'swordsman',x:sw.x,y:sw.y};
    s.enemies.hurt(e,10,sw.x,sw.y,0,'bleed',own);assert.equal(sw.sf.focus,2,'bleed keeps stacks');
    const kn=units.find(u=>u.classId==='knight');s.enemies.hurt(e,10,kn.x,kn.y,0,'classSkill',{id:kn.id,classId:'knight',x:kn.x,y:kn.y});assert.equal(sw.sf.focus,2,'other cat keeps stacks');
    const before=e.hp;s.enemies.hurt(e,10,sw.x,sw.y,0,'classSkill',own);assert.equal(sw.sf.focus,0,'class skill spends');assert(before-e.hp>10*(1+2*.6)-1e-6,'multiplied');
    assert(hp0>e.hp);
});
test('meditation: out of the squad and calm → heals 2%/s and +1 concentration per 2 s (max 8)',()=>{
    const {q,sm,sw}=setup();give(sw,'swordsman.meditate');sw.mode='hold';sw.hp=sw.maxHp*.5;const hp=sw.hp;tick(sm,5.02);
    assert(sw.hp>hp,'heals');assert.equal(sw.sf.focus,2);tick(sm,20);assert.equal(sw.sf.focus,8,'max 8');
});
test('meditation view: lotus timer runs while meditating, rise plays back and ends',()=>{
    const {sm,sw}=setup();give(sw,'swordsman.meditate');sw.mode='hold';tick(sm,3);
    assert(sw.sf.meditating&&sw.sf.medTime>1.5,'sitting/playing');
    sw.mode='chain';tick(sm,.05);assert(!sw.sf.meditating&&sw.sf.medTime===0);assert(sw.sf.medRise>0&&sw.sf.medRise<=1.25,'standing up');
    tick(sm,1);assert.equal(sw.sf.medRise,0,'stood up');
});
test('sharp blade: +20% crit chance (shown in the stats too)',()=>{
    const {s,q,sm,sw}=setup();const c0=core.effectiveStats(q,sw).cur.critChance;give(sw,'swordsman.sharp');assert(near(core.effectiveStats(q,sw).cur.critChance-c0,20));
    const e=spawn(s,900,900);s.rng.next=()=>.25;assert(sm.strike(sw,e,10).crit,'10% + 20% > 25%');
});
test('every samurai card has texts and numbers',()=>{
    const ids=Object.keys(PERK_BY_ID).filter(id=>id.startsWith('swordsman.'));assert.equal(ids.length,19,'3 styles + 16 buffs');
    for(const id of ids){const d=PERK_BY_ID[id];for(const l of ['en','uk','ru'])assert(d.name[l]&&d.desc[l],id+' '+l);if(d.desc.en.includes('{n}'))assert.equal(d.n?.length,d.max,id);}
});
test('wanderer: the plain AA animation cycle is off (the flurry plays its own strikes); standard keeps it',()=>{const {s,sw}=setup();assert(!s.perks.suppressBasic(sw),'standard');give(sw,'swordsman.style.wanderer');assert(s.perks.suppressBasic(sw),'wanderer');});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(JSON.stringify(rows.map(r=>r.pass?r.name:{fail:r.name,error:r.error.split('\n').slice(0,3).join(' | ')}),null,1));if(rows.some(x=>!x.pass))process.exitCode=1;
