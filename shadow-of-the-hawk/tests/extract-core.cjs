'use strict';
const ts = require('typescript'), fs = require('node:fs'), path=require('node:path');
const map=JSON.parse(fs.readFileSync(path.join(__dirname,'../name-map.json'),'utf8'));
const src=fs.readFileSync(process.argv[2],'utf8').match(/<script type="module" crossorigin>([\s\S]*?)<\/script>/)[1];
const marker = require('../tools/project.cjs').gameMarker;
const index = src.indexOf(marker);
// Legacy RC16 HTML predates the explicit source marker; retained only for baseline comparisons.
const all = index < 0 ? ts.createSourceFile('bundle.js',src,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS) : null;
const start = index >= 0 ? index + marker.length : all.statements[8].getStart(all);
const s=src.slice(start).replace(/data:image\/[^;]+;base64,[A-Za-z0-9+/=]+/g,'DATA');
const f=ts.createSourceFile('game.js',s,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS), defs=new Map;
for(const st of f.statements){if(ts.isVariableStatement(st))for(const d of st.declarationList.declarations){if(ts.isIdentifier(d.name))defs.set(d.name.text,{node:d,text:'var '+d.getText(f)+';',pos:d.pos});}else if(ts.isFunctionDeclaration(st)&&st.name)defs.set(st.name.text,{node:st,text:st.getText(f),pos:st.pos});}
const old=['Pn','Fn','en','Sn','ye','Vt','mn','yr','Xn','bt','oe','Xe','xt','vt','createDarkForestArena','createForestWaveArena','forestSegmentDistance','solidContact','ENEMY_DEFS','perkState','perkPool','perkApply','perkMakeOffer','PERK_BY_ID','formationStats','LEADER_ARTS','critDamage','damageConfig','HERO_CLASSES','CLASS_PASSIVES','PRIEST_HEAL','LEGACY_COMBAT','CLASS_STATS','CLASS_BASE_STATS','BASE_ATTACK_INTERVAL','LEADER_BASE_HP','setClassStat','resetClassStats','classStats','rollDamage','MAGE_FIRE','SAMURAI_PERKS','ROGUE_PERKS','PRIEST_PERKS','critMultOf','heroAttackArt','effectiveStats','SKILL_TUNING','setSkillTuning','resetSkillTuning','resetAllSkillTuning','exportSkillTuning','importSkillTuning','skillTuningValue','perkN','KNIGHT_PERKS','LEADER_ABILITIES','CLASS_SKILLS'];const translate=n=>defs.has(map[n])?map[n]:n;const selected=new Set;
function add(name){if(selected.has(name)||!defs.has(name))return;selected.add(name);const d=defs.get(name);function walk(n){if(ts.isIdentifier(n)&&!(ts.isPropertyAccessExpression(n.parent)&&n.parent.name===n)&&!(ts.isPropertyAssignment(n.parent)&&n.parent.name===n)&&!(ts.isMethodDeclaration(n.parent)&&n.parent.name===n)){const x=n.text;if(x.length>1&&defs.has(x))add(x);}ts.forEachChild(n,walk);}walk(d.node);}
for(const name of old)add(translate(name)); const entries=[...selected].map(n=>defs.get(n)).sort((a,b)=>a.pos-b.pos);
fs.writeFileSync(process.argv[3],entries.map(x=>x.text).join('\n')+'\nmodule.exports={'+old.filter(n=>defs.has(translate(n))).map(n=>n+':'+translate(n)).join(',')+'};');
console.log('extracted',entries.length,'declarations');
