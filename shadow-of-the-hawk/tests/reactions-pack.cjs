'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path');
const {REACTION_CLASSES,REACTION_NAMES,REACTION_EVENTS,REACTION_RULES,ReactionSystem}=require('../src/data/reactions.js');
const languages=['ru','uk','be','pl','ja'].map(l=>require('../localization/reaction-languages/'+l+'.json'));
let count=0;const emotions=new Set();const old=Math.random;Math.random=()=>0;
try {
 for(const lang of ['en',...languages.map(l=>l.code)])for(const [cls,c] of Object.entries(REACTION_CLASSES))for(const event of Object.keys(REACTION_EVENTS))for(const [rank,level] of [['S','low'],['SS','mid'],['SSS','high']]){
  let line;const rx=new ReactionSystem(x=>line=x);languages.forEach(l=>rx.addLanguage(l));rx.setLanguage(lang);rx.setTrance(rank);const cat={id:1,cls,name:REACTION_NAMES[cls][0]};
  assert(rx.trigger(event,cat));assert.equal(line.trance,level);assert.equal(line.lang,lang);assert.equal(line.emotion,REACTION_EVENTS[event].emotion[level]);
  const expected=lang==='en'?c.lines[event][level][0]:languages.find(l=>l.code===lang).lines[cls][event][level][0];assert.equal(line.text,expected);assert.equal(line.name,rx.displayName(cat));assert(fs.existsSync(path.join(__dirname,'../assets/reactions',line.portrait)));emotions.add(line.emotion);count++;
 }
 let shown=[];const rx=new ReactionSystem(x=>shown.push(x));let a={id:1,cls:'knight'},b={id:2,cls:'knight'};rx.assignNames([a,b]);assert.notEqual(a.name,b.name);assert(rx.trigger('runStart',a));assert(!rx.trigger('lastStand',b));assert.equal(rx.pending.event,'lastStand');assert(!rx.trigger('downed',b));assert.equal(rx.pending.event,'downed');assert(!rx.trigger('loot',a));rx.update(3.99);assert.equal(shown.length,1);rx.update(.02);assert.equal(shown.length,2);assert.equal(shown[1].cat,b);assert.equal(emotions.size,6);
 console.log(JSON.stringify({pass:true,eventLocaleRankCombinations:count,emotions:[...emotions],queue:true,names:true},null,2));
} finally {Math.random=old;}
