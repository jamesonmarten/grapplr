// Creates (or resets) the App Store / Google Play reviewer login with a completed profile.
// Usage: node scripts/create-review-account.mjs [email]
// Needs VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local. Prints the password once; paste it into the review notes.
import { randomBytes } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { loadEnv } from 'vite'

const env = loadEnv('production', process.cwd(), '')
const url = env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !serviceKey) {
  console.error('Set VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.')
  process.exit(1)
}

const email = process.argv[2] ?? 'appreview@grapplr.org'
const password = `Oss-${randomBytes(9).toString('base64url')}`
const admin = createClient(url, serviceKey, { auth: { persistSession: false } })

const { data: list, error: listError } = await admin.auth.admin.listUsers({ perPage: 1000 })
if (listError) throw listError
let user = list.users.find((u) => u.email === email)
if (user) {
  const { error } = await admin.auth.admin.updateUserById(user.id, { password, email_confirm: true })
  if (error) throw error
} else {
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
  if (error) throw error
  user = data.user
}

const profile = {
  name: 'App Review',
  role: 'member',
  belt: 'blue',
  stripes: 2,
  weight: '170–190 lb',
  years: 3,
  disciplines: ['BJJ', 'MMA'],
  focus: ['Gi', 'No-Gi', 'Drilling'],
  availability: ['Evenings', 'Weekends'],
  city: 'Orlando, FL',
  lat: 28.54,
  lng: -81.38,
  bio: 'Reviewer test account.',
}
const { error: profileError } = await admin.from('profiles').upsert({ uid: user.id, data: profile })
if (profileError) throw profileError

console.log(`Reviewer account ready\n  Email:    ${email}\n  Password: ${password}`)
