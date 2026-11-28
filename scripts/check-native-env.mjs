// Store builds must never ship in demo mode (seeded fake athletes, data only on-device).
import { loadEnv } from 'vite'

const env = loadEnv('production', process.cwd(), '')
const url = env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL
const key = env.VITE_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY
if (!url || !key) {
  console.error('\n✖ VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set in .env.local before building the iOS/Android apps.\n  Without them the app runs in demo mode, which will be rejected by App Review and Google Play.\n')
  process.exit(1)
}
console.log(`✔ Native build will use Supabase at ${new URL(url).host}`)
