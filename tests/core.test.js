const test = require('node:test');
const assert = require('node:assert');
const GA = require('../docs/app/core.js');

const base = () => Object.assign({}, GA.DEFAULT_SETTINGS, { groqKey: 'k1', ownerName: 'Asad' });
const resp = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });
const groqOk = (content) => resp(200, { choices: [{ message: { content } }] });

test('intro always contains the word AI', () => {
  assert.match(GA.effectiveIntro('123 meri jaan', 'Asad'), /\(AI\)$/);
  assert.strictEqual(GA.effectiveIntro('Main Asad ka AI hun', 'Asad'), 'Main Asad ka AI hun');
  assert.match(GA.effectiveIntro('', ''), /AI/);
  assert.match(GA.effectiveIntro('{NAME} ki jaan', 'Asad'), /^Asad ki jaan \(AI\)$/);
  assert.match(GA.effectiveIntro('{NAME} ka dost', ''), /mere malik/);
  assert.match(GA.effectiveIntro('Main wait kar raha hun', 'A'), /\(AI\)$/, '"wait" must not count as AI');
});

test('compose joins intro and reply', () => {
  assert.strictEqual(GA.compose('Hi AI here.', 'A', ' ok '), 'Hi AI here. ok');
});

test('smsInfo counts segments', () => {
  assert.deepStrictEqual(GA.smsInfo('hello'), { encoding: 'GSM-7', units: 5, segments: 1 });
  assert.strictEqual(GA.smsInfo('a'.repeat(161)).segments, 2);
  assert.strictEqual(GA.smsInfo('\u0627' + 'a'.repeat(70)).encoding, 'Unicode');
  assert.strictEqual(GA.smsInfo('\u0627' + 'a'.repeat(70)).segments, 2);
  assert.strictEqual(GA.smsInfo('').segments, 0);
  assert.strictEqual(GA.smsInfo('{').units, 2);
});

test('detectUrgent', () => {
  assert.strictEqual(GA.detectUrgent('Papa ko HOSPITAL le gaye', 'urgent, hospital'), 'hospital');
  assert.strictEqual(GA.detectUrgent('kya haal hai', 'urgent, hospital'), null);
  assert.strictEqual(GA.detectUrgent('x', ''), null);
});

test('parseReplies handles json, fences, lists and junk', () => {
  assert.deepStrictEqual(GA.parseReplies('{"replies":["a b","c d"]}'), ['a b', 'c d']);
  assert.deepStrictEqual(GA.parseReplies('```json\n["x1","y1"]\n```'), ['x1', 'y1']);
  assert.deepStrictEqual(GA.parseReplies('1. **hello** there\n2) second one\n- third'), ['hello there', 'second one', 'third']);
  assert.deepStrictEqual(GA.parseReplies('Sure! {"replies":["only"]} done'), ['only']);
  assert.deepStrictEqual(GA.parseReplies(''), []);
  assert.deepStrictEqual(GA.parseReplies('{"replies":["a","a","b"]}'), ['a', 'b']);
  assert.strictEqual(GA.parseReplies('{"replies":["1","2","3","4","5","6","7"]}', 3).length, 3);
});

test('buildPrompt includes name, language, tone and count', () => {
  const p = GA.buildPrompt(base(), 'Me: hi\nThem: hello', 'kahan ho?', { tone: 'playful', language: 'english', count: 2 });
  assert.match(p.system, /Asad/);
  assert.match(p.system, /English/);
  assert.match(p.system, /playful/);
  assert.match(p.system, /2 different/);
  assert.match(p.user, /kahan ho\?/);
  assert.match(p.user, /Recent chat/);
  assert.strictEqual(p.count, 2);
});

test('filterModels and pickModel', () => {
  const g = GA.filterModels('groq', { data: [{ id: 'whisper-large' }, { id: 'openai/gpt-oss-120b' }, { id: 'llama-guard' }] });
  assert.deepStrictEqual(g, ['openai/gpt-oss-120b']);
  const m = GA.filterModels('gemini', { models: [
    { name: 'models/gemini-3.5-flash', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-3.5-flash-image', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/embedding-001', supportedGenerationMethods: ['embedContent'] }] });
  assert.deepStrictEqual(m, ['gemini-3.5-flash']);
  assert.strictEqual(GA.pickModel('groq', ['zzz', 'openai/gpt-oss-120b']), 'openai/gpt-oss-120b');
  assert.strictEqual(GA.pickModel('groq', ['zzz']), 'zzz');
  assert.strictEqual(GA.pickModel('groq', []), null);
});

