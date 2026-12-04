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
