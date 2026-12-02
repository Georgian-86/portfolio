// Short memory per chat, de-duplication of Meta's webhook retries, and a daily cap per sender.
// Uses Upstash Redis (REST) when UPSTASH_REDIS_REST_URL / _TOKEN are set (free tier via the
// Vercel Marketplace); otherwise falls back to in-memory maps, which only last while one
// serverless instance stays warm.
const env = (k) => globalThis.process.env[k];
const HISTORY_TURNS = 12;
const HISTORY_TTL = 7 * 24 * 3600;

const mem = { kv: new Map() };
const now = () => Date.now() / 1000;
const memGet = (k) => {
  const e = mem.kv.get(k);
  if (!e) return null;
  if (e.exp && e.exp < now()) { mem.kv.delete(k); return null; }
  return e.v;
};
const memSet = (k, v, ttl) => mem.kv.set(k, { v, exp: ttl ? now() + ttl : 0 });

async function redis(...cmd) {
  const res = await fetch(env('UPSTASH_REDIS_REST_URL'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('UPSTASH_REDIS_REST_TOKEN')}` },
    body: JSON.stringify(cmd),
  });
  if (!res.ok) throw new Error(`Redis ${res.status}`);
  return (await res.json()).result;
}
const useRedis = () => Boolean(env('UPSTASH_REDIS_REST_URL') && env('UPSTASH_REDIS_REST_TOKEN'));

/** True the first time a message id is seen, false on Meta's retries. */
export async function firstSeen(id) {
  const k = `wa:seen:${id}`;
  if (useRedis()) return (await redis('SET', k, '1', 'NX', 'EX', 86400)) === 'OK';
  if (memGet(k)) return false;
  memSet(k, 1, 86400);
  return true;
}

/** Counts today's messages from a sender; returns the new count. */
export async function countToday(from) {
  const k = `wa:count:${from}:${new Date().toISOString().slice(0, 10)}`;
  if (useRedis()) {
    const n = await redis('INCR', k);
    if (n === 1) await redis('EXPIRE', k, 2 * 86400);
    return n;
  }
  const n = (memGet(k) ?? 0) + 1;
  memSet(k, n, 2 * 86400);
  return n;
}

export async function getHistory(from) {
  const k = `wa:hist:${from}`;
  const raw = useRedis() ? await redis('GET', k) : memGet(k);
  try { return raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : []; } catch { return []; }
}

export async function saveHistory(from, turns) {
  const k = `wa:hist:${from}`;
  const kept = turns.slice(-HISTORY_TURNS * 2);
  if (useRedis()) await redis('SET', k, JSON.stringify(kept), 'EX', HISTORY_TTL);
  else memSet(k, kept, HISTORY_TTL);
}

export const _reset = () => mem.kv.clear(); // tests only