test('generate: happy path via Groq', async () => {
  let called;
  const out = await GA.generate(base(), '', 'hi', { count: 2 }, async (url, init) => {
    called = { url, init };
    return groqOk('{"replies":["one","two"]}');
  });
  assert.deepStrictEqual(out.replies, ['one', 'two']);
  assert.strictEqual(out.provider, 'groq');
  assert.match(called.url, /api\.groq\.com/);
  assert.match(called.init.headers.Authorization, /Bearer k1/);
  assert.strictEqual(JSON.parse(called.init.body).reasoning_effort, 'low');
});

test('generate: retired model (404) auto-switches to a live model', async () => {
  const s = base(); s.groqModel = 'llama-3.1-8b-instant';
  const calls = [];
  const out = await GA.generate(s, '', 'hi', {}, async (url, init) => {
    calls.push(url);
    if (/chat\/completions/.test(url)) {
      const model = JSON.parse(init.body).model;
      return model === 'llama-3.1-8b-instant' ? resp(404, { error: 'model_not_found' }) : groqOk('{"replies":["ok"]}');
    }
    return resp(200, { data: [{ id: 'openai/gpt-oss-20b' }] });
  });
  assert.strictEqual(out.modelChanged, 'openai/gpt-oss-20b');
  assert.strictEqual(calls.length, 3);
});

test('generate: falls back to Gemini when Groq fails', async () => {
  const s = base(); s.geminiKey = 'g1';
  const out = await GA.generate(s, '', 'hi', {}, async (url) => {
    if (/groq/.test(url)) return resp(500, { error: 'boom' });
    return resp(200, { candidates: [{ content: { parts: [{ thought: true, text: 'hmm' }, { text: '{"replies":["from gemini"]}' }] } }] });
  });
  assert.strictEqual(out.provider, 'gemini');
  assert.deepStrictEqual(out.replies, ['from gemini']);
});

test('generate: no fallback when disabled, no key error', async () => {
  const s = base(); s.geminiKey = 'g1'; s.fallback = false;
  await assert.rejects(GA.generate(s, '', 'hi', {}, async () => resp(500, {})), /HTTP 500/);
  const s2 = Object.assign({}, GA.DEFAULT_SETTINGS);
  await assert.rejects(GA.generate(s2, '', 'hi', {}, async () => groqOk('x')), /NO_KEY/);
});

test('generate: empty AI answer is an error', async () => {
  await assert.rejects(GA.generate(base(), '', 'hi', {}, async () => groqOk('')), /EMPTY/);
});

test('friendlyError maps statuses', () => {
  assert.match(GA.friendlyError({ status: 401, message: 'x' }, 'en'), /rejected/);
  assert.match(GA.friendlyError({ status: 429, message: 'x' }, 'ru'), /Limit/);
  assert.match(GA.friendlyError(new Error('Failed to fetch'), 'en'), /Could not reach/);
  assert.match(GA.friendlyError(new Error('NO_KEY'), 'ru'), /Settings/);
});

test('buildPrompt merges global and per-person notes', () => {
  const s = Object.assign(base(), { notes: 'never emojis' });
  const p = GA.buildPrompt(s, '', 'hi', { notes: 'call her jaan' });
  assert.match(p.system, /never emojis call her jaan/);
  assert.ok(GA.APP_VERSION);
});

const ANDROID = [
  '\u200e12/31/23, 10:15 PM - Messages and calls are end-to-end encrypted. No one outside of this chat can read them.',
  '12/31/23, 10:16 PM - Asad: kya kar rahi ho?',
  '12/31/23, 10:17 PM - Ayesha: bas ghar pe hun',
  'tum batao',
  '12/31/23, 10:18 PM - Asad: <Media omitted>',
  '12/31/23, 10:19 PM - Asad: main bhi free hun yaar',
  '12/31/23, 10:20 PM - Asad: https://example.com/link',
].join('\n');
const IOS = [
  '[31/12/2023, 22:15:03] Asad: assalam o alaikum',
  '[31/12/2023, 22:16:10] Ayesha: walaikum assalam',
  '[31/12/2023, 22:17:00] Ayesha: This message was deleted',
].join('\n');

