// One incoming WhatsApp message → typing indicator → Claude reply → send → optional ping to Golu.
import { markReadTyping, sendText } from './cloud.js';
import { firstSeen, countToday, getHistory, saveHistory } from './store.js';
import { draftReply } from './agent.js';

const env = (k, d = '') => globalThis.process.env[k] || d;
const DAILY_CAP = () => Number(env('WA_DAILY_CAP', '40'));
const NON_TEXT = 'Thanks! I can only read text messages for now. Could you type what you need? Golu will see everything you send.';

export async function handleMessage(m, deps = { draftReply, sendText, markReadTyping }) {
  if (!(await firstSeen(m.id))) return { skipped: 'duplicate' };
  if (Date.now() / 1000 - m.ts > 15 * 60) return { skipped: 'stale' }; // don't answer old backlog after downtime

  await deps.markReadTyping(m.id).catch((e) => console.warn('[wa] typing', e.message));

  if (!m.text) {
    await deps.sendText(m.from, NON_TEXT, m.id);
    return { sent: 'non-text' };
  }
  const n = await countToday(m.from);
  if (n > DAILY_CAP()) return { skipped: 'cap' };
  if (n === DAILY_CAP()) {
    await deps.sendText(m.from, 'Thanks for all the messages today! Golu will read this chat and reply personally.', m.id);
    return { sent: 'cap-notice' };
  }

  const history = await getHistory(m.from);
  let out;
  try {
    out = await deps.draftReply(history, m);
  } catch (e) {
    console.error('[wa] claude', e);
    out = { reply: 'Thanks for your message! Golu will get back to you here personally.', handoff: true, lead_summary: `Agent error on: "${m.text.slice(0, 120)}"` };
  }
  await deps.sendText(m.from, out.reply, m.id);
  await saveHistory(m.from, [...history, { role: 'user', text: m.text }, { role: 'assistant', text: out.reply }]);

  const owner = env('OWNER_WHATSAPP');
  if (out.handoff && owner && owner !== m.from) {
    // Business-initiated text only lands if Golu messaged this number in the last 24 h (Meta's rule).
    const note = `New lead +${m.from}${m.name ? ` (${m.name})` : ''}: ${out.lead_summary || m.text.slice(0, 200)}\nwa.me/${m.from}`;
    await deps.sendText(owner, note).catch((e) => console.warn('[wa] owner ping failed (24 h window?)', e.message));
  }
  console.log('[wa] replied', { from: m.from.slice(-4), handoff: out.handoff });
  return { sent: 'reply', ...out };
}
