/** @param {unknown} value @returns {Record<string, any> | null} */
function labRecord(value){
    return value!==null&&typeof value==='object'&&!Array.isArray(value)?/** @type {Record<string, any>} */ (value):null;
}
function labNumber(value,min,max,fallback){
    return typeof value==='number'&&Number.isFinite(value)?clamp(value,min,max):fallback;
}
function createLabProfile(kind,key,normalize,legacy=null){
    const read=value=>{
        const record=labRecord(value);
        if(!record)throw new Error('Expected a JSON object');
        if(record.kind===kind&&record.version===1&&labRecord(record.settings))return normalize(record.settings);
        if(legacy?.(record)&&record.kind===undefined&&(record.version===undefined||record.version===1))return normalize(record);
        throw new Error('Unsupported configuration type or version');
    };
    let active=normalize({});
    try{const saved=localStorage.getItem(key);if(saved!==null)active=read(JSON.parse(saved));}catch{}
    return {
        current:()=>active, defaults:()=>normalize({}), read,
        apply:value=>active=normalize(value),
        save:value=>{
            const settings=normalize(value);
            localStorage.setItem(key,JSON.stringify({kind,version:1,settings}));
            active=settings;
        },
        export:value=>({kind,version:1,settings:normalize(value)}),
    };
}
function labAction(parent,label,action){
    const button=document.createElement('button');button.type='button';button.textContent=label;
    button.onclick=action;parent.append(button);return button;
}
function installLabProfileActions(parent,profile,filename,getDraft,setDraft){
    const status=document.createElement('output');status.setAttribute('aria-live','polite');status.className='lab-profile-status';
    const apply=()=>{profile.apply(getDraft());setDraft(profile.current());status.textContent='Applied for this session';};
    labAction(parent,'Apply',apply);
    labAction(parent,'Save',()=>{
        try{profile.save(getDraft());setDraft(profile.current());status.textContent='Saved locally and applied';}
        catch{status.textContent='Local storage unavailable';}
    });
    const file=document.createElement('input');file.type='file';file.accept='.json,application/json';file.hidden=true;
    labAction(parent,'Import',()=>file.click());
    file.onchange=async()=>{
        const selected=file.files?.[0];file.value='';if(!selected)return;
        try{
            if(selected.size>256*1024)throw new Error('Configuration exceeds 256 KB');
            setDraft(profile.read(JSON.parse(await selected.text())));
            status.textContent='Imported for preview · Apply or Save to use in game';
        }catch(error){status.textContent='Import refused · '+error.message;}
    };
    labAction(parent,'Export',()=>{
        const url=URL.createObjectURL(new Blob([JSON.stringify(profile.export(getDraft()),null,2)],{type:'application/json'}));
        const link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
        status.textContent='Draft exported';
    });
    labAction(parent,'Reset',()=>{setDraft(profile.defaults());apply();status.textContent='Defaults applied · Save to keep them';});
    parent.append(file,status);
}
