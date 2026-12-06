var TRANCE_RANKS = [
    { name: `D`, min: 0, mult: 1, color: `#b2aab8` }, { name: `C`, min: 12, mult: 1.25, color: `#b8c6b4` },
    { name: `B`, min: 28, mult: 1.5, color: `#8bc6cf` }, { name: `A`, min: 45, mult: 2, color: `#83aff2` },
    { name: `S`, min: 63, mult: 2.5, color: `#e4ba62` }, { name: `SS`, min: 80, mult: 3, color: `#ff9558` },
    { name: `SSS`, min: 94, mult: 4, color: `#ff6f65` }
];
// Recovery clock multipliers only. Never accelerate movement, animation frames,
// effect lifetimes, field ticks or damage. Shared neutral profile for isolated systems.
var TRANCE_TEMPO = Object.freeze({
    D: Object.freeze({basic:1,skill:1,leader:1}),
    C: Object.freeze({basic:1,skill:1,leader:1}),
    B: Object.freeze({basic:1,skill:1,leader:1}),
    A: Object.freeze({basic:1.10,skill:1.15,leader:1}),
    S: Object.freeze({basic:1.15,skill:1.30,leader:1.10}),
    SS: Object.freeze({basic:1.20,skill:1.45,leader:1.20}),
    SSS: Object.freeze({basic:1.30,skill:1.65,leader:1.30})
});
var BattleTrance = class {
    sim;
    value = 0;
    score = 0;
    peak = 0;
    lastUseful = -100;
    lastAction = ``;
    recent = [];
    lastByKind = new Map;
    deployed = new Map;
    dashAttempt = null;
    lastManeuver = -100;
    focusCredit = null;
    highlightUntil = -100;
    constructor(sim) {
        this.sim = sim;
        const bus = sim.bus;
        if (sim.squad.tactical) { this.bindTactical(bus); return; }
        bus.on(`damage`, e => {
            if (e.kind === `enemy` && e.amount > 0) {
                this.points(e.amount);
                if(e.detached)this.markUseful(e.attackerId);
                if(e.crossfire)this.action('crossfire',14,1.5,true);
                this.action(e.source === `ranged` ? `ranged` : e.source === `sweep` ? `sweep` : `melee`, 2, 1.2, false);
            }
            else if (e.kind !== `enemy` && e.amount > 0) {
                if(e.kind===`leader`) this.value=Math.max(0,this.value-8);
            }
        });
        bus.on(`enemyDied`, e => { this.points(e.defId === `wolf` ? 160 : 100); this.action(`kill`, 5, .65, false); });
        bus.on(`heal`, e => { if (e.amount > 0 && this.threat(e.x, e.y, 90)) {
            if(e.healerDetached)this.markUseful(e.healerId);
            this.action(`heal`, 5, 2, false); } });
        bus.on(`blocked`, e => { if (e.kind === `front` && e.amount > 0)
            this.action(`block`, 8, 1.5, true);
            else if(e.kind==='bastion'&&e.amount>0){this.markUseful(e.unitId);this.action('block',8,1.5,true);} });
        bus.on('catalyst',e=>{if(e.detached){this.markUseful(e.attackerId);this.markUseful(e.setupId);this.action('combo',9,2,true);}else this.action('combo',4,2,false);});
        bus.on('classSkill',e=>{if(e.hits>=4)this.action('multi',8,1.2,false);});
        bus.on('songUsed',e=>this.markUseful(e.unitId));
        bus.on(`sweepHit`, e => { if (e.count >= 3)
            this.action(`multi`, 8, 1.2, false); });
        bus.on('split', e=>{for(const id of e.unitIds??[])this.deployed.set(id,{eligible:(e.eligibleUnitIds??[]).includes(id),useful:false,credited:false});});
        bus.on('rejoin', e=>{let useful=false;for(const id of e.unitIds??[]){useful ||= !!this.deployed.get(id)?.useful;this.deployed.delete(id);}if(useful&&e.rewardCount>0)this.action('collect',12,2.5,true);});
        bus.on('unitDied',e=>{this.deployed.delete(e.unitId);this.value=Math.max(0,this.value-12);});
        bus.on('unitDown',e=>{this.deployed.delete(e.unitId);this.value=Math.max(0,this.value-6);});
        bus.on('dash', e=>{const near=sim.enemies.list.filter(m=>!m.dead&&Math.hypot(m.x-e.x,m.y-e.y)<=38);this.dashAttempt=near.length?{time:sim.time,targets:near}:null;});
        bus.on(`abilityUseful`, e => { if (e.count > 0)
            this.action(`ability`, 13, Math.max(2, sim.warrior.abilityCooldown - .1), true); });
        bus.on(`unitRevived`, () => this.action(`revive`, 15, 6, true));
    }
    // Tactical ranks: ordinary fighting <= B; unattended combinations <= A.
    // SS/SSS require fresh, successful commands, not empty input or static DPS.
    bindTactical(bus) {
        bus.on('damage', e => {
            if(e.amount<=0)return;
            if(e.kind==='leader'){this.value=Math.max(0,this.value-8);return;}
            if(e.kind!=='enemy')return;
            this.points(e.amount);
            if(e.detached)this.markUseful(e.attackerId);
            if(e.movingCrossfire)this.maneuver('crossfire',12,2.5);
            else if(e.crossfire)this.tacticalCombo('crossfire',12,1.5);
            this.creditFocus(e);
            this.action(e.source==='ranged'?'ranged':e.source==='sweep'?'sweep':'melee',2,1.2,false);
        });
        bus.on('enemyDied',e=>{this.points(e.defId==='wolf'?160:100);this.action('kill',5,.65,false);});
        bus.on('heal',e=>{
            if(e.amount>0&&this.threat(e.x,e.y,90)){
                if(e.healerDetached)this.markUseful(e.healerId);
                this.action('heal',5,2,false);
            }
        });
        bus.on('blocked',e=>{
            if(e.amount>0&&(e.kind==='front'||e.kind==='bastion')){
                if(e.kind==='bastion')this.markUseful(e.unitId);
                this.action('block',7,1.5,false);
            }
        });
        bus.on('catalyst',e=>{
            if(e.detached){this.markUseful(e.attackerId);this.markUseful(e.setupId);}
            this.tacticalCombo('combo',e.detached?12:5,2);
        });
        bus.on('classSkill',e=>{if(e.hits>=4)this.action('multi',8,1.2,false);});
        bus.on('songUsed',e=>this.markUseful(e.unitId));
        bus.on('sweepHit',e=>{if(e.count>=3)this.action('multi',8,1.2,false);});
        bus.on('split',e=>{
            for(const id of e.unitIds??[]){
                const unit=this.sim.squad.aliveUnits().find(u=>u.id===id);
                this.deployed.set(id,{eligible:(e.eligibleUnitIds??[]).includes(id),useful:false,credited:false,startHp:unit?.hp??0});
            }
        });
        bus.on('rejoin',e=>{
            let useful=false,wounded=false;
            for(const id of e.unitIds??[]){
                const d=this.deployed.get(id),u=this.sim.squad.chain.find(u=>u.id===id);
                useful ||= !!d?.useful;
                wounded ||= !!(d&&u&&u.hp>0&&u.hp<=u.maxHp*.35&&u.hp<d.startHp);
                this.deployed.delete(id);
            }
            if(!e.autoRecall&&e.rewardCount>0){
                if(wounded)this.maneuver('evacuate',20,2.5);
                else if(useful)this.maneuver('collect',18,2.5);
            }
        });
        bus.on('unitDied',e=>{this.deployed.delete(e.unitId);this.value=Math.max(0,this.value-12);});
        bus.on('unitDown',e=>{this.deployed.delete(e.unitId);this.value=Math.max(0,this.value-6);});
        bus.on('dash',e=>{
            const near=this.sim.enemies.list.filter(m=>!m.dead&&Math.hypot(m.x-e.x,m.y-e.y)<=38);
            this.dashAttempt=near.length?{time:this.sim.time,targets:near}:null;
        });
        bus.on('selfStun',()=>{this.value=Math.max(0,this.value-14);this.dashAttempt=null;this.lastAction='collision';this.highlightUntil=this.sim.time+1.5;});
        bus.on('abilityUseful',e=>{if(e.count>0)this.maneuver('ability',15,Math.max(2,this.sim.warrior.abilityCooldown-.1));});
        bus.on('unitRevived',()=>this.maneuver('revive',18,6));
    }
    maneuver(kind,amount,cooldown) {
        // Even at the rank ceiling, a new eligible maneuver sustains the trance.
        const before=this.lastByKind.get(kind);
        this.action(kind,amount,cooldown,true);
        if(this.lastByKind.get(kind)!==before){this.lastManeuver=this.sim.time;this.lastUseful=this.sim.time;this.lastAction=kind;this.highlightUntil=this.sim.time+1.5;}
    }
    tacticalCombo(kind,amount,cooldown) {
        this.action(kind,amount,cooldown,false,this.sim.time-this.lastManeuver<=6?79:62);
    }
    creditFocus(e) {
        const focus=this.sim.squad.focus;
        if(!focus||focus.left<=0||e.attackerId==null)return;
        if(this.focusCredit?.order!==focus)this.focusCredit={order:focus,attackers:new Set,credited:false};
        const c=this.focusCredit;
        if(c.credited)return;
        if(focus.target ? e.enemyId!==focus.target.id : Math.hypot(e.x-focus.x,e.y-focus.y)>64)return;
        c.attackers.add(e.attackerId);
        // Two heroes concentrate fire, or a designated single target is actually killed.
        if(c.attackers.size>=2||(focus.target&&e.lethal)){
            c.credited=true;this.maneuver('focus',16,10);
        }
    }
    markUseful(id) { const d=this.deployed.get(id);if(!d)return;d.useful=true;
        if(d.eligible && !d.credited){d.credited=true;if(this.sim.squad.tactical)this.maneuver('split',10,2.5);else this.action('split',10,2.5,true);} }
    threat(x, y, r) { return this.sim.enemies.list.some(m => !m.dead && Math.hypot(m.x - x, m.y - y) <= r); }
    get rank() { for (let i = TRANCE_RANKS.length - 1; i >= 0; i--)
        if (this.value >= TRANCE_RANKS[i].min)
            return TRANCE_RANKS[i]; return TRANCE_RANKS[0]; }
    get tempo() { return TRANCE_TEMPO[this.rank.name]; }
    points(base) { if (Number.isFinite(base) && base > 0)
        this.score += Math.round(base * this.rank.mult); }
    action(kind, amount, cooldown, manual, ceiling = manual ? 100 : 44) {
        const now = this.sim.time, prev = this.lastByKind.get(kind) ?? -100;
        if (now - prev < cooldown)
            return false;
        this.lastByKind.set(kind, now);
        const same = this.recent.filter(a => a.kind === kind && now - a.time < 12).length;
        const diversity = Math.max(.12, 1 / (1 + same * 1.8));
        const limit = ceiling;
        const gain = Math.max(0, Math.min(limit - this.value, amount * diversity));
        if (gain <= .1)
            return false;
        this.value += gain;
        this.peak = Math.max(this.peak, this.value);
        this.lastUseful = now;
        if(!this.sim.squad.tactical||manual||now>=this.highlightUntil)this.lastAction = kind;
        this.recent.push({ kind, time: now });
        this.recent = this.recent.filter(a => now - a.time < 12).slice(-24);
        return true;
    }
    update(dt) {
        if(this.dashAttempt && this.sim.time-this.dashAttempt.time>=this.sim.cfg.dashDuration) {
            const a=this.dashAttempt,h=this.sim.squad.leader;this.dashAttempt=null;
            if(a.targets.some(m=>!m.dead&&Math.hypot(m.x-h.x,m.y-h.y)>65)&&!this.threat(h.x,h.y,38)){if(this.sim.squad.tactical)this.maneuver('dash',8,3);else this.action('dash',8,3,true);}
        }
        if(this.sim.squad.tactical){
            if(!this.sim.squad.focus)this.focusCredit=null;
            const idle=this.sim.time-this.lastUseful>4;
            const stale=this.value>=63&&this.sim.time-this.lastManeuver>6;
            if(idle||stale)this.value=Math.max(0,this.value-dt*(this.value>=63?4:2));
            return;
        }
        if (this.sim.time - this.lastUseful > 4)
            this.value = Math.max(0, this.value - dt * (this.value >= 63 ? 4 : 2));
    }
    snapshot() { return { value: this.value, score: this.score, rank: this.rank.name, multiplier: this.rank.mult, peak: this.peak, lastAction: this.lastAction, tempo: this.tempo }; }
};
