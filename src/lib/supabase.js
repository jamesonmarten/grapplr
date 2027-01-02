import { createClient } from '@supabase/supabase-js'
import { appUrl } from './links.js'

const env = import.meta.env
const supabaseUrl = env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = env.VITE_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})

const must = ({ data, error }) => {
  if (error) throw error
  return data
}

// Refetch on any change to the given tables; RLS decides what each user receives.
function live(tables, load, cb) {
  let active = true
  const refresh = () => load().then((v) => active && cb(v)).catch(console.error)
  const channel = supabase.channel(`live-${crypto.randomUUID()}`)
  for (const [table, filter] of tables) {
    channel.on('postgres_changes', { event: '*', schema: 'public', table, ...(filter && { filter }) }, refresh)
  }
  channel.subscribe()
  refresh()
  return () => {
    active = false
    supabase.removeChannel(channel)
  }
}

const toProfile = (r) => r && { ...r.data, uid: r.uid }
const toGym = (r) => r && { ...r.data, id: r.id, ownerUid: r.owner_uid ?? '', createdAt: r.created_at }
const toEvent = (r) => ({ ...r.data, id: r.id, hostUid: r.host_uid, rsvps: r.rsvps, createdAt: r.created_at })
const toRating = (r) => ({ from: r.from_uid, to: r.to_uid, stars: r.stars, note: r.note, at: r.at })
const toSession = (r) => ({ ...r.data, id: r.id, uid: r.uid, at: r.at })
const toSpot = (r) => ({ ...r.data, id: r.id, hostUid: r.host_uid, status: r.status, name: r.name, createdAt: r.created_at })
const toRequest = (r) => ({ ...r.data, id: r.id, from: r.from_uid, hostUid: r.host_uid ?? '', placeId: r.place_id, status: r.status, note: r.note, at: r.at })
const toClaim = (r) => r && { ...r.data, id: r.id, gymId: r.gym_id, uid: r.uid, status: r.status, name: r.name, email: r.email, phone: r.phone, at: r.at }
const toPost = (r) => ({
  ...r.data,
  id: r.id,
  uid: r.uid,
  text: r.text,
  at: r.at,
  reactions: Object.fromEntries((r.post_reactions ?? []).map((x) => [x.uid, true])),
  comments: [...(r.post_comments ?? [])].sort((a, b) => a.at - b.at),
})

export const mode = 'supabase'

// Auth
const toUser = (u) => u && { uid: u.id, email: u.email, name: u.user_metadata?.full_name ?? u.user_metadata?.name ?? '' }

// A stored session can outlive its account (deleted user, project reset). The JWT still parses locally,
// so confirm with the server and sign out instead of failing later on foreign-key errors.
async function validSession(session) {
  if (!session) return null
  const { data, error } = await supabase.auth.getUser()
  if (data?.user) return data.user
  if (error && (error.status === 401 || error.status === 403 || /not.*exist|not found/i.test(error.message))) {
    await supabase.auth.signOut({ scope: 'local' })
    return null
  }
  return session.user
}

export function onAuthChange(cb) {
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'TOKEN_REFRESHED') return
    // Defer so the callback can query Supabase without deadlocking the auth lock.
    setTimeout(async () => cb(toUser(event === 'INITIAL_SESSION' ? await validSession(session) : session?.user)), 0)
  })
  return () => data.subscription.unsubscribe()
}

const sessionGone = async () => {
  await supabase.auth.signOut({ scope: 'local' })
  return Object.assign(new Error('Your session has expired. Please sign in again.'), { code: 'session_expired' })
}

