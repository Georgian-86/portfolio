// WhatsApp Cloud API: webhook signature check and outgoing calls (Graph API).
import { createHmac, timingSafeEqual } from 'node:crypto';

const env = (k, d = '') => globalThis.process.env[k] || d;
const graph = () => `https://graph.facebook.com/${env('WA_GRAPH_VERSION', 'v23.0')}`;

/** Meta signs each webhook POST with the app secret: X-Hub-Signature-256: sha256=<hex>. */
export function validSignature(rawBody, header, secret = env('WA_APP_SECRET')) {
  if (!secret || !header?.startsWith('sha256=')) return false;
  const want = Buffer.from(createHmac('sha256', secret).update(rawBody).digest('hex'));
  const got = Buffer.from(header.slice(7));
  return want.length === got.length && timingSafeEqual(want, got);
}

async function call(body, phoneId = env('WA_PHONE_NUMBER_ID')) {
  const res = await fetch(`${graph()}/${phoneId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('WA_ACCESS_TOKEN')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', ...body }),
  });
  if (!res.ok) throw new Error(`WhatsApp API ${res.status}: ${await res.text()}`);
  return res.json();
}

/** Blue ticks plus the "typing…" bubble while the reply is written. */
export const markReadTyping = (messageId) =>
  call({ status: 'read', message_id: messageId, typing_indicator: { type: 'text' } });

export const sendText = (to, text, replyTo) =>
  call({
    to, type: 'text', text: { body: text.slice(0, 4096), preview_url: true },
    ...(replyTo ? { context: { message_id: replyTo } } : {}),
  });

/** Flattens a webhook payload into the incoming messages it carries (status updates are skipped). */
export function incoming(payload) {
  const out = [];
  for (const entry of payload?.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const v = change.value ?? {};
      if (v.metadata?.phone_number_id && env('WA_PHONE_NUMBER_ID') && v.metadata.phone_number_id !== env('WA_PHONE_NUMBER_ID')) continue;
      const names = Object.fromEntries((v.contacts ?? []).map((c) => [c.wa_id, c.profile?.name ?? '']));
      for (const m of v.messages ?? []) {
        const text =
          m.type === 'text' ? m.text?.body
          : m.type === 'button' ? m.button?.text
          : m.type === 'interactive' ? (m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title)
          : null;
        out.push({ id: m.id, from: m.from, name: names[m.from] ?? '', type: m.type, text, ts: Number(m.timestamp) });
      }
    }
  }
  return out;
}
