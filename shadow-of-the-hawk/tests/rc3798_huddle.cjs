'use strict';
// Бойовий гурт (дев-панель → Рух): змійка м'яко стискається в натовп за лідером, коли поруч вороги, і розтягується назад.
const fs=require('node:fs'),assert=require('node:assert/strict'),{Fn,en}=require(process.argv[2]);
const rows=[];
function test(name,f){try{f();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
const input=(o={})=>({orders:[],targetAngle:null,turnAxis:0,dash:false,brake:false,ability:false,...o});
function setup(huddle){
    const s=new Fn({...en,huddleMode:huddle?1:0},{width:6000,height:6000,solids:[],spawn:{x:1000,y:3000,heading:0}},123),q=s.squad;
    s.autoSpawn=false;for(const c of ['knight','archer','mage','priest'])q.addUnit(c);
    for(let i=0;i<600;i++)s.update(1/120,input({targetAngle:0}));
    return {s,q};
}
// Ворог-манекен: стоїть, не б'є й не помирає, лише задає відстань.
function dummy(s,x,y){const e=s.enemies.spawn('wolf',x,y);e.hp=e.maxHp=1e9;e.speed=0;e.damage=0;s.enemies.rebuildGrid();return e;}
const extent=q=>Math.max(...q.chain.map(u=>Math.hypot(u.x-q.leader.x,u.y-q.leader.y)));
const minGap=q=>{const all=[q.leader,...q.chain];let m=Infinity;for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)m=Math.min(m,Math.hypot(all[i].x-all[j].x,all[i].y-all[j].y));return m;};
function run(s,sec,o,each){let maxStep=0;const prev=new Map();for(let i=0;i<sec*120;i++){for(const u of s.squad.chain)prev.set(u,{x:u.x,y:u.y});s.update(1/120,input(o(i)));for(const u of s.squad.chain){const p=prev.get(u);if(p)maxStep=Math.max(maxStep,Math.hypot(u.x-p.x,u.y-p.y));}each?.(i);}return maxStep;}

test('off by default: the column stays a snake near enemies',()=>{
    assert.equal(en.huddleMode,0);
    const {s,q}=setup(false),snake=extent(q);
    dummy(s,q.leader.x+120,q.leader.y+40);run(s,3,()=>({targetAngle:0}));
    assert.equal(q.huddle??0,0);assert(extent(q)>snake*.9,'snake '+extent(q));
});
test('enemies near: the snake folds into a loose crowd behind the leader',()=>{
    const {s,q}=setup(true),snake=extent(q);
    dummy(s,q.leader.x+130,q.leader.y+60);
    const step=run(s,3,()=>({targetAngle:0}));
    assert(q.huddle>.99,'huddle '+q.huddle);
    const crowd=extent(q);assert(crowd<snake*.7,`crowd ${crowd.toFixed(1)} vs snake ${snake.toFixed(1)}`);
    // Не купа: ніхто не налазить на сусіда, а бокова ширина справжня.
    assert(minGap(q)>=en.unitRadius*2-.5,'overlap '+minGap(q));
    const h=q.leader.heading,side=q.chain.map(u=>-(u.x-q.leader.x)*Math.sin(h)+(u.y-q.leader.y)*Math.cos(h));
    assert(Math.max(...side)-Math.min(...side)>en.unitSpacing*.6,'width '+side.map(v=>v.toFixed(1)));
    // Лідер попереду.
    for(const u of q.chain)assert((u.x-q.leader.x)*Math.cos(h)+(u.y-q.leader.y)*Math.sin(h)<-4,'cat ahead of leader');
    // Плавно: жодного ривка за тік понад біг із запасом.
    assert(step<en.leaderSpeed*2.2/120,'step '+step);
});
test('circling in battle keeps the crowd together without overlaps',()=>{
    const {s,q}=setup(true),e=dummy(s,q.leader.x+100,q.leader.y);
    let worst=Infinity,far=0;run(s,6,i=>({targetAngle:i/120*1.2}),i=>{e.x=q.leader.x+90;e.y=q.leader.y;worst=Math.min(worst,minGap(q));if(i>240)far=Math.max(far,extent(q));});
    assert(q.huddle>.99,'huddle '+q.huddle);
    assert(worst>=en.unitRadius*2-1.5,'gap '+worst);assert(far<en.unitSpacing*3,'far '+far);
});
test('standing still: cats still reach their side slots',()=>{
    const {s,q}=setup(true);dummy(s,q.leader.x+140,q.leader.y);
    run(s,3,()=>({brake:true,targetAngle:null}));
    assert(q.huddle>.99);assert(minGap(q)>=en.unitRadius*2-.5);
});
test('enemies gone: the crowd unfolds back into a snake, not instantly',()=>{
    const {s,q}=setup(true),snake=extent(q),e=dummy(s,q.leader.x+130,q.leader.y);
    run(s,3,()=>({targetAngle:0}));const crowd=extent(q);
    e.dead=true;s.enemies.list=s.enemies.list.filter(m=>!m.dead);
    run(s,.5,()=>({targetAngle:0}));assert(q.huddle>.5,'lingers '+q.huddle);
    run(s,5,()=>({targetAngle:0}));
    assert.equal(q.huddle,0);assert(extent(q)>crowd*1.3&&extent(q)>snake*.85,`unfold ${extent(q).toFixed(1)}`);
});
test('hysteresis: an enemy hovering at the edge does not flicker the crowd',()=>{
    const {s,q}=setup(true),e=dummy(s,0,0);let flips=0,last=null;
    run(s,6,()=>({targetAngle:0}),i=>{const r=en.huddleRadius*(1.15+.12*Math.sin(i/120*5));e.x=q.leader.x+r;e.y=q.leader.y;const w=(q.huddleHold??0)>0;if(last!==null&&w!==last)flips++;last=w;});
    assert(flips<=1,'flips '+flips);
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));if(rows.some(r=>!r.pass))process.exitCode=1;
