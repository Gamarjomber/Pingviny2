// Locale is selected before game data is initialized, so scene data is always consistent.
var GAME_LANGUAGES = Object.freeze({en:'English',ja:'日本語',be:'Беларуская',pl:'Polski',ru:'Русский',uk:'Українська'});
var LANGUAGE_ORDER = Object.keys(GAME_LANGUAGES);
var LANGUAGE_STORAGE_KEY = 'shadow.language.v1';
var GAME_LANGUAGE = (() => {
    let language = 'en';
    try { language = localStorage.getItem(LANGUAGE_STORAGE_KEY) || 'en'; } catch {}
    try { language = new URLSearchParams(location.search).get('lang') || language; } catch {}
    return LANGUAGE_ORDER.includes(language) ? language : 'en';
})();
var GAME_NUMBER_LOCALE = ({en:'en-US',ja:'ja-JP',be:'be-BY',pl:'pl-PL',ru:'ru-RU',uk:'uk-UA'})[GAME_LANGUAGE];
function formatLocalizedText(text, args) { return text.replace(/\{(\d+)\}/g, (_, index) => String(args[Number(index)] ?? '')); }
function tr(key, ...args) {
    const text = LOCALIZATION_CATALOG[key]?.[LANGUAGE_ORDER.indexOf(GAME_LANGUAGE)] ?? DEBUG_RUSSIAN[key] ?? key;
    return formatLocalizedText(text,args);
}
function debugText(key,...args) { return formatLocalizedText(DEBUG_RUSSIAN[key] ?? LOCALIZATION_CATALOG[key]?.[4] ?? key,args); }
function chooseGameLanguage(language) {
    if(!LANGUAGE_ORDER.includes(language)||language===GAME_LANGUAGE)return;
    try {localStorage.setItem(LANGUAGE_STORAGE_KEY,language);} catch {}
    // Reinitialize read-only localized scene data; preserve all campaign saves and gameplay settings.
    const url=new URL(location.href);
    url.searchParams.set('lang',language);url.searchParams.set('settings','1');
    location.replace(url.href);
}
if(typeof document!=='undefined')document.documentElement.lang=GAME_LANGUAGE;
