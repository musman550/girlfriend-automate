/* Girlfriend Automate - core logic (no DOM). Works in browsers, Electron and Node (tests). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GA = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var APP_VERSION = '1.6.0';
  var DEFAULT_MODELS = { groq: 'openai/gpt-oss-20b', gemini: 'gemini-3.5-flash', custom: '' };
  var PREFERRED = {
    groq: ['openai/gpt-oss-20b', 'openai/gpt-oss-120b', 'qwen/qwen3.6-27b'],
    gemini: ['gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-3.6-flash']
  };
  var LANGS = {
    roman_urdu: 'natural Roman Urdu (Urdu written in English letters), casual chat style',
    english: 'natural, friendly English',
    hinglish: 'natural Hinglish (Hindi and English mixed, written in English letters)',
    urdu_script: 'natural Urdu written in Urdu script',
    match: 'the same language, spelling and style as the recent chat'
  };
  var TONES = {
    warm: 'warm, caring and friendly',
    short: 'short, calm and neutral',
    playful: 'light, playful and affectionate (never rude)',
    apologetic: 'sincere and apologetic about being unavailable',
    motivational: 'positive, encouraging and motivating',
    professional: 'polite and professional'
  };

  var DEFAULT_SETTINGS = {
    provider: 'groq',
    groqKey: '', geminiKey: '',
    groqModel: DEFAULT_MODELS.groq, geminiModel: DEFAULT_MODELS.gemini,
    customUrl: '', customKey: '', customModel: '',
    fallback: true, remember: true,
    ownerName: '',
    intro: 'Main {NAME} ka AI assistant hun, {NAME} abhi busy hain.',
    notes: '',
    language: 'roman_urdu', tone: 'warm', count: 3,
    urgentWords: 'urgent, emergency, hospital, accident, ambulance',
    profiles: [], samples: [],
    theme: 'auto', uiLang: 'en'
  };


  /* ---------- chat import (WhatsApp export .txt) ---------- */
  var SKIP_TEXT = /^(<media omitted>|<attached:.*>|image omitted|video omitted|audio omitted|sticker omitted|gif omitted|document omitted|this message was deleted|you deleted this message|null)$/i;
  var LINE_RE = /^\[?(\d{1,4}[\/.\-]\d{1,2}[\/.\-]\d{1,4}),?\s+(\d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?:\s?[APap]\.?[Mm]\.?)?)\]?\s*(?:-\s*)?([^:]{1,40}?):\s(.*)$/;

  function parseChatExport(text) {
    var lines = String(text || '').replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/[\u202f\u00a0]/g, ' ').replace(/\r/g, '').split('\n');
    var messages = [], last = null, counts = {};
    lines.forEach(function (line) {
      var m = LINE_RE.exec(line);
      if (m) {
        last = { who: m[3].trim(), text: m[4].trim() };
        messages.push(last);
      } else if (last && line.trim()) {
        last.text += ' ' + line.trim();
      }
    });
    messages = messages.filter(function (x) { return x.text && !SKIP_TEXT.test(x.text); });
    messages.forEach(function (x) { counts[x.who] = (counts[x.who] || 0) + 1; });
    var speakers = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })
      .map(function (n) { return { name: n, count: counts[n] }; });
    return { speakers: speakers, messages: messages };
  }

  function transcript(messages, me, max) {
    return messages.slice(-(max || 30)).map(function (x) { return (x.who === me ? 'Me: ' : 'Them: ') + x.text.slice(0, 300); }).join('\n');
  }

  /** Up to n short messages written by "me", spread over the last 500 messages, no duplicates. */
  function styleSamples(messages, me, n) {
    n = n || 12;
    var mine = messages.slice(-500).filter(function (x) { return x.who === me && x.text.length >= 3 && x.text.length <= 140 && !/https?:\/\//i.test(x.text); });
    var seen = {}, uniq = [];
    mine.forEach(function (x) { var k = x.text.toLowerCase(); if (!seen[k]) { seen[k] = 1; uniq.push(x.text); } });
    if (uniq.length <= n) return uniq;
    var out = [], step = uniq.length / n;
    for (var i = 0; i < n; i++) out.push(uniq[Math.floor(i * step)]);
    return out;
  }

  function HttpError(status, body) {
    var e = new Error('HTTP ' + status + (body ? ': ' + body : ''));
    e.name = 'HttpError';
    e.status = status;
    return e;
  }

  function resolveName(name) { return String(name || '').trim() || 'mere malik'; }

  /** Intro always contains the word AI; if the user's text lacks it, "(AI)" is appended. */
  function effectiveIntro(intro, name) {
    var i = String(intro || '').replace(/\{NAME\}/g, resolveName(name)).trim();
    if (!i) i = 'Main ek AI assistant hun.';
    if (!/\bai\b/i.test(i)) i += ' (AI)';
    return i;
  }

  function compose(intro, name, reply) {
    return (effectiveIntro(intro, name) + ' ' + String(reply || '').trim()).trim();
  }

  var GSM = "@\u00a3$\u00a5\u00e8\u00e9\u00f9\u00ec\u00f2\u00c7\n\u00d8\u00f8\r\u00c5\u00e5\u0394_\u03a6\u0393\u039b\u03a9\u03a0\u03a8\u03a3\u0398\u039e\u00c6\u00e6\u00df\u00c9 !\"#\u00a4%&'()*+,-./0123456789:;<=>?\u00a1ABCDEFGHIJKLMNOPQRSTUVWXYZ\u00c4\u00d6\u00d1\u00dc\u00a7\u00bf" +
    "abcdefghijklmnopqrstuvwxyz\u00e4\u00f6\u00f1\u00fc\u00e0";
  var GSM_EXT = "^{}\\[~]|\u20ac";

  /** Rough SMS cost estimate: encoding and number of segments. */
  function smsInfo(text) {
    text = String(text || '');
    var units = 0, gsm = true, chars = Array.from(text), i;
    for (i = 0; i < chars.length; i++) {
      var ch = chars[i];
      if (GSM.indexOf(ch) !== -1) units += 1;
      else if (GSM_EXT.indexOf(ch) !== -1) units += 2;
      else { gsm = false; break; }
    }
    if (!gsm) {
      units = 0;
      for (i = 0; i < chars.length; i++) units += chars[i].codePointAt(0) > 0xFFFF ? 2 : 1;
    }
    var single = gsm ? 160 : 70, multi = gsm ? 153 : 67;
    var segments = units === 0 ? 0 : (units <= single ? 1 : Math.ceil(units / multi));
    return { encoding: gsm ? 'GSM-7' : 'Unicode', units: units, segments: segments };
  }

  function detectUrgent(text, words) {
    var t = String(text || '').toLowerCase();
    var list = String(words || '').split(/[,\n]/).map(function (w) { return w.trim().toLowerCase(); }).filter(Boolean);
    for (var i = 0; i < list.length; i++) if (t.indexOf(list[i]) !== -1) return list[i];
    return null;
  }

  function cleanReply(s) {
    return String(s).replace(/[*#`_>~]/g, '').replace(/\s*\n+\s*/g, ' ')
      .replace(/^["'\u201c\u201d\s]+|["'\u201c\u201d\s]+$/g, '').trim().slice(0, 400);
  }

  function parseReplies(raw, max) {
    max = max || 5;
    if (!raw) return [];
    var t = String(raw).trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
    function tryJson(s) {
      try {
        var j = JSON.parse(s);
        if (Array.isArray(j)) return j;
        if (j && Array.isArray(j.replies)) return j.replies;
      } catch (e) { /* not json */ }
      return null;
    }
    var arr = tryJson(t), m;
    if (!arr && (m = t.match(/\{[\s\S]*\}/))) arr = tryJson(m[0]);
    if (!arr && (m = t.match(/\[[\s\S]*\]/))) arr = tryJson(m[0]);
    if (!arr) arr = t.split(/\n+/).map(function (l) { return l.replace(/^\s*(?:[-*\u2022]|\d+[.)])\s*/, ''); });
    var out = [];
    arr.forEach(function (x) {
      var s = cleanReply(typeof x === 'string' ? x : (x && x.text) || '');
      if (s && out.indexOf(s) === -1) out.push(s);
    });
    return out.slice(0, max);
  }

  function buildPrompt(s, chat, incoming, opts) {
    opts = opts || {};
    var name = resolveName(s.ownerName);
    var lang = LANGS[opts.language || s.language] || LANGS.roman_urdu;
    var tone = TONES[opts.tone || s.tone] || TONES.warm;
    var n = Math.min(Math.max(parseInt(opts.count || s.count, 10) || 3, 1), 5);
    var samples = (opts.samples || []).slice(0, 12).map(function (x) { return String(x).replace(/\s+/g, ' ').trim().slice(0, 140); }).filter(Boolean);
    var notes = [String(s.notes || '').trim(), String(opts.notes || '').trim()].filter(Boolean).join(' ').slice(0, 800);
    var system = [
      'You write SMS reply drafts on behalf of ' + name + ', who is currently unavailable. You are ' + name + "'s AI assistant.",
      'Language: ' + lang + '.',
      'Tone: ' + tone + '.',
      'Rules:',
      '- Each reply is 1-2 short sentences, like a real text message. No paragraphs, bullet points or markdown.',
      '- Match the style of ' + name + "'s past messages in the chat if they are provided.",
      '- Never claim to be human and never deny being an AI.',
      '- Do not make promises, share money or private details. If the message is serious or urgent, say that ' + name + ' will reply personally soon.',
      notes ? 'Extra style notes from ' + name + ': ' + notes : '',
      samples.length ? 'Examples of how ' + name + ' really writes (match this style and vocabulary, never copy them word for word):\n' + samples.map(function (x) { return '- ' + x; }).join('\n') : '',
      'Output ONLY JSON in this exact shape: {"replies":["...","..."]} with ' + n + ' different options.'
    ].filter(Boolean).join('\n');
    var chatText = String(chat || '').trim();
    var user = (chatText ? 'Recent chat (Me = ' + name + '):\n' + chatText.slice(-3500) + '\n\n' : '') +
      'New message from them:\n' + String(incoming || '').trim() + '\n\nWrite ' + n + ' different reply options.';
    return { system: system, user: user, count: n };
  }

  async function readError(r) {
    var body = '';
    try { body = (await r.text()).slice(0, 200).replace(/\s+/g, ' '); } catch (e) { /* ignore */ }
    return HttpError(r.status, body);
  }

  async function callGroq(fetchFn, key, model, system, user) {
    var body = {
      model: model,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      temperature: 0.8
    };
    if (/gpt-oss/.test(model)) { body.reasoning_effort = 'low'; body.max_completion_tokens = 900; }
    else body.max_tokens = 500;
    var r = await fetchFn('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
      body: JSON.stringify(body)
    });
    if (!r.ok) throw await readError(r);
    var j = await r.json();
    return (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
  }

  async function callGemini(fetchFn, key, model, system, user) {
    var body = {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { temperature: 0.8, maxOutputTokens: 900 }
    };
    var r = await fetchFn('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body)
    });
    if (!r.ok) throw await readError(r);
    var j = await r.json();
    var parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
    return parts.filter(function (p) { return !p.thought; }).map(function (p) { return p.text || ''; }).join('');
  }


  /** https anywhere, or http only for this machine (Ollama, LM Studio, llama.cpp ...). */
  function validBase(url) {
    var u = String(url || '').trim().replace(/\/+$/, '');
    if (/^https:\/\/[^\s/]+/i.test(u)) return u;
    if (/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(u)) return u;
    return null;
  }

  async function callCompat(fetchFn, base, key, model, system, user) {
    var b = validBase(base);
    if (!b) throw new Error('BAD_URL');
    var headers = { 'Content-Type': 'application/json' };
    if (key) headers.Authorization = 'Bearer ' + key;
    var r = await fetchFn(b + '/chat/completions', {
      method: 'POST', headers: headers,
      body: JSON.stringify({ model: model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], temperature: 0.8, max_tokens: 500 })
    });
    if (!r.ok) throw await readError(r);
    var j = await r.json();
    return (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
  }

  function hasCreds(s, p) {
    if (p === 'groq') return !!String(s.groqKey || '').trim();
    if (p === 'gemini') return !!String(s.geminiKey || '').trim();
    return !!validBase(s.customUrl);
  }
  function modelOf(s, p) {
    return (p === 'groq' ? s.groqModel : p === 'gemini' ? s.geminiModel : s.customModel) || DEFAULT_MODELS[p] || '';
  }

  function filterModels(provider, json) {
    var out = [], i;
    if (provider === 'gemini') {
      var bad = ['image', 'tts', 'live', 'embed', 'robotics', 'audio', 'computer', 'veo', 'imagen'];
      var ms = (json && json.models) || [];
      for (i = 0; i < ms.length; i++) {
        var id = String(ms[i].name || '').replace(/^models\//, '');
        var ok = (ms[i].supportedGenerationMethods || []).indexOf('generateContent') !== -1;
        if (ok && id.indexOf('gemini') === 0 && !bad.some(function (b) { return id.indexOf(b) !== -1; })) out.push(id);
      }
    } else {
      var bad2 = ['whisper', 'tts', 'orpheus', 'guard', 'embed', 'compound'];
      var ds = (json && json.data) || [];
      for (i = 0; i < ds.length; i++) {
        var gid = String(ds[i].id || '');
        if (gid && !bad2.some(function (b) { return gid.indexOf(b) !== -1; })) out.push(gid);
      }
    }
    return out.sort();
  }

  async function listModels(provider, s, fetchFn) {
    var r;
    if (provider === 'custom') {
      var b = validBase(s.customUrl);
      if (!b) throw new Error('BAD_URL');
      var h = {};
      if (String(s.customKey || '').trim()) h.Authorization = 'Bearer ' + String(s.customKey).trim();
      r = await fetchFn(b + '/models', { headers: h });
    } else {
      var key = String((provider === 'gemini' ? s.geminiKey : s.groqKey) || '').trim();
      if (!key) throw new Error('NO_KEY');
      r = provider === 'gemini'
        ? await fetchFn('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': key } })
        : await fetchFn('https://api.groq.com/openai/v1/models', { headers: { 'Authorization': 'Bearer ' + key } });
    }
    if (!r.ok) throw await readError(r);
    return filterModels(provider, await r.json());
  }

  function pickModel(provider, list) {
    var pref = PREFERRED[provider] || [];
    for (var i = 0; i < pref.length; i++) if (list.indexOf(pref[i]) !== -1) return pref[i];
    return list[0] || null;
  }

  /** Primary provider -> auto model switch if model retired -> other provider (if key present). */
  async function generate(s, chat, incoming, opts, fetchFn) {
    fetchFn = fetchFn || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    if (!fetchFn) throw new Error('NO_FETCH');
    var p0 = buildPrompt(s, chat, incoming, opts);
    var all = ['groq', 'gemini', 'custom'];
    var order = [s.provider].concat(s.fallback === false ? [] : all.filter(function (x) { return x !== s.provider; }));
    var lastErr = null, tried = 0;

    async function attempt(p, model) {
      var raw;
      if (p === 'gemini') raw = await callGemini(fetchFn, String(s.geminiKey).trim(), model, p0.system, p0.user);
      else if (p === 'groq') raw = await callGroq(fetchFn, String(s.groqKey).trim(), model, p0.system, p0.user);
      else raw = await callCompat(fetchFn, s.customUrl, String(s.customKey || '').trim(), model, p0.system, p0.user);
      var replies = parseReplies(raw, p0.count);
      if (!replies.length) throw new Error('EMPTY');
      return { replies: replies, provider: p, model: model };
    }

    for (var i = 0; i < order.length; i++) {
      var p = order[i];
      if (!hasCreds(s, p)) continue;
      tried++;
      var model = modelOf(s, p);
      try {
        if (p === 'custom' && !model) {
          model = pickModel(p, await listModels(p, s, fetchFn));
          if (!model) throw new Error('NO_MODEL');
          var first = await attempt(p, model);
          first.modelChanged = model;
          return first;
        }
        return await attempt(p, model);
      } catch (e) {
        lastErr = e;
        if (e && e.name === 'HttpError' && (e.status === 400 || e.status === 404)) {
          try {
            var alt = pickModel(p, await listModels(p, s, fetchFn));
            if (alt && alt !== model) {
              var r = await attempt(p, alt);
              r.modelChanged = alt;
              return r;
            }
          } catch (e2) { lastErr = e2; }
        }
      }
    }
    if (!tried) throw new Error('NO_KEY');
    throw lastErr || new Error('UNKNOWN');
  }

  var MSG = {
    en: {
      NO_KEY: 'Add a Groq or Gemini API key (or a custom/local endpoint) in Settings first.',
      BAD_URL: 'The custom endpoint must start with https:// (or http://localhost for a local model).',
      NO_MODEL: 'No model was found at that endpoint. Is the server running and a model installed?',
      EMPTY: 'The AI returned an empty answer. Try again.',
      auth: 'The API key was rejected. Check the key in Settings.',
      rate: 'Rate limit reached. Wait a minute and try again.',
      net: 'Could not reach the AI service. Check your internet connection (some browsers block it on private networks).',
      model: 'That model is not available. Use "Live models" in Settings to pick one.',
      other: 'Something went wrong: '
    },
    ru: {
      NO_KEY: 'Pehle Settings mein Groq ya Gemini API key (ya custom/local endpoint) daalein.',
      BAD_URL: 'Custom endpoint https:// se shuru hona chahiye (local model ke liye http://localhost).',
      NO_MODEL: 'Us endpoint par koi model nahi mila. Server chal raha hai aur model installed hai?',
      EMPTY: 'AI ne khaali jawab diya. Dobara try karein.',
      auth: 'API key qubool nahi hui. Settings mein key check karein.',
      rate: 'Limit poori ho gayi. Ek minute ruk kar dobara try karein.',
      net: 'AI service tak nahi pahunch saka. Internet check karein.',
      model: 'Yeh model maujood nahi. Settings mein "Live models" se naya chunein.',
      other: 'Masla aaya: '
    }
  };

  function friendlyError(e, lang) {
    var m = MSG[lang] || MSG.en;
    var msg = (e && e.message) || String(e);
    if (msg === 'NO_KEY' || msg === 'EMPTY' || msg === 'BAD_URL' || msg === 'NO_MODEL') return m[msg];
    if (e && e.status === 401 || e && e.status === 403) return m.auth;
    if (e && e.status === 429) return m.rate;
    if (e && (e.status === 404 || e.status === 400)) return m.model + ' (' + msg + ')';
    if (/failed to fetch|networkerror|load failed|fetch/i.test(msg)) return m.net;
    return m.other + msg;
  }

  return {
    APP_VERSION: APP_VERSION, DEFAULT_MODELS: DEFAULT_MODELS, DEFAULT_SETTINGS: DEFAULT_SETTINGS, LANGS: LANGS, TONES: TONES,
    parseChatExport: parseChatExport, transcript: transcript, styleSamples: styleSamples,
    HttpError: HttpError, effectiveIntro: effectiveIntro, compose: compose, smsInfo: smsInfo,
    detectUrgent: detectUrgent, parseReplies: parseReplies, buildPrompt: buildPrompt,
    validBase: validBase, filterModels: filterModels, listModels: listModels, pickModel: pickModel,
    generate: generate, friendlyError: friendlyError
  };
});
