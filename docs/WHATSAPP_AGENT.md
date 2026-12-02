# WhatsApp reply agent

A real agent that answers people who message Golu's WhatsApp number from the site.

- **Webhook:** `https://golu-portfolio-one.vercel.app/api/whatsapp` (`api/whatsapp.js`, a Vercel function).
- **Flow:** Meta sends each incoming message → signature checked with the app secret → 200 at once → in the background: blue ticks + "typing…", Claude writes the reply from the site copy (`src/content.js`), it is sent back, and if the person wants a call, a quote or a human, Golu gets a one-line lead note on WhatsApp.
- **Code:** `server/whatsapp/` (`cloud.js` Meta API, `agent.js` prompt + Claude, `handle.js` per-message logic, `store.js` memory/dedupe/daily cap). Tests: `npm run test:api` (no network, no cost).
- **Health check:** open `/api/whatsapp` in a browser; it lists which settings are present (never their values).

## Honesty rules the agent follows
It says it is Golu's AI assistant, never quotes prices, dates or reply times that aren't on the site, and hands those to Golu. Copy changes in `src/content.js` flow into its knowledge on the next deploy.

## Setup (owner, about 20 minutes)
1. **Meta app:** developers.facebook.com → My Apps → Create app → type *Business* → add the **WhatsApp** product. It creates a WhatsApp Business Account and a free test number.
2. **Number:** WhatsApp → API Setup → *Add phone number*. Use a number that is **not** active in the personal WhatsApp app (or use coexistence with your WhatsApp Business app if Meta offers it in the add-number flow). Verify it by SMS/call.
3. **Permanent token:** Business settings → Users → System users → Add (Admin) → Assign assets: your app + WhatsApp account (full control) → *Generate token* with `whatsapp_business_messaging` and `whatsapp_business_management`, never-expiring.
4. **Vercel env vars** (project `golu-portfolio` → Settings → Environment Variables, Production):

   | Name | Value |
   |---|---|
   | `WA_ACCESS_TOKEN` | the system-user token |
   | `WA_PHONE_NUMBER_ID` | API Setup → *Phone number ID* (not the phone number) |
   | `WA_APP_SECRET` | App settings → Basic → App secret |
   | `WA_VERIFY_TOKEN` | any long random string you make up |
   | `ANTHROPIC_API_KEY` | console.anthropic.com → API keys (needs credits) |
   | `OWNER_WHATSAPP` | optional: your own number, digits only, e.g. `9198…`, for lead pings |
   | `WA_MODEL` | optional: `claude-opus-5-5` (default) or `claude-haiku-5-5` |
   | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | optional: Vercel Marketplace → Upstash Redis (free). Gives the agent memory across messages; without it, memory lasts only while one server instance is warm. |

   Redeploy after adding them.
5. **Webhook:** WhatsApp → Configuration → Edit → Callback URL `https://golu-portfolio-one.vercel.app/api/whatsapp`, Verify token = your `WA_VERIFY_TOKEN` → Verify and save → under *Webhook fields* subscribe to **messages**.
6. **Go live:** App dashboard → publish the app (Live mode) and add a payment method in the WhatsApp Manager if Meta asks. Replies to people who message you first (service conversations) are free on Meta's side.
7. **Site:** put the number in `src/content.js` → `brand.whatsapp` so every WhatsApp button opens it.

## Notes
- **Lead pings to Golu** are plain messages, which Meta only delivers if Golu has messaged the agent's number in the last 24 h. If pings stop, send the agent any message from your phone. (A template message would remove this limit; ask if wanted.)
- **Daily cap:** 40 messages per sender per day (`WA_DAILY_CAP`), to protect the API budget.
- **Taking over a chat:** for now Golu replies from the WhatsApp Manager inbox or a coexistence phone app; the agent keeps answering unless the env vars are removed.
