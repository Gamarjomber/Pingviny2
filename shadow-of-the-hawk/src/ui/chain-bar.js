var hexColor = value => `#` + value.toString(16).padStart(6, `0`);
const healthSpriteBounds = {"warrior": [78, 14, 399, 386], "knight": [72, 14, 408, 386], "swordsman": [117, 26, 363, 386], "rogue": [105, 47, 372, 386], "archer": [93, 14, 387, 386], "mage": [90, 32, 390, 386], "priest": [90, 23, 387, 386], "gunner": [57, 20, 423, 386], "bard": [90, 26, 384, 386]};
var ChainBar = class {
    el;
    squad;
    leaderClass;
    lastLayout = '';
    // All cats cut in one action belong to the same visual cohort, even though
    // Scatter keeps their physical groups and pickups independent.
    cohorts = new Map();
    cells = new Map();
    unsubscribe;
    shakeUntil = new Map();
    offDamage;
    offTransfer;
    offHeal;
    constructor(element, squad, leaderClass = 'knight') {
        this.el = element;
        this.squad = squad;
        this.leaderClass = leaderClass;
        this.el.replaceChildren();
        this.el.setAttribute('aria-label', tr("343"));
        for (const classId of Object.keys(healthSpriteBounds)) {
            this.el.style.setProperty(`--hp-mask-${classId}`, `url("${spriteFrames[classId][0]}")`);
        }
        this.offDamage = squad.bus.on('damage', event => {
            if(event.kind === 'leader' || event.kind === 'unit') this.pulse(String(event.kind === 'leader' ? 'leader' : event.unitId),'damage');
        });
        this.offHeal=squad.bus.on('heal',({unitId,amount})=>{
            if(amount>0)efbFeedback(this.cells.get(String(unitId))?.cell.querySelector('.hp-silhouette'),1.27);
        });
        this.offTransfer = squad.bus.on('transfer', event => {
            if(event.kind === 'split' || event.kind === 'rejoin') this.pulse(String(event.unitId),'transfer');
        });
        this.unsubscribe = squad.bus.on('split', event => {
            for (const groupId of event.groupIds ?? [event.groupId])
                this.cohorts.set(groupId, event.groupId);
        });
    }
    pulse(key,kind) {
        const previous=this.shakeUntil.get(key),now=performance.now();
        if(kind==='transfer'&&previous?.kind==='damage'&&previous.until>now)return;
        this.shakeUntil.set(key,{kind,until:now+210});
        const cell=this.cells.get(key)?.cell;
        if(cell)this.animatePulse(cell,kind);
    }
    animatePulse(cell,kind) {
        const icon=cell.querySelector('.hp-silhouette');
        if(!icon)return;
        const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
        for(const animation of icon.getAnimations())animation.cancel();
        if(kind==='damage'){
            icon.animate([
                {filter:'brightness(1.7) saturate(.62)',transform:reduced?'none':'translateX(-1px)'},
                {filter:'brightness(1)',transform:'none'},
            ],{duration:190,easing:'ease-out'});
        }else if(!reduced){
            icon.animate([{transform:'translateY(-2px)'},{transform:'none'}],{duration:160,easing:'ease-out'});
        }
    }
    destroy() {
        this.unsubscribe?.();
        this.offDamage?.();
        this.offTransfer?.();
        this.offHeal?.();
        this.shakeUntil.clear();
        this.cells.clear();
        this.cohorts.clear();
    }
    layout() {
        const {squad} = this;
        const activeGroups = new Set(squad.groups.map(group => group.id));
        for (const id of this.cohorts.keys()) if (!activeGroups.has(id)) this.cohorts.delete(id);
        const detached = new Map();
        for (const group of squad.groups) {
            const cohort = this.cohorts.get(group.id) ?? group.id;
            if (!detached.has(cohort)) detached.set(cohort, []);
            for (const unit of group.units) detached.get(cohort).push({key: String(unit.id), unit, classId: unit.classId, group});
        }
        const fallen = squad.fallen.map(unit => ({key: String(unit.id), unit, classId: unit.classId, fallen: true}));
        const main = [{key:'leader', unit:squad.leader, classId:this.leaderClass, leader:true}, ...squad.chain.map(unit => ({key:String(unit.id), unit, classId:unit.classId}))];
        return [
            ...fallen.map(entry => ({key:`fallen-${entry.key}`, kind:'fallen', entries:[entry]})),
            ...Array.from(detached, ([id,entries]) => ({key:`cut-${id}`,kind:'detached',entries:entries.slice().reverse()})),
            {key:'main',kind:'main',entries:main.reverse()}
        ];
    }
    update() {
        const blocks = this.layout();
        const signature = blocks.map(block => `${block.key}:${block.entries.map(entry => `${entry.key}/${entry.classId}`).join(',')}`).join('|');
        if (signature !== this.lastLayout) {
            this.lastLayout = signature;
            this.cells.clear();
            const fragment = document.createDocumentFragment();
            for (const block of blocks) {
                const element = document.createElement('div');
                element.className = `hp-cohort hp-${block.kind}`;
                element.dataset.cohort = block.key;
                for (const entry of block.entries) element.append(this.createCell(entry));
                fragment.append(element);
            }
            this.el.replaceChildren(fragment);
        }
        // Never rebuild DOM or decode a texture just because HP or a timer changed.
        for (const block of blocks) for (const entry of block.entries) this.updateCell(entry);
    }
    createCell(entry) {
        const classId = healthSpriteBounds[entry.classId] ? entry.classId : 'knight';
        const [left,top,right,bottom] = healthSpriteBounds[classId];
        const width = right-left, height = bottom-top;
        const cell = document.createElement('div');
        cell.className = `hp-cell${entry.leader ? ' hp-leader' : ''}`;
        cell.dataset.unit = entry.key;
        cell.dataset.class = classId;
        cell.style.setProperty('--class-color',hexColor(HERO_CLASSES[classId].color));
        cell.style.setProperty('--shape',`var(--hp-mask-${classId})`);
        cell.style.setProperty('--shape-ratio',String(width/height));
        cell.style.setProperty('--shape-size',`${480/width*100}% ${400/height*100}%`);
        cell.style.setProperty('--shape-pos',`${left/(480-width)*100}% ${top/(400-height)*100}%`);
        cell.innerHTML = '<div class="hp-outline"><div class="hp-silhouette"></div></div><span class="hp-timer"></span><span class="hp-perks"></span><span class="mastery-level" style="position:absolute;left:0;top:0;font:10px monospace;color:#e8cf94;text-shadow:1px 1px #000;pointer-events:none"></span>';
        const timer = /** @type {HTMLElement} */ (cell.querySelector('.hp-timer'));
        this.cells.set(entry.key, {cell,timer,last:'',perks:''});
        const pulse=this.shakeUntil.get(entry.key);
        if(pulse&&pulse.until>performance.now())this.animatePulse(cell,pulse.kind);
        return cell;
    }
    updateCell(entry) {
        const record = this.cells.get(entry.key);
        const {unit,group} = entry;
        const hp = entry.fallen ? 0 : Math.max(0, Math.min(100, unit.hp / Math.max(1,unit.maxHp)*100));
        const pct = Math.round(hp*100)/100;
        const time = entry.fallen ? Math.ceil(unit.downTimeLeft) : group ? (group.pendingJoin ? '↪' : group.transit ? '➜' : this.squad.tactical ? '' : Math.ceil(group.timeLeft)+tr("344")) : '';
        const title = `${entry.leader ? tr("345") : ''}${unit.name ? displayReactionName(unit) + ' · ' : ''}${HERO_CLASSES[entry.classId]?.name ?? entry.classId} ${Math.ceil(unit.hp)}/${unit.maxHp} · ${LT('level',unit.perk?.level??1)}`;
        const learned = entry.fallen ? [] : Object.entries(unit.perk?.ranks??{}).filter(([id,level])=>level>0&&PERK_BY_ID[id]);
        const perkKey = JSON.stringify(learned);
        if(perkKey!==record.perks){
            record.perks=perkKey;
            const tray=record.cell.querySelector('.hp-perks');
            const arc=Math.min(160,(learned.length-1)*24);
            const icons=learned.map(([id,level],index)=>{
                const icon=perkIconElement(id,12) ?? document.createElement('span');
                if(!icon.className)icon.className='hp-perk-mark';
                const angle=(-90-arc/2+(learned.length>1?index*arc/(learned.length-1):0))*Math.PI/180;
                icon.style.setProperty('--perk-x',`${26+35*Math.cos(angle)}px`);
                icon.style.setProperty('--perk-y',`${31+35*Math.sin(angle)}px`);
                const def=PERK_BY_ID[id];
                icon.tabIndex=0;icon.removeAttribute('aria-hidden');
                icon.setAttribute('aria-label',`${perkText(def.name)} · ${level}`);
                efbBindTooltip(icon,()=>efbPerkTooltip(def,level,false));
                icon.dataset.learnedPerk=id;
                return icon;
            });
            tray.replaceChildren(...icons);
        }
        const key = `${pct}|${time}|${title}`;
        if (record.last === key) return;
        record.last = key;
        record.cell.style.setProperty('--hp',`${pct}%`);
        record.cell.dataset.hp = String(pct);
        record.cell.classList.toggle('hp-critical',!entry.fallen&&pct>0&&pct<=25);
        record.cell.title = title;
        record.cell.setAttribute('aria-label',title);
        record.cell.classList.toggle('hp-pending',!!group?.pendingJoin);
        record.timer.textContent = String(time);
        record.cell.querySelector('.mastery-level').textContent=unit.perk&&unit.perk.level>1?LT('level',unit.perk.level):'';
    }
};
