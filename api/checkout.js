// POST /api/checkout { gymId, gymName } → { url } for a $4.99/month Featured listing (Stripe Checkout).
import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

const SITE = process.env.SITE_URL ?? 'https://grapplr.org'

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Headers', 'content-type')
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  if (!process.env.STRIPE_SECRET_KEY || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(501).json({ error: 'Featured listings aren’t switched on yet. Check back soon.' })
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body ?? {}
  const gymId = String(body.gymId ?? '')
  const gymName = String(body.gymName ?? '').slice(0, 100)
  if (!/^[\w-]{1,64}$/.test(gymId)) return res.status(400).json({ error: 'Invalid gym' })

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
  // A gym in a free Featured period (founding or comp) renews without overlap: billing starts when the free period ends.
  let trialEnd
  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
  if (supabaseUrl) {
    const db = createClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
    const { data } = await db
      .from('featured_gyms')
      .select('stripe_subscription_id, current_period_end')
      .eq('gym_id', gymId)
      .eq('status', 'active')
      .gt('current_period_end', Date.now() + 3 * 86400000)
    const free = (data ?? []).filter((r) => /^(founding|comp)-/.test(r.stripe_subscription_id)).map((r) => r.current_period_end)
    if (free.length) trialEnd = Math.floor(Math.max(...free) / 1000)
  }
  const page = `${SITE}/feature/${encodeURIComponent(gymId)}`
  const metadata = { gymId, gymName }
  const session = await stripe.checkout.sessions
    .create({
      mode: 'subscription',
      line_items: [
        process.env.STRIPE_PRICE_ID
          ? { price: process.env.STRIPE_PRICE_ID, quantity: 1 }
          : {
              quantity: 1,
              price_data: {
                currency: 'usd',
                unit_amount: 499,
                recurring: { interval: 'month' },
                product_data: { name: 'Featured gym listing', description: gymName || undefined },
              },
            },
      ],
      metadata,
      subscription_data: { metadata, ...(trialEnd && { trial_end: trialEnd }) },
      allow_promotion_codes: true,
      success_url: `${page}?status=success`,
      cancel_url: `${page}?status=cancelled`,
    })
    .catch((err) => console.error(err))
  if (!session?.url) return res.status(502).json({ error: 'Checkout is unavailable right now. Please try again.' })
  res.status(200).json({ url: session.url })
}
