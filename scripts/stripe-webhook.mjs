// Usage: node scripts/stripe-webhook.mjs — create the Stripe webhook for grapplr.org and store its signing secret in .env.local (never printed).
import fs from 'node:fs'
import Stripe from 'stripe'

const ENV = '.env.local'
const URL = 'https://grapplr.org/api/stripe-webhook'
const EVENTS = ['checkout.session.completed', 'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted']

let env = fs.readFileSync(ENV, 'utf8')
const key = env.match(/^STRIPE_SECRET_KEY=(.+)$/m)?.[1].trim()
if (!key) throw new Error('STRIPE_SECRET_KEY missing in .env.local')
const stripe = new Stripe(key)

const existing = (await stripe.webhookEndpoints.list({ limit: 100 })).data.filter((w) => w.url === URL)
if (existing.length) {
  console.log(`Found ${existing.length} existing endpoint(s) for ${URL}: ${existing.map((w) => w.id).join(', ')}`)
  console.log('Stripe only reveals a signing secret at creation; deleting and recreating so we can capture it.')
  for (const w of existing) await stripe.webhookEndpoints.del(w.id)
}
const hook = await stripe.webhookEndpoints.create({ url: URL, enabled_events: EVENTS, description: 'Grapplr MMA Connect featured listings' })
env = /^STRIPE_WEBHOOK_SECRET=.*$/m.test(env) ? env.replace(/^STRIPE_WEBHOOK_SECRET=.*$/m, `STRIPE_WEBHOOK_SECRET=${hook.secret}`) : `${env}\nSTRIPE_WEBHOOK_SECRET=${hook.secret}\n`
fs.writeFileSync(ENV, env)
console.log(`Created ${hook.id} (${hook.livemode ? 'live' : 'test'} mode) -> ${URL}; events: ${EVENTS.join(', ')}`)
console.log('Signing secret saved to .env.local')
