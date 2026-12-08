// Presentation shared by the squad, loot screen, collection and combat HUD.
const EFB_STAT_ICON = {
    hp:'@@EFB_UI:ui/p_i_hp.png@@', attack:'@@EFB_UI:ui/p_i_dmg.png@@', damage:'@@EFB_UI:ui/p_i_dmg.png@@',
    defence:'@@EFB_UI:ui/p_i_def.png@@', healing:'@@EFB_UI:ui/p_i_hp.png@@', attackSpeed:'@@EFB_UI:ui/p_i_spd.png@@',
    critChance:'@@EFB_UI:ui/p_i_crit.png@@', critDamage:'@@EFB_UI:ui/p_i_crit.png@@'
};
// Add approved per-item artwork here. The approved attribute icon is the fallback.
/** @type {Record<string,string>} */
const EFB_ITEM_ART = {};
function efbItemArt(base) {
    const icon=document.createElement('img');
    icon.className='efb-item-art';icon.alt='';icon.draggable=false;
    icon.src=EFB_ITEM_ART[base]??EFB_STAT_ICON[lootBase(base)?.stat]??EFB_STAT_ICON.defence;
    return icon;
}
const efbCardText = {
    all:['All','すべて','Усе','Wszystkie','Все','Усі'],
    learned:['Learned','習得済み','Вывучана','Poznano','Изучено','Вивчено'],
    available:['Available','習得可能','Даступна','Dostępne','Доступно','Доступно'],
    next:['Next rank','次のランク','Наступны ранг','Następna ranga','Следующий ранг','Наступний ранг'],
    now:['Current','現在','Зараз','Obecne','Сейчас','Зараз'],
    gear:['Gear','装備','Рэчы','Sprzęt','Предметы','Речі'],
    level:['Next level','次のレベル','Наступны ўзровень','Następny poziom','След. уровень','Наступний рівень'],
    improve:['Improve','強化','Палепшыць','Ulepsz','Улучшить','Поліпшити'],
    primary:['Primary stat','主能力値','Асноўны параметр','Główna cecha','Основной параметр','Основний параметр'],
    variable:['Values depend on level and rarity','値はレベルとレア度によって変化','Значэнні залежаць ад узроўню і рэдкасці','Wartości zależą od poziomu i rzadkości','Значения зависят от уровня и редкости','Значення залежать від рівня та рідкісності'],
    pp:[' pp',' pp',' п.п.',' p.p.',' п.п.',' в.п.'],
};
function efbCardLabel(key){return efbCardText[key][LANGUAGE_ORDER.indexOf(GAME_LANGUAGE)];}
function efbStatBonus(k,v){
    if(!v)return '—';
    const suffix=LOOT_STAT_PCT[k]?'%':['critChance','critDamage','defence'].includes(k)?efbCardLabel('pp'):'';
    return (v<0?'−':'+')+Number(Math.abs(v).toFixed(1)).toLocaleString(GAME_NUMBER_LOCALE)+suffix;
}
function efbRankPips(rank,max,next=false){
    const row=lootEl('span','efb-rank-pips');
    row.setAttribute('aria-label',`${perkUi('rank')} ${rank} / ${max}`);
    for(let i=0;i<max;i++)row.append(lootEl('i',i<rank?'filled':i===rank&&next?'next':''));
    return row;
}
function efbPerkDescription(def,rank,nextRank=rank){
    const paragraph=lootEl('p','efb-perk-current');
    const value=(key,level)=>{
        const values=def[key];
        const entry=values?.[Math.min(level,values.length)-1]??'';
        return typeof entry==='number'?entry.toLocaleString(GAME_NUMBER_LOCALE):String(entry);
    };
    for(const part of perkText(def.desc).split(/(\{[nrk]\})/)){
        if(!/^\{[nrk]\}$/.test(part)){paragraph.append(part);continue;}
        const current=value(part[1],rank),next=value(part[1],nextRank);
        if(current===next){paragraph.append(current);continue;}
        const change=lootEl('span','efb-perk-delta');
        change.append(lootEl('span','m',current),' → ',lootEl('strong','',next));
        paragraph.append(change);
    }
    return paragraph;
}
function efbPerkDetails(def,rank,available,includeTags=false,previousRank=null){
    const detail=lootEl('div','efb-perk-copy');
    const header=lootEl('div','efb-perk-meta');
    const next=available&&rank<def.max;
    const rankText=previousRank===null?`${rank} / ${def.max}`:`${previousRank} → ${rank} / ${def.max}`;
    header.append(lootEl('span','efb-card-tag',perkUi(def.kind)),lootEl('span',rank?'ok':'m',efbCardLabel(rank?'learned':'available')),efbRankPips(rank,def.max,next),lootEl('span',previousRank===null?'m':'efb-growth-level',rankText));
    if(rank&&next)header.append(lootEl('span','ok',`${efbCardLabel('next')} · ${rank+1}`));
    detail.append(header);
    if(includeTags&&def.tags.length){
        const tags=lootEl('div','efb-perk-tags');
        for(const tag of def.tags)tags.append(lootEl('span','efb-card-tag',perkText(PERK_TAGS[tag])));
        detail.append(tags);
    }
    detail.append(efbPerkDescription(def,previousRank||rank||1,next?rank+1:rank||1));
    if(def.cost)detail.append(lootEl('small','m',`${perkUi('cost')}: ${perkText(def.cost)}`));
    return detail;
}
let efbTooltip = null;
function efbHideTooltip(owner=null){
    if(!efbTooltip || (owner && efbTooltip.owner!==owner))return;
    const {node, owner:anchor, events}=efbTooltip;
    events.abort();
    anchor.removeAttribute('aria-describedby');
    node.remove();
    efbTooltip=null;
}
function efbBindTooltip(owner,build){
    const show=()=>{
        if(efbTooltip?.owner===owner)return;
        efbHideTooltip();
        const node=build(),events=new AbortController();
        const {signal}=events;
        node.id='efb-tooltip';node.classList.add('efb-tooltip');node.setAttribute('role','tooltip');
        owner.setAttribute('aria-describedby',node.id);document.body.append(node);
        efbTooltip={owner,node,events};
        const position=()=>{
            if(!owner.isConnected){efbHideTooltip(owner);return;}
            const rect=owner.getBoundingClientRect(),width=node.offsetWidth,height=node.offsetHeight,margin=10,gap=12;
            const x=clamp(rect.left+(rect.width-width)/2,margin,innerWidth-width-margin);
            const y=clamp(rect.top+(rect.height-height)/2,margin,innerHeight-height-margin);
            const placements=[
                [rect.right+gap,y],
                [rect.left-width-gap,y],
                [x,rect.bottom+gap],
                [x,rect.top-height-gap],
            ];
            const [tx,ty]=placements.find(([left,top])=>left>=margin&&top>=margin&&
                left+width<=innerWidth-margin&&top+height<=innerHeight-margin)
                ?? [x,clamp(rect.bottom+gap,margin,innerHeight-height-margin)];
            node.style.left=tx+'px';
            node.style.top=ty+'px';
        };
        position();
        window.addEventListener('resize',position,{signal});
        document.addEventListener('scroll',()=>efbHideTooltip(owner),{capture:true,signal});
        document.addEventListener('keydown',e=>{if(e.key==='Escape')efbHideTooltip(owner);},{capture:true,signal});
    };
    owner.addEventListener('mouseenter',show);
    owner.addEventListener('mouseleave',()=>{if(document.activeElement!==owner)efbHideTooltip(owner);});
    owner.addEventListener('blur',()=>efbHideTooltip(owner));
    owner.addEventListener('focus',show);
}
function efbPerkTooltip(def,rank,available){
    const tip=lootEl('div','efb-perk-tooltip');
    const head=lootEl('div','efb-perk-tooltip-head');
    const icon=perkIconElement(def.id,58);if(icon)head.append(icon);
    head.append(lootEl('strong','',perkText(def.name)));tip.append(head,efbPerkDetails(def,rank,available,true));return tip;
}

function efbCatalogStats(base){
    const info=lootBase(base),box=lootEl('div','efb-catalog-properties');
    box.append(lootEl('strong','',efbCardLabel('primary')),lootEl('span','',LT('stat.'+info.stat)));
    const tiers=info.grey?['common']:info.art?lootArtTiers(base):LOOT_TIERS.slice(1);
    box.append(lootEl('small','',LT('level',1)));
    for(const tier of tiers){
        const row=lootEl('div','efb-catalog-tier');
        const name=lootEl('span','',LT('tier.'+tier));name.style.color=LOOT_TIER_COLOR[tier];
        const value=lootRound(LOOT_STAT_STEP[info.stat]*LOOT_TIER_POWER[tier]*lootLevelScale(1));
        row.append(name,lootEl('strong','',efbStatBonus(info.stat,value)));box.append(row);
    }
    if(!info.grey)box.append(lootEl('small','m',efbCardLabel('variable')));
    return box;
}
