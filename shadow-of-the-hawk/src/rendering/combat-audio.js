// RC37.61: short layered original procedural cues, no external files or gameplay RNG.
// Each cue is a cached mono waveform; WebAudio only mixes actual simulation events.
var CONTACT_SOUND = Object.freeze({
    knight:[.22,90,45,.72,.18], warrior:[.24,155,65,.66,.26], swordsman:[.15,920,260,.38,.24], rogue:[.095,1350,390,.48,.13],
    archer:[.16,310,125,.22,.30], gunner:[.32,105,38,.88,.31], mage:[.36,420,75,.50,.32], priest:[.35,520,790,.05,.26], bard:[.29,392,587,.03,.24],
    steel:[.14,970,240,.58,.23], flesh:[.13,125,55,.48,.25], wall:[.12,740,165,.69,.20],
    blast:[.40,85,30,.86,.32], heal:[.28,523,784,.035,.22], block:[.17,760,290,.42,.20]
});
function contactSoundSamples(key,rate=24000){
    const [duration,f0,f1,noiseMix,amp]=CONTACT_SOUND[key]??CONTACT_SOUND.flesh;
    const length=Math.ceil(duration*rate),out=new Float32Array(length);
    let seed=key.split('').reduce((a,b)=>Math.imul(a^b.charCodeAt(0),16777619),2166136261),low=0,phase=0;
    const tonal=['priest','bard','heal'].includes(key),metal=['knight','swordsman','steel','block','rogue'].includes(key);
    for(let i=0;i<length;i++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const t=i/rate,p=t/duration,white=seed/2147483648-1;
        low+=(white-low)*(metal?.30:.13);
        const hz=f0+(f1-f0)*Math.pow(p,.55);phase+=2*Math.PI*hz/rate;
        const attack=Math.min(1,t/(tonal?.025:.004)),tail=Math.pow(1-p,tonal?1.7:2.5);
        const overtone=tonal?Math.sin(phase*1.5)*.42:metal?Math.sin(phase*2.71)*.34:Math.sin(phase*2.03)*.16;
        const body=Math.sin(phase)+overtone;
        const grit=metal?(white-low)*.65:low*1.5+white*.18;
        // brief transient plus descending body; no hard discontinuity at start/end.
        const transient=noiseMix*white*Math.exp(-t*115)*.38;
        out[i]=amp*attack*tail*(body*(1-noiseMix*.7)+grit*noiseMix+transient);
    }
    out[0]=0;out[length-1]=0;
    return out;
}
var combatEffectsVolume=.65;
function getCombatEffectsVolume(){try{const v=localStorage.getItem('shadow.contact.volume');if(v!==null&&Number.isFinite(Number(v)))combatEffectsVolume=clamp(Number(v),0,1);}catch{}return combatEffectsVolume;}
function setCombatEffectsVolume(value){combatEffectsVolume=clamp(value,0,1);try{localStorage.setItem('shadow.contact.volume',String(combatEffectsVolume));}catch{}}
function bindCombatAudio(scene,bus){
    const ctx=scene.sound?.context;
    if(!ctx?.createBuffer||!ctx?.createDynamicsCompressor)return;
    const master=ctx.createGain(),limiter=ctx.createDynamicsCompressor(),buffers=new Map(),voices=new Set(),recent=new Map();
    limiter.threshold.value=-16;limiter.knee.value=10;limiter.ratio.value=6;limiter.attack.value=.003;limiter.release.value=.15;
    master.gain.value=getCombatEffectsVolume()*.75;master.connect(limiter);limiter.connect(ctx.destination);
    let closed=false,serial=0;
    const play=(key,e,weight=1)=>{
        if(closed||ctx.state!=='running'||combatEffectsVolume===0||voices.size>=24)return false;
        const camera=scene.cameras.main.worldView,x=e.x,y=e.y;
        if(!Number.isFinite(x)||!Number.isFinite(y))return false;
        const dx=x-camera.centerX,dy=y-camera.centerY;
        const distance=Math.hypot(dx/(camera.width*.5||1),dy/(camera.height*.5||1));
        if(distance>1.6)return false;
        const now=ctx.currentTime,tag=key+':'+Math.floor(x/20)+':'+Math.floor(y/20);
        if((recent.get(tag)??-1)>now-.045)return false;
        if(recent.size>=256)recent.clear();recent.set(tag,now);
        let buffer=buffers.get(key);
        if(!buffer){const pcm=contactSoundSamples(key,ctx.sampleRate);buffer=ctx.createBuffer(1,pcm.length,ctx.sampleRate);buffer.copyToChannel(pcm,0);buffers.set(key,buffer);}
        const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner?.();
        source.buffer=buffer;source.playbackRate.value=1+((++serial%7)-3)*.025;
        master.gain.setTargetAtTime(combatEffectsVolume*.75,now,.025);
        gain.gain.value=weight/(1+distance*.85);source.connect(gain);
        if(pan){pan.pan.value=clamp(dx/(camera.width*.65||1),-.8,.8);gain.connect(pan);pan.connect(master);}else gain.connect(master);
        voices.add(source);source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect();pan?.disconnect();};
        source.start();return true;
    };
    const off=[
        bus.on('attack',e=>play(e.classId??'heal',e,e.kind==='melee'?.52:1)),
        bus.on('sweepHit',e=>play('warrior',e,.9)),
        bus.on('classSkill',e=>play(e.classId,e,.88)),
        bus.on('weaponRelease',e=>play(e.classId,e,1.35)),
        bus.on('damage',e=>{if(e.kind==='enemy'&&['melee','sweep','ranged','classSkill'].includes(e.source))play(['knight','swordsman'].includes(e.classId)?'steel':'flesh',e,e.lethal?.68:.44);else if(e.kind!=='enemy')play('flesh',e,.5);}),
        bus.on('projectileImpact',e=>{if(e.wall)play('wall',e,.65);else if(e.visual==='fire'||e.infused)play('blast',e,.73);}),
        bus.on('meteorImpact',e=>play('blast',e,1.4)),
        bus.on('bossImpact',e=>play(e.kind==='sweep'?'steel':'wall',e,1.1)),
        bus.on('dominoImpact',e=>play(e.kind==='wall'?'wall':e.burning?'blast':'flesh',e,.58)),
        bus.on('blocked',e=>play('block',e,.64)),
        bus.on('abilityStart',e=>{if(e.classId!=='gunner')play(e.classId,e,.64);})
    ];
    const resume=()=>{if(!closed&&ctx.state==='suspended')ctx.resume().catch(()=>{});};
    scene.input.on('pointerdown',resume);scene.input.keyboard?.on('keydown',resume);resume();
    const stop=()=>{for(const voice of voices){try{voice.stop();}catch{}}voices.clear();};
    scene.events.on('pause',stop);scene.events.on('sleep',stop);
    scene.events.once('shutdown',()=>{closed=true;off.forEach(f=>f());stop();scene.input.off('pointerdown',resume);scene.input.keyboard?.off('keydown',resume);scene.events.off('pause',stop);scene.events.off('sleep',stop);master.disconnect();limiter.disconnect();});
    // Diagnostics for the actual audio graph, not just a successful event dispatch.
    scene.combatAudio={stats:()=>({state:ctx.state,voices:voices.size,buffers:buffers.size,serial,closed}),play};
}
