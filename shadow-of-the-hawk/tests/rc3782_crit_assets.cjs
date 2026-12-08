'use strict';
// Крит у ближньому бою позначає подію damage (crit:true → анімація crit і червоні цифри у combat-view);
// кожна картка бафа має іконку з атласу assets/ui/skill-icons.png.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),core=require(process.argv[2]);
const {Fn,en,setClassStat,resetClassStats,PERK_BY_ID}=core;const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}finally{resetClassStats();}}
function setup(cls){
    const s=new Fn({...en,tacticalCommand:false},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;
    const q=s.squad;q.leader.classId=cls;q.leader.id='leader';
    const p=s.passives;p.update=()=>{};p.incoming=(u,d)=>d;
    return {s,q};
}
const input=()=>({orders:[],targetAngle:null,turnAxis:0,dash:false,brake:false,ability:false});
const run=(s,sec)=>{for(let i=0;i<Math.round(sec*120);i++)s.update(1/120,input());};
const spawn=(s,x,y)=>{const e=s.enemies.spawn('wolf',x,y);e.hp=e.maxHp=99999;e.state='recover';s.enemies.rebuildGrid();return e;};
function meleeHits(cls,critChance){
    const {s}=setup(cls);setClassStat(cls,'critChance',critChance);spawn(s,528,500);
    const hits=[];s.bus.on('damage',ev=>{if(ev.kind==='enemy'&&(ev.source==='melee'||ev.source==='sweep'))hits.push(ev);});
    run(s,3);return hits;
}
for(const cls of ['knight','warrior','swordsman','rogue']){
    test(`${cls}: melee crit marks the damage event, non-crit does not`,()=>{
        const crit=meleeHits(cls,100),plain=meleeHits(cls,0);
        assert(crit.length>0,'no melee hits with 100% crit');assert(plain.length>0,'no melee hits with 0% crit');
        assert(crit.every(e=>e.crit===true),JSON.stringify(crit.map(e=>[e.source,e.crit])));
        // Без шансу зі статів крити ще можуть дати стилі (самурай: «клан» +20%): ненульовий прапорець лише на більшій шкоді.
        assert(plain.some(e=>e.crit===false),JSON.stringify(plain.map(e=>[e.source,e.crit])));
        const plainMax=Math.max(...plain.filter(e=>!e.crit).map(e=>e.amount));
        assert(plain.filter(e=>e.crit).every(e=>e.amount>plainMax),JSON.stringify(plain.map(e=>[e.crit,e.amount])));
    });
}
test('every perk card has an icon cell inside the 9×25 atlas',()=>{
    const src=fs.readFileSync(path.join(__dirname,'../src/gameplay/perks-data.js'),'utf8');
    const block=src.match(/var PERK_ICONS = Object\.freeze\(\{([\s\S]*?)\}\);/)[1];
    const icons=Object.fromEntries([...block.matchAll(/'([^']+)':(\d+)/g)].map(m=>[m[1],Number(m[2])]));
    for(const id of Object.keys(PERK_BY_ID)){assert(icons[id]>=1&&icons[id]<=225,id);}
    for(const id of Object.keys(icons))assert(PERK_BY_ID[id],'unknown perk '+id);
    assert(fs.existsSync(path.join(__dirname,'../assets/ui/skill-icons.png')));
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(JSON.stringify(rows.map(r=>r.pass?r.name:{fail:r.name,error:r.error.split('\n').slice(0,3).join(' | ')}),null,1));if(rows.some(x=>!x.pass))process.exitCode=1;