export async function signInWithSocial(provider) {
  // Supabase's OAuth redirect would otherwise land on a JSON error when a provider is disabled.
  const response = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/auth/v1/settings`, {
    headers: { apikey: supabaseKey },
    cache: 'no-store',
  })
  if (!response.ok) throw new Error(`Could not check sign-in availability (${response.status}).`)
  const { external } = await response.json()
  if (external?.[provider] === false) {
    throw Object.assign(new Error('This sign-in provider is not enabled.'), { code: 'provider_disabled' })
  }
  if (external?.[provider] !== true) throw new Error('Could not check sign-in availability.')
  return must(await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: appUrl('/login') } }))
}

export const signInWithEmail = async (email, password) => must(await supabase.auth.signInWithPassword({ email, password }))

export async function signUpWithEmail(email, password) {
  const data = must(await supabase.auth.signUp({ email, password, options: { emailRedirectTo: appUrl('/login') } }))
  if (!data.session) throw Object.assign(new Error('Check your email to confirm your account, then sign in.'), { code: 'confirm_email' })
  return data
}

export const signOut = async () => must(await supabase.auth.signOut())

// Profiles
export const getProfile = async (uid) => toProfile(must(await supabase.from('profiles').select('uid, data').eq('uid', uid).maybeSingle()))
export const listProfiles = async () => must(await supabase.from('profiles').select('uid, data')).map(toProfile)

export async function saveProfile(uid, data) {
  const { data: saved, error } = await supabase.rpc('save_profile', { patch: data })
  // 23503 = foreign key violation: the signed-in account no longer exists.
  if (error?.code === '23503') throw await sessionGone()
  if (error) throw error
  return { ...saved, uid }
}

// Matching
export async function getSwipedIds(uid) {
  const [likes, passes] = await Promise.all([
    supabase.from('likes').select('to_uid').eq('from_uid', uid),
    supabase.from('passes').select('target_uid').eq('uid', uid),
  ])
  return [...must(likes).map((l) => l.to_uid), ...must(passes).map((p) => p.target_uid)]
}

export async function swipe(uid, targetUid, liked) {
  if (!liked) {
    must(await supabase.from('passes').upsert({ uid, target_uid: targetUid }, { ignoreDuplicates: true }))
    return { match: false }
  }
  must(await supabase.from('likes').upsert({ from_uid: uid, to_uid: targetUid, at: Date.now() }, { ignoreDuplicates: true }))
  const back = must(await supabase.from('likes').select('from_uid').eq('from_uid', targetUid).eq('to_uid', uid).maybeSingle())
  return { match: Boolean(back) }
}

export async function getMatches(uid) {
  const [sent, received] = await Promise.all([
    supabase.from('likes').select('to_uid').eq('from_uid', uid),
    supabase.from('likes').select('from_uid').eq('to_uid', uid),
  ])
  const liked = new Set(must(sent).map((l) => l.to_uid))
  const ids = must(received).map((l) => l.from_uid).filter((id) => liked.has(id))
  if (!ids.length) return []
  return must(await supabase.from('profiles').select('uid, data').in('uid', ids)).map(toProfile)
}

// Gyms
export async function listFeatured() {
  const rows = must(
    await supabase.from('featured_gyms').select('gym_id').in('status', ['active', 'trialing', 'past_due']).gt('current_period_end', Date.now()),
  )
  return [...new Set(rows.map((r) => r.gym_id))]
}
// Featured status for one gym (RPC, so billing ids stay private): whether it is paid, and when a free founding/comp period ends.
// Gym owners with a finished claim profile get Featured free through July 2, 2027 (no-op otherwise).
export const claimProfileReward = async () => must(await supabase.rpc('claim_profile_reward')) ?? 0
// Owner-only daily counts for a gym: [{ day, kind, src, n }].
export const getGymStats = async (gymId, days = 90) => must(await supabase.rpc('gym_stats_for', { gid: gymId, days })) ?? []
export async function getFeaturedInfo(gymId) {
  return must(await supabase.rpc('featured_info', { gid: gymId })) ?? null
}
export const listGyms = async () => must(await supabase.from('gyms').select('*')).map(toGym)
export const getGym = async (id) => toGym(must(await supabase.from('gyms').select('*').eq('id', id).maybeSingle()))

// Owners update their own gym (RLS: owner_uid = auth.uid()). Claimed directory gyms store overlay data.
export async function updateGym(_uid, id, patch) {
  const current = must(await supabase.from('gyms').select('data').eq('id', id).single())
  return toGym(must(await supabase.from('gyms').update({ data: { ...current.data, ...patch } }).eq('id', id).select().single()))
}

export async function createGym(uid, data) {
  return toGym(must(await supabase.from('gyms').insert({ owner_uid: uid, data }).select().single()))
}

// Events
export const listEvents = async () => must(await supabase.from('events').select('*')).map(toEvent)

export async function createEvent(uid, data) {
  return toEvent(must(await supabase.from('events').insert({ host_uid: uid, rsvps: [uid], data }).select().single()))
}

export const toggleRsvp = async (eventId, _uid, going) => must(await supabase.rpc('toggle_rsvp', { event_id: eventId, going }))

// Ratings
export const listRatings = async (uid) => must(await supabase.from('ratings').select('*').eq('to_uid', uid)).map(toRating)
export const listRecentRatings = async () =>
  must(await supabase.from('ratings').select('*').order('at', { ascending: false }).limit(200)).map(toRating)

export const rate = async (from, to, stars, note) =>
  must(await supabase.from('ratings').upsert({ from_uid: from, to_uid: to, stars, note, at: Date.now() }))

// Safety
export async function listBlocks(uid) {
  return must(await supabase.from('blocks').select('from_uid, to_uid')).map((b) => (b.from_uid === uid ? b.to_uid : b.from_uid))
}

export const block = async (from, to) => must(await supabase.from('blocks').upsert({ from_uid: from, to_uid: to }, { ignoreDuplicates: true }))
export const report = async (from, to, reason, details) =>
  must(await supabase.from('reports').insert({ from_uid: from, to_id: to, reason, details: details ?? '' }))

export async function deleteAccount() {
  must(await supabase.rpc('delete_my_account'))
  await supabase.auth.signOut()
}

// Training log
export const listSessions = async (uid) => must(await supabase.from('sessions').select('*').eq('uid', uid)).map(toSession)

export async function saveSession(uid, session) {
  const { id, uid: _owner, at, ...data } = session
  const row = { ...(id && { id }), uid, data, at: at ?? Date.now() }
  return toSession(must(await supabase.from('sessions').upsert(row).select().single()))
}

export const deleteSession = async (_uid, id) => must(await supabase.from('sessions').delete().eq('id', id))

// Social posts (realtime)
const loadPosts = async () =>
  must(
    await supabase
      .from('posts')
      .select('id, uid, text, data, at, post_reactions(uid), post_comments(id, uid, text, at)')
      .order('at', { ascending: false })
      .limit(100),
  ).map(toPost)

export const subscribePosts = (cb) => live([['posts'], ['post_reactions'], ['post_comments']], loadPosts, cb)

export async function createPost(uid, post) {
  const { text = '', ...data } = post
  return toPost(must(await supabase.from('posts').insert({ uid, text, data }).select().single()))
}

export async function toggleReaction(postId, uid, on) {
  const table = supabase.from('post_reactions')
  must(on ? await table.upsert({ post_id: postId, uid }, { ignoreDuplicates: true }) : await table.delete().eq('post_id', postId).eq('uid', uid))
}

export const addComment = async (postId, uid, text) => must(await supabase.from('post_comments').insert({ post_id: postId, uid, text }))
export const deletePost = async (postId) => must(await supabase.from('posts').delete().eq('id', postId))

// Gym schedule + check-ins
export async function getSchedule(gymId) {
  return must(await supabase.from('schedules').select('classes').eq('gym_id', gymId).maybeSingle())?.classes ?? []
}

export const saveSchedule = async (gymId, classes) =>
  must(await supabase.from('schedules').upsert({ gym_id: gymId, classes, updated_at: Date.now() }))

export async function listCheckins(gymId, day) {
  return must(await supabase.from('checkins').select('*').eq('gym_id', gymId).eq('day', day)).map((c) => ({ uid: c.uid, gymId: c.gym_id, day: c.day, at: c.at }))
}

export const checkIn = async (uid, gymId, day) =>
  must(await supabase.from('checkins').upsert({ uid, gym_id: gymId, day }, { ignoreDuplicates: true }))

// Gym pricing (member-reported)
const toPrice = (p) => ({ gymId: p.gym_id, uid: p.uid, dropIn: p.drop_in, monthly: p.monthly, openMat: p.open_mat, note: p.note, at: p.at })

export const listGymPrices = async (gymId) =>
  must(await supabase.from('gym_prices').select('*').eq('gym_id', gymId).order('at', { ascending: false })).map(toPrice)

export async function reportGymPrice(uid, gymId, { dropIn = null, monthly = null, openMat = null, note = '' }) {
  return toPrice(must(await supabase.from('gym_prices').insert({ gym_id: gymId, uid, drop_in: dropIn, monthly, open_mat: openMat, note }).select().single()))
}

// Training spots (realtime)
export const subscribeSpots = (_uid, cb) =>
  live([['spots']], async () => must(await supabase.from('spots').select('*')).map(toSpot), cb)

export async function createSpot(uid, spot) {
  const { name, ...data } = spot
  return toSpot(must(await supabase.from('spots').insert({ host_uid: uid, name, data }).select().single()))
}

// Training requests (realtime). RLS returns sent, hosted, and owned-gym requests.
export const subscribeRequests = (uid, cb) =>
  live(
    [['train_requests']],
    async () => {
      const all = must(await supabase.from('train_requests').select('*').order('at', { ascending: false })).map(toRequest)
      return { sent: all.filter((r) => r.from === uid), received: all.filter((r) => r.from !== uid) }
    },
    cb,
  )

export async function requestTraining(uid, request) {
  const { hostUid, placeId, note = '', ...data } = request
  const row = { from_uid: uid, host_uid: hostUid || null, place_id: placeId, note, data }
  return toRequest(must(await supabase.from('train_requests').insert(row).select().single()))
}

export const respondRequest = async (id, status) => must(await supabase.from('train_requests').update({ status }).eq('id', id))

// Gym claims are reviewed manually: select approve_gym_claim('<id>') in the SQL editor.
export const getGymDemand = async (gymId) => must(await supabase.rpc('gym_demand', { gid: gymId })) ?? 0

export async function getMyClaim(uid, gymId) {
  const rows = must(await supabase.from('gym_claims').select('*').eq('uid', uid).eq('gym_id', gymId).order('at', { ascending: false }).limit(1))
  return toClaim(rows[0]) ?? null
}

export async function claimGym(uid, gym, { name, email, phone, ...data }) {
  const row = { gym_id: gym.id, uid, name, email, phone, data: { ...data, gymName: gym.name, gymCity: gym.city ?? '' } }
  return toClaim(must(await supabase.from('gym_claims').insert(row).select().single()))
}

// Messages (realtime)
export const subscribeMessages = (threadId, cb) =>
  live(
    [['messages', `thread_id=eq.${threadId}`]],
    async () =>
      must(await supabase.from('messages').select('*').eq('thread_id', threadId).order('at')).map((m) => ({ id: m.id, from: m.from_uid, text: m.text, at: m.at })),
    cb,
  )

export const sendMessage = async (threadId, from, text) =>
  must(await supabase.from('messages').insert({ thread_id: threadId, from_uid: from, text }))

// Rewards points. All balance changes run in database functions (supabase/rewards.sql).
const toClaim2 = (r) => ({
  id: r.id, sessionId: r.session_id, uid: r.uid, confirmerUid: r.confirmer_uid, gymId: r.gym_id, day: r.day, status: r.status,
  points: r.points, note: r.note, summary: r.summary ?? {}, requestedAt: r.requested_at, decidedAt: r.decided_at,
})
const toItem = (r) => ({ id: r.id, kind: r.kind, gymId: r.gym_id, title: r.title, description: r.description, cost: r.cost, days: r.days, stock: r.stock, icon: r.icon, active: r.active })
const toRedemption = (r) => {
  const expired = r.status === 'issued' && r.expires_at && r.expires_at < Date.now()
  return {
    id: r.id, uid: r.uid, itemId: r.item_id, kind: r.kind, gymId: r.gym_id, title: r.title, cost: r.cost, code: r.code,
    status: expired ? 'expired' : r.status, startsAt: r.starts_at, expiresAt: r.expires_at, usedAt: r.used_at, at: r.at,
  }
}

export const subscribeRewards = (uid, cb) =>
  live(
    [['session_confirmations'], ['point_ledger', `uid=eq.${uid}`], ['redemptions']],
    async () => {
      const [points, claims, redemptions] = await Promise.all([
        supabase.rpc('my_points'),
        supabase.from('session_confirmations').select('*').order('requested_at', { ascending: false }).limit(200),
        supabase.from('redemptions').select('*').order('at', { ascending: false }).limit(200),
      ])
      const all = must(claims).map(toClaim2)
      return {
        points: must(points),
        mine: all.filter((c) => c.uid === uid),
        toConfirm: all.filter((c) => c.uid !== uid),
        redemptions: must(redemptions).map(toRedemption),
      }
    },
    cb,
  )

export async function requestSessionPoints(_uid, sessionId, { partnerUid = null, gymId = null } = {}) {
  return toClaim2(must(await supabase.rpc('request_session_points', { p_session_id: sessionId, p_partner: partnerUid, p_gym: gymId })))
}
export const decideSessionPoints = async (_uid, id, approve) =>
  toClaim2(must(await supabase.rpc('decide_session_points', { p_id: id, p_approve: approve })))
export const listRewardItems = async () => must(await supabase.from('reward_items').select('*').eq('active', true).order('cost')).map(toItem)
export const isRewardsStaff = async (_uid, gymId) => (gymId ? Boolean(must(await supabase.rpc('rewards_gym_staff', { gid: gymId }))) : false)
export const redeemReward = async (_uid, itemId) => toRedemption(must(await supabase.rpc('redeem_reward', { p_item: itemId })))
export const listFeaturedMembers = async () => must(await supabase.rpc('featured_members')).map((r) => (typeof r === 'string' ? r : r.featured_members))
export const listBadges = async (uid) => must(await supabase.rpc('member_badges', { p_uid: uid })) ?? []
export async function createPerk(uid, gymId, { title, description = '', cost, stock = null }) {
  const row = { kind: 'perk', gym_id: gymId, title, description, cost: Number(cost), stock: stock === '' || stock == null ? null : Number(stock), icon: '🎁', created_by: uid }
  return toItem(must(await supabase.from('reward_items').insert(row).select().single()))
}
export const updatePerk = async (_uid, id, patch) => toItem(must(await supabase.from('reward_items').update(patch).eq('id', id).select().single()))
export const useRedemption = async (_uid, code) => toRedemption(must(await supabase.rpc('use_redemption', { p_code: code })))
