// Stripe webhook → keeps public.featured_gyms in sync with Featured subscriptions.
// Events: checkout.session.completed, customer.subscription.created/updated/deleted.
import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

export const config = { api: { bodyParser: false } }

async function rawBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  return Buffer.concat(chunks)
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  const { STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, SUPABASE_SERVICE_ROLE_KEY } = process.env
  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
  if (!STRIPE_SECRET_KEY || !STRIPE_WEBHOOK_SECRET || !SUPABASE_SERVICE_ROLE_KEY || !supabaseUrl) return res.status(501).end()

  const stripe = new Stripe(STRIPE_SECRET_KEY)
  let event
  try {
    event = stripe.webhooks.constructEvent(await rawBody(req), req.headers['stripe-signature'], STRIPE_WEBHOOK_SECRET)
  } catch (err) {
    return res.status(400).send(`Webhook signature failed: ${err.message}`)
  }

  let sub
  let email
  if (event.type === 'checkout.session.completed' && event.data.object.subscription) {
    sub = await stripe.subscriptions.retrieve(event.data.object.subscription)
    email = event.data.object.customer_details?.email
  } else if (event.type.startsWith('customer.subscription.')) {
    sub = event.data.object
  }
  const gymId = sub?.metadata?.gymId
  if (!gymId) return res.status(200).json({ ignored: event.type })

  // Newer Stripe API versions report the billing period on subscription items.
  const periodEnd = sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end ?? 0
  const row = {
    gym_id: gymId,
    status: event.type === 'customer.subscription.deleted' ? 'canceled' : sub.status,
    current_period_end: periodEnd * 1000,
    stripe_customer_id: typeof sub.customer === 'string' ? sub.customer : sub.customer?.id,
    stripe_subscription_id: sub.id,
    updated_at: Date.now(),
    ...(email && { email }),
  }
  const db = createClient(supabaseUrl, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
  const { error } = await db.from('featured_gyms').upsert(row)
  if (error) return res.status(500).json({ error: error.message })
  res.status(200).json({ ok: true })
}
