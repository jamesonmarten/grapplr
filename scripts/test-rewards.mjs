// Runs supabase/schema.sql + supabase/rewards.sql in an in-memory Postgres and checks the rewards rules.
// npm i --no-save @electric-sql/pglite && node scripts/test-rewards.mjs
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

const root = new URL('../', import.meta.url)
const db = new PGlite()

// Minimal stand-ins for what Supabase provides.
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create publication supabase_realtime;
  grant usage on schema public, auth to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on sequences to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`)
await db.exec(await readFile(new URL('supabase/schema.sql', root), 'utf8'))
const rewards = await readFile(new URL('supabase/rewards.sql', root), 'utf8')
await db.exec(rewards)
await db.exec(rewards) // safe to re-run

const U = Object.fromEntries(['ana', 'ben', 'cal', 'dee', 'eve', 'fay', 'gus', 'owner'].map((n, i) => [n, `00000000-0000-0000-0000-00000000000${i + 1}`]))
for (const [name, id] of Object.entries(U)) {
  await db.query('insert into auth.users (id) values ($1)', [id])
  await db.query('insert into profiles (uid, data) values ($1, $2)', [id, { name }])
}
const GYM = 'osm-node-1'
await db.query("insert into gyms (id, owner_uid, data) values ($1, $2, '{}')", [GYM, U.owner])
await db.query("insert into gyms (id, owner_uid, data) values ('home-made', $1, '{}')", [U.eve])

const as = async (uid, sql, params = []) => {
  await db.exec(`select set_config('test.uid', '${uid ?? ''}', false)`)
  return db.query(sql, params)
}
const fails = async (uid, sql, params, re) => {
  await assert.rejects(as(uid, sql, params), (e) => (re.test(e.message) ? true : assert.fail(`expected ${re}, got: ${e.message}`)))
}
const today = new Date().toISOString().slice(0, 10)
const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10)
let n = 0
async function session(uid, data = {}) {
  const id = `s${++n}`
  await db.query('insert into sessions (id, uid, data) values ($1, $2, $3)', [id, uid, { date: today, duration: 60, type: 'Class', gymId: GYM, ...data }])
  return id
}
const request = (uid, sid, partner = null, gym = null) =>
  as(uid, 'select * from request_session_points($1, $2, $3)', [sid, partner, gym]).then((r) => r.rows[0])
const decide = (uid, id, yes = true) => as(uid, 'select * from decide_session_points($1, $2)', [id, yes]).then((r) => r.rows[0])
const balance = (uid) => as(uid, 'select my_points() as p').then((r) => r.rows[0].p.balance)
const results = []
const test = async (name, fn) => {
  await fn()
  results.push(name)
}

await test('partner confirms a session for 10 points', async () => {
  const r = await request(U.ana, await session(U.ana), U.ben)
  assert.equal(r.status, 'pending')
  const d = await decide(U.ben, r.id)
  assert.equal(d.points, 10)
  assert.equal(await balance(U.ana), 10)
})

await test('member cannot confirm own session or a request meant for someone else', async () => {
  const sid = await session(U.ana)
  await fails(U.ana, 'select request_session_points($1, $2, null)', [sid, U.ana], /own session/)
  const r = await request(U.ana, sid, U.cal)
  await fails(U.ana, 'select decide_session_points($1, true)', [r.id], /own session/)
  await fails(U.dee, 'select decide_session_points($1, true)', [r.id], /isn’t yours/)
  await decide(U.cal, r.id)
})

await test('daily cap: third session in a day earns 0', async () => {
  assert.equal(await balance(U.ana), 20)
  const r = await request(U.ana, await session(U.ana), U.dee)
  const d = await decide(U.dee, r.id)
  assert.equal(d.points, 0)
  assert.equal(d.note, 'daily cap')
  assert.equal(await balance(U.ana), 20)
})

await test('same partner earns once per day', async () => {
  const r1 = await request(U.fay, await session(U.fay), U.gus)
  await decide(U.gus, r1.id)
  const r2 = await request(U.fay, await session(U.fay), U.gus)
  const d = await decide(U.gus, r2.id)
  assert.equal(d.points, 0)
  assert.equal(d.note, 'same partner today')
})

await test('same partner earns at most 3 times per 7 days', async () => {
  for (const ago of [1, 2]) {
    const r = await request(U.fay, await session(U.fay, { date: daysAgo(ago) }), U.gus)
    assert.equal((await decide(U.gus, r.id)).points, 10)
  }
  const r = await request(U.fay, await session(U.fay, { date: daysAgo(3) }), U.gus)
  const d = await decide(U.gus, r.id)
  assert.equal(d.points, 0)
  assert.equal(d.note, 'same partner this week')
})

await test('a confirmer can confirm 5 partner sessions per 24 hours', async () => {
  const members = [U.ana, U.cal, U.dee, U.fay, U.gus, U.owner]
  const ids = []
  for (const m of members) ids.push((await request(m, await session(m, { date: daysAgo(5) }), U.eve)).id)
  for (const id of ids.slice(0, 5)) await decide(U.eve, id)
  await fails(U.eve, 'select decide_session_points($1, true)', [ids[5]], /5 sessions in the last 24 hours/)
})

await test('session rules: too short, too old, already earned, already waiting', async () => {
  await fails(U.ben, 'select request_session_points($1, $2, null)', [await session(U.ben, { duration: 10 }), U.ana], /at least 20 minutes/)
  await fails(U.ben, 'select request_session_points($1, $2, null)', [await session(U.ben, { date: daysAgo(9) }), U.ana], /last 7 days/)
  const sid = await session(U.ben)
  const r = await request(U.ben, sid, U.ana)
  await fails(U.ben, 'select request_session_points($1, $2, null)', [sid, U.cal], /already waiting/)
  await decide(U.ana, r.id)
  await fails(U.ben, 'select request_session_points($1, $2, null)', [sid, U.cal], /already earned/)
  await fails(U.cal, 'select request_session_points($1, $2, null)', [sid, U.ana], /not found/)
})

await test('declined request can be sent to someone else', async () => {
  const sid = await session(U.ben, { date: daysAgo(1) })
  const r = await request(U.ben, sid, U.cal)
  assert.equal((await decide(U.cal, r.id, false)).status, 'declined')
  const again = await request(U.ben, sid, U.dee)
  assert.equal(again.status, 'pending')
  assert.equal((await decide(U.dee, again.id)).points, 10)
})

await test('blocked members cannot confirm each other', async () => {
  await db.query('insert into blocks (from_uid, to_uid) values ($1, $2)', [U.ben, U.gus])
  await fails(U.ben, 'select request_session_points($1, $2, null)', [await session(U.ben, { date: daysAgo(2) }), U.gus], /can’t confirm/)
})

await test('gym owner confirms a session at their claimed gym', async () => {
  const r = await request(U.cal, await session(U.cal, { date: daysAgo(1) }), null, GYM)
  await fails(U.dee, 'select decide_session_points($1, true)', [r.id], /isn’t yours/)
  assert.equal((await decide(U.owner, r.id)).points, 10)
})

await test('gym route needs the session gym and a claimed directory gym', async () => {
  await fails(U.cal, 'select request_session_points($1, null, $2)', [await session(U.cal), 'osm-other'], /gym you trained at/)
  await fails(U.cal, 'select request_session_points($1, null, $2)', [await session(U.cal, { gymId: 'home-made' }), 'home-made'], /hasn’t claimed/)
  // Setting yourself as an instructor in your own profile doesn't make you gym staff.
  await db.query(`update profiles set data = data || '{"role":"instructor","gymId":"${GYM}"}' where uid = $1`, [U.dee])
  const r = await request(U.ana, await session(U.ana, { date: daysAgo(3) }), null, GYM)
  await fails(U.dee, 'select decide_session_points($1, true)', [r.id], /isn’t yours/)
})

await test('members cannot write points or confirmations directly', async () => {
  await db.exec("select set_config('test.uid', '" + U.ana + "', false); set role authenticated")
  await assert.rejects(db.query('insert into point_ledger (uid, delta, reason) values ($1, 1000, $2)', [U.ana, 'adjust']), /permission denied/)
  await assert.rejects(db.query("update session_confirmations set points = 999"), /permission denied/)
  await assert.rejects(db.query('insert into redemptions (uid, item_id, kind, title, cost) values ($1, $2, $3, $4, 0)', [U.ana, 'badge-mat-rat', 'badge', 'x']), /permission denied/)
  const others = await db.query('select * from point_ledger where uid <> $1', [U.ana])
  assert.equal(others.rows.length, 0)
  await db.exec('reset role')
})

await test('no way to send points to another member', async () => {
  const fns = await db.query("select proname from pg_proc where pronamespace = 'public'::regnamespace and proname ~ '(transfer|send|gift)_?points?'")
  assert.equal(fns.rows.length, 0)
})

await test('not enough points to redeem', async () => {
  assert.equal(await balance(U.ben), 20)
  await fails(U.ben, "select redeem_reward('badge-mat-rat')", [], /need 30 more points/)
})

await test('spend rules', async () => {
  // Give fay 600 points through the admin-only ledger (service role in production).
  await db.query("insert into point_ledger (uid, delta, reason) values ($1, 600, 'adjust')", [U.fay])
  const start = await balance(U.fay)
  await as(U.fay, "select redeem_reward('badge-mat-rat')")
  await fails(U.fay, "select redeem_reward('badge-mat-rat')", [], /already have/)
  const f1 = (await as(U.fay, "select * from redeem_reward('featured-7')")).rows[0]
  const f2 = (await as(U.fay, "select * from redeem_reward('featured-7')")).rows[0]
  assert.equal(Number(f2.starts_at), Number(f1.expires_at))
  assert.equal(await balance(U.fay), start - 450)
  const feat = await as(U.ana, 'select * from featured_members()')
  assert.deepEqual(feat.rows.map((r) => r.featured_members), [U.fay])
  await fails(U.fay, "select redeem_reward('badge-iron-lungs')", [], /need \d+ more points/)
  const badges = (await as(U.ana, 'select member_badges($1) as b', [U.fay])).rows[0].b
  assert.deepEqual(badges.map((b) => b.title), ['Mat Rat'])
})

await test('gym perks: owner creates, member redeems a code, owner marks it used', async () => {
  await db.exec("select set_config('test.uid', '" + U.owner + "', false); set role authenticated")
  await db.query("insert into reward_items (id, kind, gym_id, title, cost, stock, created_by) values ('perk-1', 'perk', $1, 'Free drop-in', 100, 1, $2)", [GYM, U.owner])
  await db.exec("select set_config('test.uid', '" + U.dee + "', false)")
  await assert.rejects(db.query("insert into reward_items (kind, gym_id, title, cost, created_by) values ('perk', $1, 'Fake', 10, $2)", [GYM, U.dee]), /row-level security/)
  await assert.rejects(db.query("insert into reward_items (kind, title, cost, created_by) values ('badge', 'Free badge', 10, $1)", [U.dee]), /row-level security/)
  await db.exec('reset role')
  await db.query("insert into point_ledger (uid, delta, reason) values ($1, 200, 'adjust')", [U.gus])
  const red = (await as(U.gus, "select * from redeem_reward('perk-1')")).rows[0]
  assert.match(red.code, /^[2-9A-F]{6}$/)
  await fails(U.gus, "select redeem_reward('perk-1')", [], /current code/)
  await fails(U.dee, 'select use_redemption($1)', [red.code], /No code/)
  assert.equal((await as(U.owner, 'select * from use_redemption($1)', [red.code.toLowerCase()])).rows[0].status, 'used')
  await fails(U.owner, 'select use_redemption($1)', [red.code], /already used/)
  await fails(U.gus, "select redeem_reward('perk-1')", [], /sold out/)
})

await test('deleting a confirmed session keeps the points and the daily cap', async () => {
  const sid = await session(U.dee, { date: daysAgo(4) })
  const r = await request(U.dee, sid, U.ana)
  await decide(U.ana, r.id)
  const bal = await balance(U.dee)
  await db.query('delete from sessions where id = $1', [sid])
  assert.equal(await balance(U.dee), bal)
  const kept = await db.query('select status, session_id from session_confirmations where id = $1', [r.id])
  assert.deepEqual(kept.rows[0], { status: 'confirmed', session_id: null })
})

for (const name of results) console.log(`✓ ${name}`)
console.log(`\n${results.length} rewards checks passed`)
