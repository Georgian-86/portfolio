// WhatsApp Cloud API webhook: https://<site>/api/whatsapp
// GET  = Meta's one-time verification (hub.challenge), or a config health check.
// POST = incoming messages. We answer Meta with 200 at once and reply in the background,
//        so slow model calls never trigger Meta's retries.
import { waitUntil } from '@vercel/functions';
import { validSignature, incoming } from '../server/whatsapp/cloud.js';
import { handleMessage } from '../server/whatsapp/handle.js';

export const maxDuration = 60;
const env = (k) => globalThis.process.env[k];

export function GET(request) {
  const q = new URL(request.url).searchParams;
  if (q.get('hub.mode') === 'subscribe') {
    const ok = env('WA_VERIFY_TOKEN') && q.get('hub.verify_token') === env('WA_VERIFY_TOKEN');
    return new Response(ok ? q.get('hub.challenge') : 'Forbidden', { status: ok ? 200 : 403 });
  }
  const has = (k) => Boolean(env(k));
  return Response.json({
    agent: 'whatsapp',
    configured: {
      verifyToken: has('WA_VERIFY_TOKEN'), appSecret: has('WA_APP_SECRET'), accessToken: has('WA_ACCESS_TOKEN'),
      phoneNumberId: has('WA_PHONE_NUMBER_ID'), anthropic: has('ANTHROPIC_API_KEY'),
      memory: has('UPSTASH_REDIS_REST_URL') ? 'redis' : 'in-memory', ownerPing: has('OWNER_WHATSAPP'),
    },
    model: env('WA_MODEL') || 'claude-opus-5-5',
  });
}

export async function POST(request) {
  const raw = await request.text();
  if (!validSignature(raw, request.headers.get('x-hub-signature-256'))) {
    return new Response('Bad signature', { status: 401 });
  }
  let payload;
  try { payload = JSON.parse(raw); } catch { return new Response('Bad JSON', { status: 400 }); }

  const work = incoming(payload).map((m) =>
    handleMessage(m).catch((e) => console.error('[wa] handle', e)),
  );
  if (work.length) waitUntil(Promise.all(work));
  return new Response('OK', { status: 200 });
}
