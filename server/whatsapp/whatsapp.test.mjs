// npm run test:api   (kept outside tests/ so Playwright does not pick it up)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';

process.env.WA_APP_SECRET = 'shh';
process.env.WA_VERIFY_TOKEN = 'verify-me';
process.env.WA_PHONE_NUMBER_ID = '111';
process.env.OWNER_WHATSAPP = '919999999999';

const { GET, POST } = await import('../../api/whatsapp.js');
const { validSignature, incoming } = await import('./cloud.js');
const { handleMessage } = await import('./handle.js');
const { systemPrompt } = await import('./agent.js');
const store = await import('./store.js');

const sign = (body) => 'sha256=' + createHmac('sha256', 'shh').update(body).digest('hex');
const payload = (msg) => ({
  object: 'whatsapp_business_account',
  entry: [{ changes: [{ field: 'messages', value: {
    metadata: { phone_number_id: '111' },
    contacts: [{ wa_id: '918888888888', profile: { name: 'Asha' } }],
    messages: [msg],
  } }] }],
});
const textMsg = (id, body) => ({ id, from: '918888888888', timestamp: String(Math.floor(Date.now() / 1000)), type: 'text', text: { body } });

test('GET answers Meta verification only with the right token', async () => {
  const ok = await GET(new Request('https://x/api/whatsapp?hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=42'));
  assert.equal(ok.status, 200);
  assert.equal(await ok.text(), '42');
  const bad = await GET(new Request('https://x/api/whatsapp?hub.mode=subscribe&hub.verify_token=nope&hub.challenge=42'));
  assert.equal(bad.status, 403);
});

test('POST rejects unsigned or wrongly signed bodies', async () => {
  const body = JSON.stringify(payload(textMsg('a', 'hi')));
  assert.equal((await POST(new Request('https://x', { method: 'POST', body }))).status, 401);
  assert.equal((await POST(new Request('https://x', { method: 'POST', body, headers: { 'x-hub-signature-256': 'sha256=00' } }))).status, 401);
  assert.equal(validSignature(body, sign(body)), true);
});

test('incoming() pulls text messages and names, skips status-only payloads', () => {
  const [m] = incoming(payload(textMsg('wamid.1', 'Need a website')));
  assert.equal(m.text, 'Need a website');
  assert.equal(m.name, 'Asha');
  assert.deepEqual(incoming({ entry: [{ changes: [{ value: { statuses: [{}] } }] }] }), []);
});

test('system prompt is grounded in site copy and forbids invented prices', () => {
  const p = systemPrompt();
  assert.match(p, /WhatsApp agents/);
  assert.match(p, /StepQ/);
  assert.match(p, /Never invent prices/);
  assert.doesNotMatch(p, /TBC/);
});

function fakes(reply = { reply: 'Hi! I am Golu’s AI assistant.', handoff: false, lead_summary: '' }) {
  const sent = [];
  return {
    sent,
    deps: {
      markReadTyping: async () => {},
      sendText: async (to, text) => { sent.push({ to, text }); },
      draftReply: async (history, m) => { fakes.lastHistory = history; return reply; },
    },
  };
}

test('replies once per message id, remembers the chat, and pings the owner on handoff', async () => {
  store._reset();
  const f = fakes({ reply: 'Golu will call you.', handoff: true, lead_summary: 'Salon owner wants booking agent' });
  const [m] = incoming(payload(textMsg('wamid.2', 'I run a salon, want a booking bot')));
  const r = await handleMessage(m, f.deps);
  assert.equal(r.sent, 'reply');
  assert.deepEqual(f.sent.map((s) => s.to), ['918888888888', '919999999999']);
  assert.match(f.sent[1].text, /Salon owner/);

  assert.equal((await handleMessage(m, f.deps)).skipped, 'duplicate');

  const [m2] = incoming(payload(textMsg('wamid.3', 'when?')));
  await handleMessage(m2, f.deps);
  assert.equal(fakes.lastHistory.length, 2);
  assert.equal(fakes.lastHistory[0].text, 'I run a salon, want a booking bot');
});

test('non-text messages get a polite text-only note, old backlog is ignored', async () => {
  store._reset();
  const f = fakes();
  const [img] = incoming(payload({ id: 'wamid.4', from: '918888888888', timestamp: String(Math.floor(Date.now() / 1000)), type: 'image', image: {} }));
  assert.equal((await handleMessage(img, f.deps)).sent, 'non-text');
  const old = { ...textMsg('wamid.5', 'hello'), timestamp: String(Math.floor(Date.now() / 1000) - 3600) };
  const [m] = incoming(payload(old));
  assert.equal((await handleMessage(m, f.deps)).skipped, 'stale');
});

test('a model error still sends a safe reply and hands off', async () => {
  store._reset();
  const f = fakes();
  f.deps.draftReply = async () => { throw new Error('boom'); };
  const [m] = incoming(payload(textMsg('wamid.6', 'price?')));
  const r = await handleMessage(m, f.deps);
  assert.equal(r.handoff, true);
  assert.match(f.sent[0].text, /Golu will get back to you/);
});
