/* ZACKY Appearance V2 — preference only: no DOM rewriting, observer, timer or authentication. */
(function () {
  'use strict';
  const root = document.documentElement;
  const key = 'zackyAppearanceThemeV2';
  const read = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const isEnglish = () => read('preferredLanguage') === 'en';
  const current = () => root.dataset.zackyTheme === 'light' ? 'light' : 'dark';
  function apply(theme, persist=false) {
    if (theme !== 'light' && theme !== 'dark') return;
    const before = root.dataset.zackyTheme;
    root.dataset.zackyTheme = theme;
    if(before!==theme && typeof document.dispatchEvent === "function" && typeof CustomEvent === "function") document.dispatchEvent(new CustomEvent("zackyThemeChanged",{detail:{theme}}));
    if (persist) { try { localStorage.setItem(key,theme); } catch (_) {} }
  }
  function updateLanguage() { root.dataset.zackyLang = isEnglish() ? 'en' : 'es'; }
  apply(read(key) === 'light' ? 'light' : 'dark');
  updateLanguage();
  document.addEventListener('languageChanged',updateLanguage);
  window.addEventListener('storage',e=>{ if(e.key===key)apply(e.newValue==='light'?'light':'dark'); if(e.key==='preferredLanguage')updateLanguage(); });
  function menuMarkup() {
    const english = isEnglish(), active = current();
    return '<div class="zacky-appearance-options" role="group" aria-label="'+(english?'Appearance':'Apariencia')+'">'+
      '<span class="zacky-appearance-label">'+(english?'Appearance':'Apariencia')+'</span>'+
      ['light','dark'].map(theme=>'<button type="button" class="zacky-theme-choice" data-zacky-theme-select="'+theme+'" aria-pressed="'+(active===theme)+'">'+(theme==='light'?(english?'Light theme':'Tema claro'):(english?'Dark theme':'Tema oscuro'))+'</button>').join('')+'</div>';
  }
  document.addEventListener('click', e => {
    const button=e.target.closest?.('#configMenu button[data-zacky-theme-select]');
    if (!button) return;
    apply(button.dataset.zackyThemeSelect,true);
    for(const choice of button.parentElement.querySelectorAll('button[data-zacky-theme-select]'))
      choice.setAttribute('aria-pressed',String(choice.dataset.zackyThemeSelect===current()));
  });
  window.ZackyAppearance = Object.freeze({menuMarkup});
})();
