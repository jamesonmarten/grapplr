import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { buildDirectory, STATES } from '../api/_lib/directory.js'
import { AVAILABILITY, BELTS, WEIGHTS } from '../src/lib/constants.js'
import { csvLine } from './lib/csv.mjs'

const args = process.argv.slice(2)
const exportCsv = args.length === 2 && args[0] === '--csv' && /\.csv$/i.test(args[1])
if (args.length && !exportCsv) {
  console.error('Usage: node scripts/seed-local-athletes.mjs [--csv <new-output.csv>]')
  process.exit(1)
}
const PER_STATE = exportCsv ? 50 : 500
const firstNames = ['Alex', 'Amara', 'Andre', 'Ashley', 'Cameron', 'Camila', 'Daniel', 'Delia', 'Elias', 'Gabriela', 'Harper', 'Isaac', 'Jade', 'Jordan', 'Kai', 'Leah', 'Mateo', 'Maya', 'Morgan', 'Nadia', 'Noah', 'Riley', 'Sam', 'Taylor']
const lastNames = ['Alvarez', 'Bennett', 'Brooks', 'Chen', 'Clarke', 'Dawson', 'Diaz', 'Ellis', 'Foster', 'Garcia', 'Harper', 'Kim', 'Lee', 'Lopez', 'Mitchell', 'Nguyen', 'Okafor', 'Ortiz', 'Patel', 'Reed', 'Rivera', 'Silva', 'Thompson', 'Walker']
const styles = [
  [['BJJ'], ['Gi', 'Drilling'], 'Working on guard retention and escapes.'],
  [['BJJ'], ['No-Gi', 'Leg Locks'], 'Prefer technical rounds and positional sparring.'],
  [['BJJ', 'Judo'], ['Gi', 'Judo'], 'Split my time between gi rounds and judo class.'],
  [['BJJ', 'Wrestling'], ['Wrestling', 'No-Gi'], 'Trying to connect my takedowns to top control.'],
  [['BJJ', 'MMA'], ['No-Gi', 'Conditioning'], 'Like open mats and drilling between classes.'],
  [['MMA', 'Muay Thai'], ['Conditioning', 'Drilling'], 'Working on fundamentals and keeping the pace sustainable.'],
  [['Boxing', 'Kickboxing'], ['Hobbyist', 'Conditioning'], 'Mostly here for technique and steady training.'],
]

const directory = JSON.parse(readFileSync(new URL('../public/data/gyms.json', import.meta.url), 'utf8'))
const { states } = buildDirectory(directory)
const codes = Object.keys(STATES).filter((code) => code !== 'DC').sort()
const records = codes.flatMap((state, index) => {
  const cities = [...(states.get(state)?.cities.values() ?? [])]
    .filter(({ lat, lng }) => Number.isFinite(lat) && Number.isFinite(lng))
    .sort((a, b) => b.gyms.length - a.gyms.length || a.name.localeCompare(b.name))
    .slice(0, 12)
  if (!cities.length) throw new Error(`No directory cities with coordinates for ${state}`)
  return Array.from({ length: PER_STATE }, (_, i) => {
    const key = `${state.toLowerCase()}-${String(i + 1).padStart(3, '0')}`
    const bytes = createHash('sha256').update(`grapplr-local-athlete:${key}`).digest()
    const id = bytes.subarray(0, 16).toString('hex')
    const nameIdx = (i * 197 + index * 29) % (firstNames.length * lastNames.length)
    const first = firstNames[nameIdx % firstNames.length]
    const last = lastNames[Math.floor(nameIdx / firstNames.length)]
    const { name: city, lat, lng } = cities[i % cities.length]
    const [disciplines, focus, goal] = styles[bytes[16] % styles.length]
    const years = Math.floor((bytes[17] / 255) ** 2 * 18)
    const belt = BELTS[years < 2 ? 0 : years < 5 ? 1 : years < 8 ? 2 : years < 11 ? 3 : 4].id
    const time = bytes[18] % AVAILABILITY.length
    return {
      uid: id,
      email: `test-athlete-${key}@grapplr.invalid`,
      data: {
        name: `${first} ${last} (Test)`,
        synthetic: true,
        role: 'member',
        city: `${city}, ${state}`,
        lat: Number(lat.toFixed(2)),
        lng: Number(lng.toFixed(2)),
        belt,
        stripes: belt === 'black' ? 0 : bytes[19] % 5,
        weight: WEIGHTS[bytes[20] % WEIGHTS.length],
        years,
        disciplines,
        focus,
        availability: [AVAILABILITY[time], AVAILABILITY[(time + 1 + bytes[21] % 3) % AVAILABILITY.length]],
        bio: `Synthetic test profile. ${goal}`,
      },
    }
  })
})

if (exportCsv) {
  const header = ['fixture_id', 'test_only', 'display_name', 'city', 'state', 'belt', 'stripes', 'years_training', 'weight_class', 'disciplines', 'focus', 'availability', 'bio']
  const rows = records.map(({ uid, data }) => [
    uid, 'YES', data.name, data.city.slice(0, -4), data.city.slice(-2),
    data.belt, data.stripes, data.years, data.weight, data.disciplines.join(' / '),
    data.focus.join(' / '), data.availability.join(' / '), data.bio,
  ])
  writeFileSync(args[1], [header, ...rows].map(csvLine).join('\r\n') + '\r\n', { flag: 'wx' })
  console.log(`Exported ${rows.length} test-only profiles. No database was contacted.`)
  process.exit(0)
}

const payload = Buffer.from(JSON.stringify(records)).toString('base64')
const sql = `
begin;
create temporary table athlete_seed on commit drop as
  select * from jsonb_to_recordset(convert_from(decode('${payload}', 'base64'), 'UTF8')::jsonb)
  as fixture(uid uuid, email text, data jsonb);

insert into auth.users (id, email, aud, role, banned_until, created_at, updated_at, raw_app_meta_data)
select uid, email, 'authenticated', 'authenticated', '9999-12-31 00:00:00+00', now(), now(), '{"grapplr_local_fixture":true}'::jsonb
from athlete_seed
on conflict (id) do nothing;

do $$
begin
  if exists (
    select 1 from athlete_seed s left join auth.users u on u.id = s.uid
    where u.email is distinct from s.email
       or u.banned_until is distinct from '9999-12-31 00:00:00+00'::timestamptz
       or u.raw_app_meta_data->>'grapplr_local_fixture' is distinct from 'true'
  ) then
    raise exception 'Fixture user conflicts with an existing account';
  end if;
end $$;

insert into public.profiles (uid, data)
select uid, data from athlete_seed
on conflict (uid) do update set data = excluded.data;

select right(p.data->>'city', 2) as state, count(*) as profiles
from public.profiles p join athlete_seed s using (uid)
group by 1 order by 1;
commit;
`

// Never load a project URL or credentials from the environment or .env files.
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('PG')))
const result = spawnSync('psql', ['-X', '-w', '-v', 'ON_ERROR_STOP=1', '-h', '127.0.0.1', '-p', '54322', '-U', 'postgres', '-d', 'postgres'], {
  env: { ...env, PGPASSWORD: 'postgres' },
  input: sql,
  stdio: ['pipe', 'inherit', 'inherit'],
})
if (result.error) {
  console.error(`Could not run psql: ${result.error.message}`)
  process.exitCode = 1
} else if (result.status !== 0) {
  console.error(`Local athlete seed failed (exit ${result.status ?? result.signal}).`)
  process.exitCode = 1
}
