/** Rendering overrides are keyed by existing clip IDs. Simulation never reads this profile. */
const animationLabProfile=createLabProfile('animation-presentation','efb.animation-presentation.v1',value=>{
    const clips=labRecord(value.clips)??{}, effects=labRecord(value.effects)??{};
    const clipSettings=entry=>{
        const data=labRecord(entry);if(!data)return null;
        const pair=(value,min,max)=>Array.isArray(value)&&value.length===2&&value.every(x=>typeof x==='number'&&Number.isFinite(x))?
            value.map(x=>clamp(x,min,max)):null;
        return {fps:labNumber(data.fps,0,60,0),pivot:pair(data.pivot,0,1),
            scale:labNumber(data.scale,.25,3,1),attachment:pair(data.attachment,-180,180)};
    };
    const known=(source,registry)=>Object.fromEntries(Object.keys(source).filter(id=>Object.hasOwn(registry,id))
        .map(id=>[id,clipSettings(source[id])]).filter(([,value])=>value!==null));
    return {clips:known(clips,spriteFrames),effects:known(effects,VFX_CLIPS)};
});

function heroPresentationFrame(key,source,count){
    const fps=animationLabProfile.current().clips[key]?.fps;
    if(!fps||count<2)return source;
    const contact=PIXEL_CLIPS[key]?.contact??({
        attack_warrior:3,attack_knight:7,attack_move_knight:5,
    })[key]??(/^(attack|deployed)_/.test(key)?2:null);
    const anchor=Number.isInteger(contact)&&contact>0&&contact<count?contact:null;
    const nominal=key.startsWith('walk_')?10:key.startsWith('pl_')?1000/75:10;
    if(anchor===null)return Math.min(count-1,Math.floor(source*fps/nominal));
    if(source===anchor)return source;
    const start=source<anchor?0:anchor;
    const end=source<anchor?anchor-1:count-1;
    return Math.min(end,start+Math.floor((source-start)*fps/nominal));
}

function vfxPresentationFrame(key,phase,clip,source){
    const fps=animationLabProfile.current().effects[key]?.fps;
    if(!fps||clip.ends.length<2)return source;
    const count=clip.ends.length;
    const peak=clip.ends.findIndex(end=>(clip.peak??0)<end);
    if(source===peak)return source;
    const start=source>peak&&peak>=0?peak+1:0;
    const end=source<peak?peak-1:count-1;
    const phaseStart=start?clip.ends[start-1]:0;
    return Math.min(end,start+Math.max(0,Math.floor((phase-phaseStart)*clip.ms*fps/1000)));
}
