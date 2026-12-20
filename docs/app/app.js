/* Girlfriend Automate - Reply Studio UI. No third-party scripts; keys stay on the device. */
(function () {
  'use strict';
  var GA = window.GA;
  var REL = 'https://github.com/musman550/girlfriend-automate/releases/latest/download/';
  var KEY_SETTINGS = 'ga.v1.settings', KEY_HISTORY = 'ga.v1.history', KEY_SESSION = 'ga.v1.keys';

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---------- i18n ---------- */
  var I18N = {
    en: {
      customLabel: 'Custom or local model (OpenAI-compatible: OpenRouter, Ollama, LM Studio)', customPreset: 'Preset',
      customUrlLabel: 'Endpoint URL (base, ending in /v1)', customKeyLabel: 'API key (leave empty for local models)',
      customNote: 'Local models keep every message on your computer. Ollama needs OLLAMA_ORIGINS to allow this site; Safari blocks http://localhost, use Chrome, Edge, Firefox or the desktop app.',
      importLabel: 'Import a WhatsApp chat export (.txt) to copy your real style', importMe: 'Which name is you?',
      importApply: 'Use this chat', clearSamples: 'Clear style examples',
      importPrivacy: 'The file is read on your device. Only the last lines and a few of your own short messages are sent to the AI when you generate replies.',
      importFail: 'Could not find messages in that file. Use WhatsApp, Export chat, Without media.', importDone: 'Chat imported', samplesNone: 'No style examples yet.', samplesCount: 'style examples saved: ',
      updateReady: 'A new version is ready.', reload: 'Reload', profileLabel: 'Profile (per person)',
      profileSaveAs: 'Save current choices as', save: 'Save', profileNotes: 'Notes for this person (optional)',
      deleteProfile: 'Delete profile', regenerate: 'Regenerate', share: 'Share', noProfile: 'No profile',
      profileSaved: 'Profile saved', profileDeleted: 'Profile deleted', needProfileName: 'Type a name for the profile first.',
      tabStudio: 'Studio', tabSettings: 'Settings', tabHistory: 'History', tabInstall: 'Get the app', tabHelp: 'Help',
      studioTitle: 'Reply Studio', studioLead: 'Paste the message you received. Get short reply drafts in your style. You choose what to send.',
      noKeyBanner: 'Add your free Groq or Gemini API key first.', openSettings: 'Open Settings',
      incomingLabel: 'Their message', incomingPh: 'e.g. Kahan ho? Reply nahi kar rahe',
      urgentWarn: 'This looks urgent. Please reply yourself.',
      chatLabel: 'Recent chat (optional, helps copy your style)', chatPh: 'Me: kya kar rahe ho?\nThem: bas ghar pe hun',
      toneLabel: 'Tone', langLabel: 'Reply language', countLabel: 'Options', generate: 'Generate replies',
      labelNote: 'Every draft starts with your AI intro. This is always on, so the other person knows an AI helped.',
      settingsTitle: 'Settings', settingsLead: 'Your keys stay in this browser. They are sent only to the AI provider you choose.',
      aiEngine: 'AI engine', modelLabel: 'Model (for the selected engine)', liveModels: 'Live models', testApi: 'Test connection',
      fallbackLabel: 'If one engine fails, try the other (needs both keys)',
      rememberLabel: 'Remember keys on this device (otherwise only until you close the tab)',
      styleTitle: 'Your style', nameLabel: 'Your name', introLabel: 'Intro for every reply (write anything; use {NAME} for your name)',
      introPreview: 'Preview:', introRule: 'If your intro does not contain the word AI, "(AI)" is added automatically.',
      notesLabel: 'Extra style notes (optional)', urgentLabel: 'Urgent words (the app will warn you to reply yourself)',
      dataTitle: 'Your data', exportSettings: 'Export settings (no keys)', clearKeys: 'Clear API keys', eraseAll: 'Erase everything',
      historyTitle: 'History', historyLead: 'Saved only on this device.', exportHistory: 'Export', clearHistory: 'Clear history',
      installTitle: 'Get the app on every device', installLead: 'Same assistant, everywhere. Pick your device.',
      pAndroid: 'Native app that can auto-reply to SMS in the background.',
      pIos: 'Install this web app: tap Share, then Add to Home Screen. Apple does not allow background SMS apps, so on iPhone you copy or send drafts yourself.',
      howIos: 'How to install', pWin: 'Installer for Windows 10 and 11.', pMac: 'Universal app for Apple Silicon and Intel. First time: right-click, Open.',
      pLinux: 'AppImage: make it executable and run it.', pWeb: 'Install this page as an app (Chrome, Edge, Safari) or just keep using it here.',
      installNow: 'Install now', iosSteps: 'iPhone: open this page in Safari, tap the Share icon, choose "Add to Home Screen", then Add.',
      helpTitle: 'Help',
      needMsg: 'Paste the message first.', thinking: 'Writing replies...', done: 'Done. Edit if you like, then copy or send.',
      copy: 'Copy', sms: 'SMS', wa: 'WhatsApp', copied: 'Copied', modelSwitched: 'Model was retired. Switched to ',
      noHistory: 'Nothing here yet.', confirmErase: 'Erase all settings, keys and history on this device?',
      keysCleared: 'API keys cleared.', testOk: 'Works. Model: ', loadingModels: 'Loading models...', pickModel: 'Pick a model...',
      installed: 'Installed', installReady: 'Ready to install', notAvail: 'Use your browser menu to install',
      themeAuto: 'Auto', themeLight: 'Light', themeDark: 'Dark', show: 'Show', hide: 'Hide', segs: 'SMS parts'
    },
    ru: {
      customLabel: 'Custom ya local model (OpenAI-compatible: OpenRouter, Ollama, LM Studio)', customPreset: 'Preset',
      customUrlLabel: 'Endpoint URL (base, /v1 par khatam)', customKeyLabel: 'API key (local models ke liye khaali chhor dein)',
      customNote: 'Local model mein har message aap ke computer par rehta hai. Ollama ko is site ke liye OLLAMA_ORIGINS chahiye; Safari http://localhost block karta hai, Chrome, Edge, Firefox ya desktop app use karein.',
      importLabel: 'WhatsApp chat export (.txt) import karein taake aap ki asli style copy ho', importMe: 'In mein se aap kaun hain?',
      importApply: 'Yeh chat use karein', clearSamples: 'Style examples saaf karein',
      importPrivacy: 'File sirf aap ke device par parhi jati hai. Reply banate waqt sirf aakhri kuch lines aur aap ke chhote messages AI ko jate hain.',
      importFail: 'File mein messages nahi mile. WhatsApp mein Export chat, Without media chunein.', importDone: 'Chat import ho gayi', samplesNone: 'Abhi style examples nahi hain.', samplesCount: 'style examples save hain: ',
      updateReady: 'Naya version tayyar hai.', reload: 'Reload', profileLabel: 'Profile (har shakhs ke liye)',
      profileSaveAs: 'Maujooda choices is naam se save karein', save: 'Save', profileNotes: 'Is shakhs ke liye notes (optional)',
      deleteProfile: 'Profile delete karein', regenerate: 'Dobara banayein', share: 'Share', noProfile: 'Koi profile nahi',
      profileSaved: 'Profile save ho gaya', profileDeleted: 'Profile delete ho gaya', needProfileName: 'Pehle profile ka naam likhein.',
      tabStudio: 'Studio', tabSettings: 'Settings', tabHistory: 'History', tabInstall: 'App lein', tabHelp: 'Madad',
      studioTitle: 'Reply Studio', studioLead: 'Jo message aaya wo paste karein. Aap ki style mein chhote reply drafts milenge. Bhejna aap ki marzi.',
      noKeyBanner: 'Pehle free Groq ya Gemini API key daalein.', openSettings: 'Settings kholein',
      incomingLabel: 'Unka message', incomingPh: 'jaise: Kahan ho? Reply nahi kar rahe',
      urgentWarn: 'Yeh urgent lagta hai. Khud reply karein.',
      chatLabel: 'Purani chat (optional, aap ki style samajhne ke liye)', chatPh: 'Me: kya kar rahe ho?\nThem: bas ghar pe hun',
      toneLabel: 'Tone', langLabel: 'Reply ki zaban', countLabel: 'Options', generate: 'Reply banayein',
      labelNote: 'Har draft aap ke AI intro se shuru hota hai. Yeh hamesha ON rehta hai, taake samne wale ko pata ho ke AI ne madad ki.',
      settingsTitle: 'Settings', settingsLead: 'Aap ki keys isi browser mein rehti hain. Sirf aap ke chune hue AI provider ko jati hain.',
      aiEngine: 'AI engine', modelLabel: 'Model (chune hue engine ka)', liveModels: 'Live models', testApi: 'Connection test',
      fallbackLabel: 'Ek engine fail ho to doosra try karein (dono keys chahiye)',
      rememberLabel: 'Keys is device par yaad rakhein (warna tab band hone tak)',
      styleTitle: 'Aap ki style', nameLabel: 'Aap ka naam', introLabel: 'Har reply ka intro (jo marzi likhein; {NAME} = aap ka naam)',
      introPreview: 'Preview:', introRule: 'Intro mein AI lafz na ho to "(AI)" khud lag jata hai.',
      notesLabel: 'Extra style notes (optional)', urgentLabel: 'Urgent words (inpar app aap ko khud reply karne ko kahegi)',
      dataTitle: 'Aap ka data', exportSettings: 'Settings export (keys ke baghair)', clearKeys: 'API keys saaf karein', eraseAll: 'Sab kuch erase karein',
      historyTitle: 'History', historyLead: 'Sirf is device par save hai.', exportHistory: 'Export', clearHistory: 'History saaf karein',
      installTitle: 'Har device par app lein', installLead: 'Wohi assistant, har jagah. Apna device chunein.',
      pAndroid: 'Native app jo background mein SMS ka auto-reply kar sakti hai.',
      pIos: 'Yeh web app install karein: Share dabayein, phir Add to Home Screen. Apple background SMS apps allow nahi karta, to iPhone par draft aap khud copy ya send karte hain.',
      howIos: 'Install kaise karein', pWin: 'Windows 10 aur 11 ka installer.', pMac: 'Apple Silicon aur Intel dono ke liye. Pehli baar: right-click, Open.',
      pLinux: 'AppImage: executable bana kar chalayein.', pWeb: 'Is page ko app bana lein (Chrome, Edge, Safari) ya yahin use karte rahein.',
      installNow: 'Abhi install karein', iosSteps: 'iPhone: is page ko Safari mein kholein, Share icon dabayein, "Add to Home Screen" chunein, phir Add.',
      helpTitle: 'Madad',
      needMsg: 'Pehle message paste karein.', thinking: 'Reply likh raha hun...', done: 'Ho gaya. Chahein to edit karein, phir copy ya send.',
      copy: 'Copy', sms: 'SMS', wa: 'WhatsApp', copied: 'Copy ho gaya', modelSwitched: 'Model band ho chuka tha. Naya model: ',
      noHistory: 'Abhi kuch nahi.', confirmErase: 'Is device se saari settings, keys aur history erase karein?',
      keysCleared: 'API keys saaf ho gayin.', testOk: 'Theek chal raha hai. Model: ', loadingModels: 'Models la raha hun...', pickModel: 'Model chunein...',
      installed: 'Installed', installReady: 'Install ke liye tayyar', notAvail: 'Browser menu se install karein',
      themeAuto: 'Auto', themeLight: 'Light', themeDark: 'Dark', show: 'Show', hide: 'Hide', segs: 'SMS parts'
    }
  };
  var state = load();
  var lang = state.uiLang === 'ru' ? 'ru' : 'en';
  function t(k) { return (I18N[lang] && I18N[lang][k]) || I18N.en[k] || k; }

  /* ---------- storage (never throws) ---------- */
  function load() {
    var s = {}, k = {};
    try { s = JSON.parse(localStorage.getItem(KEY_SETTINGS) || '{}') || {}; } catch (e) { s = {}; }
    try { k = JSON.parse(sessionStorage.getItem(KEY_SESSION) || '{}') || {}; } catch (e) { k = {}; }
    return Object.assign({}, GA.DEFAULT_SETTINGS, s, k);
  }
  function save() {
    var copy = Object.assign({}, state), keys = { groqKey: copy.groqKey, geminiKey: copy.geminiKey };
    try {
      if (state.remember) {
        localStorage.setItem(KEY_SETTINGS, JSON.stringify(copy));
        sessionStorage.removeItem(KEY_SESSION);
      } else {
        delete copy.groqKey; delete copy.geminiKey;
        localStorage.setItem(KEY_SETTINGS, JSON.stringify(copy));
        sessionStorage.setItem(KEY_SESSION, JSON.stringify(keys));
      }
    } catch (e) { /* storage blocked: app still works for this session */ }
  }
  function getHistory() { try { return JSON.parse(localStorage.getItem(KEY_HISTORY) || '[]') || []; } catch (e) { return []; } }
  function addHistory(entry) {
    var h = getHistory(); h.unshift(entry);
    try { localStorage.setItem(KEY_HISTORY, JSON.stringify(h.slice(0, 100))); } catch (e) { /* ignore */ }
  }

  /* ---------- helpers ---------- */
  function apiFetch(url, init) {
    if (window.desktopFetch) {
      return window.desktopFetch(url, init).then(function (r) {
        return new Response(r.body, { status: r.status, headers: { 'content-type': 'application/json' } });
      });
    }
    return fetch(url, init);
  }
  var toastTimer;
  function toast(msg) {
    var el = $('#toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }
  function setStatus(el, msg, cls) { el.textContent = msg || ''; el.className = 'status' + (cls ? ' ' + cls : ''); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function download(name, text) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? res() : rej(new Error('copy')); } catch (e) { rej(e); } ta.remove();
    });
  }

  /* ---------- i18n / theme ---------- */
  function applyI18n() {
    $$('[data-i18n]').forEach(function (e) { e.textContent = t(e.getAttribute('data-i18n')); });
    $$('[data-i18n-ph]').forEach(function (e) { e.placeholder = t(e.getAttribute('data-i18n-ph')); });
    document.documentElement.lang = lang === 'ru' ? 'ur-Latn' : 'en';
    $('#langBtn').textContent = lang === 'ru' ? 'RU' : 'EN';
    $('#langBtn').setAttribute('aria-label', $('#langBtn').textContent + ' - change language');
    fillSelects(); refreshProfiles($('#profile').value); updateSamplesInfo(); applyTheme(); renderHistory(); updatePlatforms();
  }
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    $('#themeBtn').textContent = t(state.theme === 'light' ? 'themeLight' : state.theme === 'dark' ? 'themeDark' : 'themeAuto');
    $('#themeBtn').setAttribute('aria-label', $('#themeBtn').textContent + ' - change theme');
  }
  var TONE_LABEL = { warm: 'Warm', short: 'Short', playful: 'Playful', apologetic: 'Apologetic', motivational: 'Motivational', professional: 'Professional' };
  var LANG_LABEL = { roman_urdu: 'Roman Urdu', english: 'English', hinglish: 'Hinglish', urdu_script: 'اردو', match: 'Match my chat' };
  function fillSelects() {
    var tone = $('#tone'), lg = $('#language');
    var curT = state.tone, curL = state.language;
    tone.textContent = ''; lg.textContent = '';
    Object.keys(GA.TONES).forEach(function (k) { var o = el('option', '', TONE_LABEL[k] || k); o.value = k; tone.appendChild(o); });
    Object.keys(GA.LANGS).forEach(function (k) { var o = el('option', '', LANG_LABEL[k] || k); o.value = k; lg.appendChild(o); });
    tone.value = curT; lg.value = curL; $('#count').value = String(state.count);
  }

  /* ---------- tabs ---------- */
  function showTab(name) {
    if (!$('#panel-' + name)) name = 'studio';
    $$('.panel').forEach(function (p) { p.classList.toggle('active', p.id === 'panel-' + name); });
    $$('.tab').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-tab') === name)); });
    if (location.hash !== '#' + name) { try { history.replaceState(null, '', '#' + name); } catch (e) { /* file:// */ } }
    window.scrollTo(0, 0);
  }

  /* ---------- settings binding ---------- */
  function modelKeyFor(p) { return p === 'gemini' ? 'geminiModel' : p === 'custom' ? 'customModel' : 'groqModel'; }
  function currentModelKey() { return modelKeyFor(state.provider); }
  function updateIntroPreview() { $('#introPreview').textContent = GA.effectiveIntro(state.intro, state.ownerName); }
  function updateNoKey() {
    var has = (state.groqKey || '').trim() || (state.geminiKey || '').trim() || GA.validBase(state.customUrl);
    $('#noKey').hidden = !!has;
  }
  function bindText(id, key, after) {
    var e = $('#' + id); e.value = state[key] == null ? '' : state[key];
    e.addEventListener('input', function () { state[key] = e.value; save(); if (after) after(); });
  }
  function initSettings() {
    bindText('groqKey', 'groqKey', updateNoKey); bindText('geminiKey', 'geminiKey', updateNoKey);
    bindText('customUrl', 'customUrl', updateNoKey); bindText('customKey', 'customKey');
    $('#customPreset').addEventListener('change', function () {
      var v = $('#customPreset').value; if (!v) return;
      state.customUrl = v; $('#customUrl').value = v; save(); updateNoKey();
    });
    bindText('ownerName', 'ownerName', updateIntroPreview); bindText('intro', 'intro', updateIntroPreview);
    bindText('notes', 'notes'); bindText('urgentWords', 'urgentWords');
    var model = $('#model'); model.value = state[currentModelKey()];
    model.addEventListener('input', function () { state[currentModelKey()] = model.value.trim(); save(); });
    $$('input[name=provider]').forEach(function (r) {
      r.checked = r.value === state.provider;
      r.addEventListener('change', function () { if (r.checked) { state.provider = r.value; save(); model.value = state[currentModelKey()]; } });
    });
    [['fallback', 'fallback'], ['remember', 'remember']].forEach(function (p) {
      var c = $('#' + p[0]); c.checked = !!state[p[1]];
      c.addEventListener('change', function () { state[p[1]] = c.checked; save(); });
    });
    $$('.vis').forEach(function (b) {
      b.textContent = t('show');
      b.addEventListener('click', function () {
        var i = $('#' + b.getAttribute('data-for')), hide = i.type === 'password';
        i.type = hide ? 'text' : 'password'; b.textContent = t(hide ? 'hide' : 'show');
      });
    });
    $('#modelsBtn').addEventListener('click', onModels);
    $('#testBtn').addEventListener('click', onTest);
    $('#clearKeysBtn').addEventListener('click', function () {
      state.groqKey = ''; state.geminiKey = ''; $('#groqKey').value = ''; $('#geminiKey').value = '';
      save(); updateNoKey(); toast(t('keysCleared'));
    });
    $('#eraseBtn').addEventListener('click', function () {
      if (!window.confirm(t('confirmErase'))) return;
      try { localStorage.removeItem(KEY_SETTINGS); localStorage.removeItem(KEY_HISTORY); sessionStorage.removeItem(KEY_SESSION); } catch (e) { /* ignore */ }
      location.reload();
    });
    $('#exportSettingsBtn').addEventListener('click', function () {
      var c = Object.assign({}, state); delete c.groqKey; delete c.geminiKey;
      download('girlfriend-automate-settings.json', JSON.stringify(c, null, 2));
    });
    updateIntroPreview(); updateNoKey();
  }
  async function onModels() {
    var s = $('#settingsStatus'), p = state.provider;
    setStatus(s, t('loadingModels'));
    try {
      var list = await GA.listModels(p, state, apiFetch);
      var wrap = $('#modelListWrap'); wrap.textContent = '';
      var sel = el('select'); sel.setAttribute('aria-label', t('pickModel'));
      var first = el('option', '', t('pickModel')); first.value = ''; sel.appendChild(first);
      list.forEach(function (m) { var o = el('option', '', m); o.value = m; sel.appendChild(o); });
      sel.addEventListener('change', function () {
        if (!sel.value) return;
        state[currentModelKey()] = sel.value; $('#model').value = sel.value; save();
      });
      wrap.appendChild(sel); setStatus(s, '');
    } catch (e) { setStatus(s, GA.friendlyError(e, lang), 'err'); }
  }
  async function onTest() {
    var s = $('#settingsStatus'); setStatus(s, t('thinking'));
    try {
      var out = await GA.generate(state, '', 'Hi, kya haal hai?', { count: 1 }, apiFetch);
      applyModelSwitch(out);
      setStatus(s, t('testOk') + out.model + ' (' + out.provider + ')', 'ok');
    } catch (e) { setStatus(s, GA.friendlyError(e, lang), 'err'); }
  }
  function applyModelSwitch(out) {
    if (!out || !out.modelChanged) return;
    state[modelKeyFor(out.provider)] = out.modelChanged; save();
    if (out.provider === state.provider) $('#model').value = out.modelChanged;
    toast(t('modelSwitched') + out.modelChanged);
  }

  /* ---------- profiles ---------- */
  function refreshProfiles(selected) {
    var sel = $('#profile'); sel.textContent = '';
    var none = el('option', '', t('noProfile')); none.value = ''; sel.appendChild(none);
    (state.profiles || []).forEach(function (p) { var o = el('option', '', p.name); o.value = p.name; sel.appendChild(o); });
    sel.value = selected || ''; $('#delProfile').hidden = !sel.value;
  }
  function currentProfile() {
    var n = $('#profile').value;
    return (state.profiles || []).filter(function (p) { return p.name === n; })[0] || null;
  }
  function onProfileChange() {
    var p = currentProfile(); $('#delProfile').hidden = !p;
    if (p) { $('#tone').value = p.tone; $('#language').value = p.language; $('#profileNotes').value = p.notes || ''; readStudio(); }
    else $('#profileNotes').value = '';
    updateSamplesInfo();
  }
  function onSaveProfile() {
    var name = $('#profileName').value.trim();
    if (!name) { toast(t('needProfileName')); return; }
    readStudio();
    var p = { name: name, tone: state.tone, language: state.language, notes: $('#profileNotes').value.trim(), samples: effectiveSamples() };
    state.profiles = (state.profiles || []).filter(function (x) { return x.name !== name; }).concat([p]).slice(-30);
    save(); refreshProfiles(name); $('#profileName').value = ''; toast(t('profileSaved'));
  }
  function onDeleteProfile() {
    var p = currentProfile(); if (!p) return;
    state.profiles = (state.profiles || []).filter(function (x) { return x.name !== p.name; });
    save(); refreshProfiles(''); $('#profileNotes').value = ''; toast(t('profileDeleted'));
  }
  function autosize(ta) {
    // rows-based (no inline styles, so a strict Content-Security-Policy works in every browser)
    var per = Math.max(20, Math.floor((ta.clientWidth || 320) / 8));
    var lines = ta.value.split('\n').reduce(function (n, l) { return n + Math.max(1, Math.ceil(l.length / per)); }, 0);
    ta.rows = Math.min(10, Math.max(2, lines));
  }

  /* ---------- chat import ---------- */
  var imported = null;
  function effectiveSamples() {
    var p = currentProfile();
    return p && p.samples && p.samples.length ? p.samples : (state.samples || []);
  }
  function updateSamplesInfo() {
    var n = effectiveSamples().length;
    $('#samplesInfo').textContent = n ? t('samplesCount') + n : t('samplesNone');
    $('#clearSamples').hidden = !n;
  }
  function onImportFile() {
    var f = $('#importFile').files && $('#importFile').files[0];
    $('#importPick').hidden = true; imported = null;
    if (!f) return;
    if (f.size > 8 * 1024 * 1024) { toast(t('importFail')); return; }
    var fr = new FileReader();
    fr.onload = function () {
      var r = GA.parseChatExport(String(fr.result || ''));
      if (r.messages.length < 2 || !r.speakers.length) { toast(t('importFail')); return; }
      imported = r;
      var sel = $('#importMe'); sel.textContent = '';
      r.speakers.slice(0, 8).forEach(function (sp) { var o = el('option', '', sp.name + ' (' + sp.count + ')'); o.value = sp.name; sel.appendChild(o); });
      $('#importPick').hidden = false;
    };
    fr.onerror = function () { toast(t('importFail')); };
    fr.readAsText(f);
  }
  function onImportApply() {
    if (!imported) return;
    var me = $('#importMe').value, samples = GA.styleSamples(imported.messages, me, 12);
    $('#chat').value = GA.transcript(imported.messages, me, 30); autosize($('#chat'));
    var p = currentProfile();
    if (p) { p.samples = samples; } else { state.samples = samples; }
    save(); updateSamplesInfo(); $('#importPick').hidden = true; $('#importFile').value = ''; imported = null; toast(t('importDone'));
  }
  function onClearSamples() {
    var p = currentProfile();
    if (p) p.samples = []; else state.samples = [];
    save(); updateSamplesInfo();
  }

  /* ---------- studio ---------- */
  function readStudio() {
    state.tone = $('#tone').value; state.language = $('#language').value;
    state.count = parseInt($('#count').value, 10) || 3; save();
  }
  async function onGenerate() {
    var incoming = $('#incoming').value.trim(), status = $('#status'), btn = $('#generateBtn');
    if (!incoming) { setStatus(status, t('needMsg'), 'err'); return; }
    readStudio();
    $('#urgentWarn').hidden = !GA.detectUrgent(incoming, state.urgentWords);
    btn.disabled = true; setStatus(status, t('thinking')); $('#results').textContent = ''; $('#resultActions').hidden = true;
    try {
      var out = await GA.generate(state, $('#chat').value, incoming,
        { tone: state.tone, language: state.language, count: state.count, notes: $('#profileNotes').value, samples: effectiveSamples() }, apiFetch);
      applyModelSwitch(out); renderResults(out.replies, incoming); $('#resultActions').hidden = false; setStatus(status, t('done'), 'ok');
    } catch (e) { setStatus(status, GA.friendlyError(e, lang), 'err'); }
    btn.disabled = false;
  }
  function renderResults(replies, incoming) {
    var box = $('#results'); box.textContent = '';
    replies.forEach(function (r) {
      var card = el('div', 'res'), ta = el('textarea');
      ta.value = GA.compose(state.intro, state.ownerName, r); ta.setAttribute('aria-label', 'Reply draft');
      var meta = el('div', 'meta'), info = el('span', 'grow');
      var sms = el('a', 'btn sm ghost', t('sms')), wa = el('a', 'btn sm ghost', t('wa')), cp = el('button', 'btn sm', t('copy'));
      cp.type = 'button'; wa.target = '_blank'; wa.rel = 'noopener';
      function refresh() {
        var i = GA.smsInfo(ta.value);
        info.textContent = ta.value.length + ' chars · ' + i.segments + ' SMS' + (i.segments > 1 ? ' (multi-part)' : '') + ' · ' + i.encoding;
        sms.href = 'sms:?&body=' + encodeURIComponent(ta.value);
        wa.href = 'https://wa.me/?text=' + encodeURIComponent(ta.value);
      }
      ta.addEventListener('input', function () { refresh(); autosize(ta); }); refresh();
      cp.addEventListener('click', function () {
        copyText(ta.value).then(function () { toast(t('copied')); }).catch(function () { ta.select(); });
        addHistory({ t: Date.now(), incoming: incoming.slice(0, 160), reply: ta.value, action: 'copy' }); renderHistory();
      });
      [sms, wa].forEach(function (a, n) {
        a.addEventListener('click', function () {
          addHistory({ t: Date.now(), incoming: incoming.slice(0, 160), reply: ta.value, action: n ? 'whatsapp' : 'sms' }); renderHistory();
        });
      });
      meta.appendChild(info); meta.appendChild(cp);
      if (navigator.share) {
        var sh = el('button', 'btn sm ghost', t('share')); sh.type = 'button';
        sh.addEventListener('click', function () {
          navigator.share({ text: ta.value }).catch(function () { /* user closed the sheet */ });
          addHistory({ t: Date.now(), incoming: incoming.slice(0, 160), reply: ta.value, action: 'share' }); renderHistory();
        });
        meta.appendChild(sh);
      }
      meta.appendChild(sms); meta.appendChild(wa);
      card.appendChild(ta); card.appendChild(meta); box.appendChild(card); autosize(ta);
    });
  }

  /* ---------- history ---------- */
  function renderHistory() {
    var list = $('#historyList'), h = getHistory(); list.textContent = '';
    if (!h.length) { list.appendChild(el('p', 'hint', t('noHistory'))); return; }
    h.forEach(function (x) {
      var d = el('div', 'hist');
      d.appendChild(el('time', '', new Date(x.t).toLocaleString() + ' · ' + x.action));
      d.appendChild(el('p', 'hint', x.incoming ? '← ' + x.incoming : ''));
      d.appendChild(el('p', '', x.reply));
      list.appendChild(d);
    });
  }

  /* ---------- install / platforms ---------- */
  var deferredPrompt = null;
  function detectOS() {
    var ua = navigator.userAgent || '';
    if (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    if (/Windows/i.test(ua)) return 'windows';
    if (/Mac/i.test(ua)) return 'mac';
    if (/Linux|X11/i.test(ua)) return 'linux';
    return 'web';
  }
  function updatePlatforms() {
    $('#dlAndroid').href = REL + 'GirlfriendAutomate.apk';
    $('#dlWin').href = REL + 'GirlfriendAutomate-Windows.exe';
    $('#dlMac').href = REL + 'GirlfriendAutomate-macOS.dmg';
    $('#dlLinux').href = REL + 'GirlfriendAutomate-Linux.AppImage';
    var os = detectOS();
    $$('.plat').forEach(function (p) { p.classList.toggle('rec', p.getAttribute('data-os') === os); });
    var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
    $('#installNote').textContent = standalone ? t('installed') : (deferredPrompt ? t('installReady') : t('notAvail'));
  }
  function initInstall() {
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault(); deferredPrompt = e; $('#installBtn').hidden = false; updatePlatforms();
    });
    $('#installBtn').addEventListener('click', function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt(); deferredPrompt = null; $('#installBtn').hidden = true; updatePlatforms();
    });
    $('#installBtn2').addEventListener('click', function () { $('#iosHow').hidden = false; });
    if (detectOS() === 'ios') $('#iosHow').hidden = false;
    updatePlatforms();
  }

  /* ---------- boot ---------- */
  function init() {
    $$('.tab').forEach(function (b) { b.addEventListener('click', function () { showTab(b.getAttribute('data-tab')); }); });
    $('#goSettings').addEventListener('click', function () { showTab('settings'); });
    $('#langBtn').addEventListener('click', function () { lang = lang === 'en' ? 'ru' : 'en'; state.uiLang = lang; save(); applyI18n(); });
    $('#themeBtn').addEventListener('click', function () {
      state.theme = state.theme === 'auto' ? 'light' : state.theme === 'light' ? 'dark' : 'auto'; save(); applyTheme();
    });
    $('#generateBtn').addEventListener('click', onGenerate);
    $('#regenBtn').addEventListener('click', onGenerate);
    $('#profile').addEventListener('change', onProfileChange);
    $('#saveProfile').addEventListener('click', onSaveProfile);
    $('#importFile').addEventListener('change', onImportFile);
    $('#importApply').addEventListener('click', onImportApply);
    $('#clearSamples').addEventListener('click', onClearSamples);
    $('#delProfile').addEventListener('click', onDeleteProfile);
    $('#incoming').addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); onGenerate(); }
    });
    ['incoming', 'chat', 'profileNotes'].forEach(function (id) { var ta = $('#' + id); ta.addEventListener('input', function () { autosize(ta); }); });
    $('#verLabel').textContent = GA.APP_VERSION;
    ['tone', 'language', 'count'].forEach(function (id) { $('#' + id).addEventListener('change', readStudio); });
    $('#exportHistoryBtn').addEventListener('click', function () { download('girlfriend-automate-history.json', JSON.stringify(getHistory(), null, 2)); });
    $('#clearHistoryBtn').addEventListener('click', function () { try { localStorage.removeItem(KEY_HISTORY); } catch (e) { /* ignore */ } renderHistory(); });
    initSettings(); initInstall(); applyI18n();
    showTab((location.hash || '#studio').slice(1));
    window.addEventListener('hashchange', function () { showTab((location.hash || '#studio').slice(1)); });
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      var hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', function () { if (hadController) $('#updateBar').hidden = false; });
      $('#reloadBtn').addEventListener('click', function () { location.reload(); });
      navigator.serviceWorker.register('sw.js').then(function (reg) { reg.update(); }).catch(function () { /* offline cache is optional */ });
    }
  }
  init();
})();
