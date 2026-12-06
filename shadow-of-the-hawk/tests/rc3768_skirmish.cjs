'use strict';
const fs=require('node:fs');
function run(core,roster,seed){
 const {Fn,en,ENEMY_DEFS}=require(require('node:path').resolve(core));Object.assign(ENEMY_DEFS.gnollRaider,{maxHp:78,contactDamage:17,knockResist:.55});
 const s=new Fn({...en,tacticalCommand:false},{width:3000,height:3000,solids:[],spawn:{x:1500,y:1500,heading:0}},seed),q=s.squad,h=q.leader;s.autoSpawn=false;s.mastery.enabled=false;Object.assign(h,{classId:roster[0],id:'leader',skillCd:0,atkCd:0});roster.slice(1).forEach(c=>q.addUnit(c));
 for(let i=0;i<20;i++){const angle=i*2*Math.PI/20; s.enemies.spawn('gnollRaider',1500+Math.cos(angle)*100,1500+Math.sin(angle)*100);}s.enemies.rebuildGrid();const counts={};for(const event of ['enemyDied','classSkill','catalyst','abilityUseful','unitDown','unitDied'])s.bus.on(event,()=>counts[event]=(counts[event]??0)+1);
 let t=0;for(let step=0;step<3600&&!s.gameOver&&counts.enemyDied!==20;step++){t=step/120;const phi=t*.65;const targetAngle=Math.atan2(1500+Math.sin(phi)*85-h.y,1500+Math.cos(phi)*85-h.x);s.setViewport({x:h.x-300,y:h.y-200,width:600,height:400});s.update(1/120,{targetAngle,ability:step===0||step===1800,dash:false,brake:false});}
 return {roster,seed,seconds:Math.round(t*100)/100,leaderHP:Math.round(h.hp),alive:q.aliveUnits().length+(!h.dead?1:0),kills:counts.enemyDied??0,casts:counts.classSkill??0,combos:counts.catalyst??0,counts};
}
const [oldCore,newCore,out]=process.argv.slice(2);const report=[];for(const roster of [['warrior','mage','archer'],['bard','knight','gunner'],['swordsman','rogue','priest']])for(const seed of [123,456,789])report.push({old:run(oldCore,roster,seed),new:run(newCore,roster,seed)});fs.writeFileSync(out,JSON.stringify(report,null,2));for(const r of report)console.log(r.new.roster.join('+'),r.new.seed,`kills ${r.old.kills}->${r.new.kills}, casts ${r.old.casts}->${r.new.casts}, seconds ${r.old.seconds}->${r.new.seconds}, HP ${r.old.leaderHP}->${r.new.leaderHP}, alive ${r.old.alive}->${r.new.alive}`);