test('parseChatExport handles Android and iOS exports', () => {
  const a = GA.parseChatExport(ANDROID);
  assert.deepStrictEqual(a.speakers.map((s) => s.name), ['Asad', 'Ayesha']);
  assert.strictEqual(a.messages.find((m) => m.who === 'Ayesha').text, 'bas ghar pe hun tum batao', 'multi-line message joined');
  assert.ok(!a.messages.some((m) => /Media omitted/.test(m.text)), 'media placeholders dropped');
  assert.ok(!a.messages.some((m) => /end-to-end/.test(m.text)), 'system line is not a message');
  const i = GA.parseChatExport(IOS);
  assert.strictEqual(i.messages.length, 2, 'deleted message dropped');
  assert.strictEqual(i.messages[0].who, 'Asad');
  assert.strictEqual(GA.parseChatExport('hello world').messages.length, 0);
});

test('transcript and styleSamples', () => {
  const a = GA.parseChatExport(ANDROID);
  assert.match(GA.transcript(a.messages, 'Asad', 30), /^Me: kya kar rahi ho\?\nThem: bas ghar pe hun tum batao/);
  const s = GA.styleSamples(a.messages, 'Asad', 12);
  assert.deepStrictEqual(s, ['kya kar rahi ho?', 'main bhi free hun yaar'], 'links excluded, only my messages');
  const many = Array.from({ length: 100 }, (_, i) => ({ who: 'Me', text: 'message number ' + i }));
  assert.strictEqual(GA.styleSamples(many, 'Me', 12).length, 12);
});

test('buildPrompt includes style examples', () => {
  const p = GA.buildPrompt(base(), '', 'hi', { samples: ['yaar kya haal', 'theek hun'] });
  assert.match(p.system, /really writes/);
  assert.match(p.system, /- yaar kya haal/);
  assert.ok(!/really writes/.test(GA.buildPrompt(base(), '', 'hi', {}).system));
});

test('custom/local provider: URL validation, model auto-pick, no key needed', async () => {
  assert.strictEqual(GA.validBase('http://localhost:11434/v1/'), 'http://localhost:11434/v1');
  assert.strictEqual(GA.validBase('https://openrouter.ai/api/v1'), 'https://openrouter.ai/api/v1');
  assert.strictEqual(GA.validBase('http://example.com/v1'), null, 'plain http only for this machine');
  assert.strictEqual(GA.validBase('javascript:alert(1)'), null);
  assert.strictEqual(GA.validBase(''), null);
  const s = Object.assign({}, GA.DEFAULT_SETTINGS, { provider: 'custom', customUrl: 'http://localhost:11434/v1' });
  const urls = [];
  const out = await GA.generate(s, '', 'hi', {}, async (url, init) => {
    urls.push(url);
    if (/\/models$/.test(url)) return resp(200, { data: [{ id: 'llama3.2' }, { id: 'nomic-embed-text' }] });
    assert.ok(!(init.headers && init.headers.Authorization), 'no key means no Authorization header');
    assert.strictEqual(JSON.parse(init.body).model, 'llama3.2');
    return groqOk('{"replies":["local reply"]}');
  });
  assert.strictEqual(out.provider, 'custom');
  assert.strictEqual(out.modelChanged, 'llama3.2');
  assert.deepStrictEqual(urls, ['http://localhost:11434/v1/models', 'http://localhost:11434/v1/chat/completions']);
  await assert.rejects(GA.generate(Object.assign({}, s, { customUrl: 'ftp://x' }), '', 'hi', {}, async () => groqOk('x')), /NO_KEY/);
});

test('custom provider is a fallback when Groq fails', async () => {
  const s = Object.assign(base(), { customUrl: 'https://openrouter.ai/api/v1', customKey: 'or-key', customModel: 'some/model' });
  const out = await GA.generate(s, '', 'hi', {}, async (url, init) => {
    if (/groq/.test(url)) return resp(503, {});
    assert.match(init.headers.Authorization, /Bearer or-key/);
    return groqOk('{"replies":["via openrouter"]}');
  });
  assert.strictEqual(out.provider, 'custom');
});
