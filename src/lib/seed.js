// Demo roster. Deterministic so every visitor sees the same people.
import { METROS } from './metros.js'
import PHOTO_CREDITS from '../data/photo-credits.json'

function at(weekday, hour, minute = 0, extraWeeks = 0) {
  const d = new Date()
  d.setDate(d.getDate() + (((weekday - d.getDay() + 7) % 7) || 7) + extraWeeks * 7)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

const daysAgo = (n) => Date.now() - n * 86400e3

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = rng(1337)
const pick = (arr) => arr[Math.floor(rand() * arr.length)]
const int = (min, max) => min + Math.floor(rand() * (max - min + 1))
const sample = (arr, n) => [...arr].sort(() => rand() - 0.5).slice(0, n)
const jitter = (v) => +(v + (rand() - 0.5) * 0.06).toFixed(2)
const photo = (g, n) => `/fighters/${g}${String(n).padStart(2, '0')}.webp`

export const SEED_GYMS = [
  { id: 'g-longwood', name: 'Longwood Jiu-Jitsu Collective', city: 'Longwood, FL', lat: 28.7, lng: -81.35, openMats: 'Sat 10:00am', disciplines: ['BJJ'], description: 'Family-first academy off 434. Gi and no-gi for all levels — beginners welcome every night.' },
  { id: 'g-orlando', name: 'Orlando Grappling Co.', city: 'Orlando, FL', lat: 28.55, lng: -81.37, openMats: 'Sun 11:00am', disciplines: ['BJJ', 'Wrestling'], description: 'Mills 50 competition team with a big hobbyist crew. Strong wrestling-based no-gi program.' },
  { id: 'g-winterpark', name: 'Winter Park Submission Club', city: 'Winter Park, FL', lat: 28.6, lng: -81.34, openMats: 'Fri 6:30pm', disciplines: ['BJJ'], description: 'Leg-lock heavy no-gi club with a laid-back, sweat-together vibe.' },
  { id: 'g-sanford', name: 'Sanford Mat Society', city: 'Sanford, FL', lat: 28.8, lng: -81.27, openMats: 'Wed 7:00pm', disciplines: ['BJJ', 'Judo'], description: 'Co-op style gym run by its members near the riverwalk. Drilling-focused, zero ego.' },
  { id: 'g-oviedo', name: 'Oviedo Grappling Academy', city: 'Oviedo, FL', lat: 28.67, lng: -81.21, openMats: 'Sat 1:00pm', disciplines: ['BJJ'], description: 'Early-bird classes, a strong masters division, and plenty of UCF students. Visitors always welcome.' },
  { id: 'g-lakemary', name: 'Lake Mary BJJ Family', city: 'Lake Mary, FL', lat: 28.76, lng: -81.32, openMats: 'Thu 12:00pm', disciplines: ['BJJ'], description: 'Lunch-hour classes for the office crowd and a thriving kids program.' },
  { id: 'g-kissimmee', name: 'Kissimmee Fight Factory', city: 'Kissimmee, FL', lat: 28.29, lng: -81.41, openMats: 'Sat 9:00am', disciplines: ['MMA', 'Muay Thai', 'BJJ'], description: 'Amateur MMA fight team. Hard sparring Tuesdays, technical sparring Thursdays, family on Sundays.' },
  { id: 'g-altamonte', name: 'Altamonte Muay Thai & MMA', city: 'Altamonte Springs, FL', lat: 28.66, lng: -81.39, openMats: 'Sun 2:00pm', disciplines: ['Muay Thai', 'MMA', 'Kickboxing'], description: 'Traditional Muay Thai with a modern MMA program. Pads, clinch, and conditioning that hits different.' },
  { id: 'g-apopka', name: 'Apopka Combat Club', city: 'Apopka, FL', lat: 28.68, lng: -81.51, openMats: 'Tue 7:00pm', disciplines: ['Wrestling', 'MMA', 'BJJ'], description: 'Wrestling room first. If you want to learn to take people down and keep them there, this is home.' },
  { id: 'g-clermont', name: 'Clermont Hills Jiu-Jitsu', city: 'Clermont, FL', lat: 28.55, lng: -81.77, openMats: 'Sat 11:00am', disciplines: ['BJJ'], description: 'Hill-sprint conditioning and old-school pressure passing. Strong women’s program.' },
  { id: 'g-knights', name: 'Knights Grappling Club', city: 'Orlando (UCF), FL', lat: 28.6, lng: -81.2, openMats: 'Mon 8:00pm', disciplines: ['BJJ', 'Wrestling', 'Judo'], description: 'Student-run club by UCF. Free open mats for students, cheap drop-ins for everyone else.' },
  { id: 'g-downtown', name: 'Downtown Orlando Boxing & MMA', city: 'Orlando, FL', lat: 28.54, lng: -81.38, openMats: 'Fri 7:00pm', disciplines: ['Boxing', 'MMA', 'Kickboxing'], description: 'Hands first. Pro and amateur boxers, MMA fight team, and a 6am bootcamp that never sleeps.' },
]

const gymById = Object.fromEntries(SEED_GYMS.map((g) => [g.id, g]))

const person = (p) => ({ seed: true, stripes: 0, role: 'member', disciplines: ['BJJ'], ...p })

const HANDCRAFTED = [
  person({
    uid: 'p-marcus', name: 'Marcus Reyes', nickname: 'Night Train', photo: photo('m', 2), belt: 'blue', stripes: 2, weight: '170–190 lb', gymId: 'g-orlando',
    city: 'Orlando, FL', lat: 28.55, lng: -81.36, focus: ['No-Gi', 'Competition', 'Wrestling'], disciplines: ['BJJ', 'Wrestling'], years: 4,
    availability: ['Evenings', 'Weekends'], likesYou: true,
    bio: 'Prepping for my first big no-gi tournament. Looking for hard rounds, honest feedback, and someone to drag me to morning cardio at Lake Eola.',
    reply: "Oss! I'm at Orlando Grappling most nights — come through Thursday and we'll get rounds in.",
  }),
  person({
    uid: 'p-sara', name: 'Sara Lindqvist', nickname: 'Lasso', photo: photo('w', 1), belt: 'purple', stripes: 1, weight: 'Under 150 lb', gymId: 'g-longwood',
    city: 'Longwood, FL', lat: 28.7, lng: -81.34, focus: ['Gi', 'Drilling', 'Competition'], years: 6,
    availability: ['Early mornings', 'Weekends'], likesYou: true,
    bio: 'Spider guard nerd. Happy to help newer folks with guard retention — I just ask for good drilling reps in return.',
    reply: 'Hey! Saturday open mat in Longwood? I can show you the lasso stuff I mentioned.',
  }),
  person({
    uid: 'p-rafael', name: 'Rafael Souza', nickname: 'Professor', photo: photo('m', 65), role: 'instructor', belt: 'black', stripes: 3, weight: '170–190 lb',
    gymId: 'g-longwood', city: 'Longwood, FL', lat: 28.71, lng: -81.35, focus: ['Gi', 'Self-Defense', 'Competition'], years: 20,
    availability: ['Evenings', 'Weekends'], likesYou: true,
    bio: 'Head coach at Longwood Jiu-Jitsu Collective. 20 years on the mats. Drop-ins and travelers always have a home here.',
    reply: 'Welcome to the family! Come to the 6pm fundamentals class and introduce yourself.',
  }),
  person({
    uid: 'p-devon', name: 'Devon Carter', nickname: 'Big Dev', photo: photo('m', 5), belt: 'white', stripes: 3, weight: '190–210 lb', gymId: 'g-winterpark',
    city: 'Winter Park, FL', lat: 28.6, lng: -81.35, focus: ['No-Gi', 'Hobbyist', 'Conditioning'], years: 1,
    availability: ['Lunch', 'Evenings'], likesYou: true,
    bio: 'Dad of two, rolling to stay sane. Looking for chill, technical rounds and a lunch-hour crew.',
  }),
  person({
    uid: 'p-ana', name: 'Ana Gutierrez', nickname: 'La Tormenta', photo: photo('w', 3), role: 'instructor', belt: 'brown', weight: '150–170 lb', gymId: 'g-sanford',
    city: 'Sanford, FL', lat: 28.8, lng: -81.27, focus: ['Gi', 'Self-Defense', 'Drilling'], disciplines: ['BJJ', 'Judo'], years: 9,
    availability: ['Evenings'], likesYou: false,
    bio: 'Assistant coach and women’s program lead. I love positional sparring and building game plans with people.',
  }),
  person({
    uid: 'p-jordan', name: 'Jordan Kim', nickname: 'Heel Hook', photo: photo('m', 10), belt: 'blue', weight: 'Under 150 lb', gymId: 'g-oviedo',
    city: 'Oviedo, FL', lat: 28.67, lng: -81.2, focus: ['No-Gi', 'Leg Locks', 'Competition'], years: 3,
    availability: ['Early mornings', 'Lunch'], likesYou: true,
    bio: 'UCF grad student and leg lock enthusiast looking for people who want to play the footlock game — safely.',
  }),
  person({
    uid: 'p-mike', name: "Mike O'Brien", nickname: 'The Mountain', photo: photo('m', 64), role: 'instructor', belt: 'black', stripes: 2, weight: '210+ lb', gymId: 'g-orlando',
    city: 'Orlando, FL', lat: 28.54, lng: -81.38, focus: ['Gi', 'Competition', 'Judo'], disciplines: ['BJJ', 'Judo'], years: 18,
    availability: ['Weekends'], likesYou: false,
    bio: "Coach and masters competitor. Big guys: I see you. Let's work.",
  }),
  person({
    uid: 'p-lena', name: 'Lena Park', photo: photo('w', 5), belt: 'white', stripes: 1, weight: 'Under 150 lb', gymId: 'g-longwood',
    city: 'Altamonte Springs, FL', lat: 28.66, lng: -81.37, focus: ['Gi', 'Hobbyist', 'Self-Defense'], years: 1,
    availability: ['Evenings', 'Weekends'], likesYou: true,
    bio: 'Six months in and completely hooked. Looking for training buddies to drill fundamentals with.',
  }),
  person({
    uid: 'p-tre', name: 'Tre Williams', nickname: 'Wrecking Ball', photo: photo('m', 12), belt: 'purple', stripes: 3, weight: '170–190 lb', gymId: 'g-winterpark',
    city: 'Maitland, FL', lat: 28.63, lng: -81.36, focus: ['No-Gi', 'Wrestling', 'Conditioning'], disciplines: ['BJJ', 'Wrestling', 'MMA'], record: '4-1', years: 7,
    availability: ['Early mornings', 'Evenings'], likesYou: true,
    bio: 'Former wrestler turned guard player (sort of). 4-1 as an amateur. Down for wrestle-up drills anytime.',
  }),
  person({
    uid: 'p-nick', name: 'Nick Rossi', photo: photo('m', 15), belt: 'blue', stripes: 4, weight: '190–210 lb', gymId: 'g-sanford',
    city: 'Sanford, FL', lat: 28.79, lng: -81.28, focus: ['Gi', 'No-Gi', 'Drilling'], years: 5,
    availability: ['Lunch', 'Weekends'], likesYou: false,
    bio: 'Purple belt soon (hopefully). Looking for consistent drilling partners on Sundays.',
  }),
  person({
    uid: 'p-maya', name: 'Maya Johnson', nickname: '5AM', photo: photo('w', 7), belt: 'blue', stripes: 1, weight: '150–170 lb', gymId: 'g-lakemary',
    city: 'Lake Mary, FL', lat: 28.76, lng: -81.33, focus: ['Gi', 'Competition', 'Conditioning'], years: 3,
    availability: ['Early mornings'], likesYou: true,
    bio: "5:30am crew captain. If you're up, I'm up.",
  }),
  person({
    uid: 'p-carlos', name: 'Carlos Mendez', nickname: 'El Toro', photo: photo('m', 20), belt: 'brown', stripes: 3, weight: '170–190 lb', gymId: '',
    city: 'Winter Springs, FL', lat: 28.7, lng: -81.28, focus: ['No-Gi', 'Leg Locks', 'Wrestling'], disciplines: ['BJJ', 'MMA'], record: '6-2', years: 10,
    availability: ['Evenings', 'Weekends'], likesYou: true,
    bio: 'Just moved here from Tampa. 6-2 amateur MMA. Looking for a new home gym and a crew to train with.',
  }),
  person({
    uid: 'p-ellie', name: 'Ellie Novak', photo: photo('w', 9), belt: 'white', weight: '150–170 lb', gymId: 'g-orlando',
    city: 'Orlando, FL', lat: 28.56, lng: -81.37, focus: ['Hobbyist', 'Self-Defense', 'Gi'], years: 0,
    availability: ['Lunch'], likesYou: true,
    bio: 'Brand new and a little nervous. Looking for patient partners!',
  }),
]

const MALE = ['Jake', 'Luis', 'Andre', 'Tyler', 'Brandon', 'Kevin', 'Diego', 'Malik', 'Chris', 'Josh', 'Ryan', 'Eric', 'Zach', 'Derek', 'Omar', 'Victor', 'Gabe', 'Isaiah', 'Hector', 'Cole', 'Dante', 'Kyle', 'Javier', 'Austin', 'Terrell', 'Sean', 'Nate', 'Mateo', 'Jalen', 'Bryce', 'Ethan', 'Logan', 'Caleb', 'Xavier', 'Rico', 'Damian', 'Trevor', 'Miles', 'Hunter', 'Andres', 'Paulo', 'Kenji', 'Darius', 'Wes', 'Ray', 'Elijah', 'Owen', 'Sam', 'Leo', 'Marco', 'Dominic', 'Tony', 'Vince', 'Alex', 'Pete', 'Quentin', 'Rashad', 'Brett', 'Felipe']
const FEMALE = ['Jess', 'Bianca', 'Kayla', 'Nina', 'Sofia', 'Taylor', 'Alexis', 'Gabi', 'Destiny', 'Hannah', 'Priya', 'Rosa', 'Brooke', 'Camila', 'Jade', 'Valeria']
const LAST = ['Alvarez', 'Brooks', 'Castillo', 'Dawson', 'Ellis', 'Flores', 'Grant', 'Harper', 'Ibarra', 'Jenkins', 'Knight', 'Lopez', 'Moreno', 'Nguyen', 'Ortiz', 'Pierce', 'Quinn', 'Ramos', 'Santos', 'Torres', 'Vega', 'Walker', 'Young', 'Zamora', 'Bennett', 'Cruz', 'Diaz', 'Fischer', 'Garcia', 'Hayes', 'Jackson', 'Kowalski', 'Lee', 'Mitchell', 'Navarro', 'Owens', 'Patel', 'Rivera', 'Silva', 'Thompson', 'Vasquez', 'Washington', 'Bishop', 'Coleman', 'Delgado', 'Foster', 'Gomez', 'Holt', 'Medina', 'Okafor', 'Reyes', 'Sato']
const NICKNAMES = ['The Hammer', 'Kimura', 'Bulldog', 'Pitbull', 'The Python', 'Ice', 'Tank', 'Spider', 'Hurricane', 'Bones', 'The Gator', 'Smash', 'Lockdown', 'Triangle', 'Iron', 'Blitz', 'The Machine', 'Viper', 'Cobra', 'Storm', 'Sledge', 'Tornado', 'Mako', 'Diesel', 'Flash', 'Choke Artist', 'Rhino', 'Silent', 'Pressure', 'Sandman', 'Buzzsaw', 'Gunner', 'Shark', 'Hitman', 'Lightning']
const CITIES = [
  ['Longwood, FL', 28.7, -81.35], ['Orlando, FL', 28.54, -81.38], ['Winter Park, FL', 28.6, -81.34], ['Sanford, FL', 28.8, -81.27],
  ['Oviedo, FL', 28.67, -81.21], ['Lake Mary, FL', 28.76, -81.32], ['Kissimmee, FL', 28.29, -81.41], ['Altamonte Springs, FL', 28.66, -81.39],
  ['Apopka, FL', 28.68, -81.51], ['Clermont, FL', 28.55, -81.77], ['Winter Springs, FL', 28.7, -81.28], ['Casselberry, FL', 28.68, -81.33],
  ['Maitland, FL', 28.63, -81.36], ['Ocoee, FL', 28.57, -81.54], ['Winter Garden, FL', 28.57, -81.59], ['Deltona, FL', 28.9, -81.26],
]
const GOALS = [
  'Prepping for my first amateur MMA bout.', 'Training for the next big Orlando open.', 'Looking for hard rounds and honest feedback.',
  'Back on the mats after knee rehab and hungry.', 'Building my wrestling so I stop pulling guard.', 'Need sparring partners who go 60%, not 100%.',
  'Chasing my blue belt this year.', 'Cutting to 155 for my next fight.', 'Drilling leg locks every chance I get.',
  'Fight camp starts in six weeks — I need rounds.', 'Dad of three, training to stay sharp.', 'Nurse by day, grappler by night.',
  'UCF student looking for an early-morning crew.', 'Firefighter — I train on my off days.', 'Former high school wrestler finding my guard game.',
  'Muay Thai convert learning the ground game.', 'Teacher by day. Sweep machine by night.', 'Training for the masters division at 41.',
  'Want to compete in gi and no-gi this season.', 'Lost 40 lbs since I started. Not stopping now.',
]
const ASKS = ["Let's drill.", 'Open mat this weekend?', 'Down to roll anytime.', 'Hit me up for Saturday rounds.', 'Iron sharpens iron.', 'No ego, just work.', 'Will trade guard passes for takedowns.', 'Bring the pressure.']
const COACH_BIOS = [
  (g, y) => `Head coach at ${g}. ${y} years on the mats. My job is making you better than me.`,
  (g, y) => `${y} years teaching. Fundamentals, pressure, and showing up. Find me at ${g}.`,
  (g, y) => `Fight team coach at ${g}. ${y} years in combat sports. Amateur fighters, let's build your camp.`,
  (g, y) => `Instructor at ${g}. ${y} years in. Beginners get the same attention as the comp team.`,
]
const FOCUS_BY_DISCIPLINE = {
  BJJ: ['Gi', 'No-Gi', 'Drilling', 'Competition', 'Leg Locks'],
  MMA: ['No-Gi', 'Competition', 'Wrestling', 'Conditioning'],
  'Muay Thai': ['Conditioning', 'Competition', 'Self-Defense'],
  Wrestling: ['Wrestling', 'No-Gi', 'Conditioning'],
  Boxing: ['Conditioning', 'Competition'],
  Judo: ['Gi', 'Judo', 'Drilling'],
  Kickboxing: ['Conditioning', 'Self-Defense'],
}
const WEIGHTS = ['Under 150 lb', '150–170 lb', '170–190 lb', '190–210 lb', '210+ lb']
const AVAIL = ['Early mornings', 'Lunch', 'Evenings', 'Weekends']
const BELT_FOR = (years) => (years < 2 ? 'white' : years < 5 ? 'blue' : years < 8 ? 'purple' : years < 11 ? 'brown' : 'black')
const goalFor = (belt) => pick(GOALS.filter((g) => belt === 'white' || !/blue belt/.test(g)))
const STRIKING = ['MMA', 'Muay Thai', 'Boxing', 'Kickboxing']

function generate() {
  const out = []
  const used = new Set(HANDCRAFTED.map((p) => p.name))
  const menPhotos = Array.from({ length: 67 }, (_, i) => i + 1).filter((n) => ![2, 5, 10, 12, 15, 20, 64, 65].includes(n))
  const womenPhotos = Array.from({ length: 21 }, (_, i) => i + 1).filter((n) => ![1, 3, 5, 7, 9].includes(n))
  const coachGyms = SEED_GYMS.filter((g) => !['g-longwood', 'g-orlando', 'g-sanford'].includes(g.id))
  const roster = [...menPhotos.map((n) => ['m', n]), ...womenPhotos.map((n) => ['w', n])].sort(() => rand() - 0.5)

  roster.forEach(([g, n], i) => {
    let name
    do name = `${pick(g === 'm' ? MALE : FEMALE)} ${pick(LAST)}`
    while (used.has(name))
    used.add(name)
    const coachGym = i < coachGyms.length ? coachGyms[i] : null
    const gym = coachGym ?? (rand() < 0.9 ? pick(SEED_GYMS) : null)
    const years = coachGym ? int(9, 24) : int(0, 12)
    const disciplines = [...new Set([pick(gym?.disciplines ?? ['BJJ']), ...(rand() < 0.4 ? [pick(Object.keys(FOCUS_BY_DISCIPLINE))] : [])])]
    const fights = disciplines.some((d) => STRIKING.includes(d))
    const [cityName, lat, lng] = gym ? [gym.city, gym.lat, gym.lng] : pick(CITIES)
    out.push(
      person({
        uid: `f-${String(i + 1).padStart(3, '0')}`,
        name,
        nickname: rand() < 0.55 ? pick(NICKNAMES) : '',
        photo: photo(g, n),
        role: coachGym ? 'instructor' : 'member',
        belt: BELT_FOR(years),
        stripes: int(0, 4),
        weight: g === 'w' ? pick(WEIGHTS.slice(0, 3)) : pick(WEIGHTS.slice(1)),
        gymId: gym?.id ?? '',
        city: cityName.replace(' (UCF)', ''),
        lat: jitter(lat),
        lng: jitter(lng),
        disciplines,
        focus: sample([...new Set(disciplines.flatMap((d) => FOCUS_BY_DISCIPLINE[d]))], int(2, 3)),
        record: fights && !coachGym && rand() < 0.7 ? `${int(0, 9)}-${int(0, 4)}` : '',
        years,
        availability: sample(AVAIL, int(1, 3)),
        likesYou: rand() < 0.6,
        joinedAt: daysAgo(int(0, 120)),
        bio: coachGym ? pick(COACH_BIOS)(coachGym.name, years) : `${goalFor(BELT_FOR(years))} ${pick(ASKS)}`,
      }),
    )
  })
  return out
}

// Demo athletes in other metros. Intentionally not attached to real directory gyms.
function generateNational() {
  const out = []
  const used = new Set()
  const metros = METROS.filter(([c]) => c !== 'Orlando')
  const head = (g, n) => `/fighters/n${g}${String(n).padStart(3, '0')}.webp`
  const slots = [
    ...Array.from({ length: 96 }, (_, i) => ['m', head('m', i + 1)]),
    ...Array.from({ length: 130 }, (_, i) => ['w', head('w', i + 1)]),
    // Remaining athletes reuse portraits; spread across 44 metros, repeats are never local.
    ...Array.from({ length: 214 }, (_, k) => (rand() < 0.8 ? ['m', head('m', ((k * 37) % 96) + 1)] : ['w', head('w', ((k * 53) % 130) + 1)])),
  ].sort(() => rand() - 0.5)

  slots.forEach(([g, img], i) => {
    let name
    do name = `${pick(g === 'm' ? MALE : FEMALE)} ${pick(LAST)}`
    while (used.has(name))
    used.add(name)
    const [metro, st, lat, lng] = metros[i % metros.length]
    const coach = rand() < 0.08
    const years = coach ? int(8, 22) : int(0, 12)
    const disciplines = [...new Set([rand() < 0.65 ? 'BJJ' : pick(Object.keys(FOCUS_BY_DISCIPLINE)), ...(rand() < 0.35 ? [pick(Object.keys(FOCUS_BY_DISCIPLINE))] : [])])]
    const fights = disciplines.some((d) => STRIKING.includes(d))
    out.push(
      person({
        uid: `n-${String(i + 1).padStart(3, '0')}`,
        name,
        nickname: rand() < 0.45 ? pick(NICKNAMES) : '',
        photo: img,
        role: coach ? 'instructor' : 'member',
        belt: BELT_FOR(years),
        stripes: int(0, 4),
        weight: g === 'w' ? pick(WEIGHTS.slice(0, 3)) : pick(WEIGHTS.slice(1)),
        gymId: '',
        city: `${metro}, ${st}`,
        lat: +(lat + (rand() - 0.5) * 0.4).toFixed(2),
        lng: +(lng + (rand() - 0.5) * 0.4).toFixed(2),
        disciplines,
        focus: sample([...new Set(disciplines.flatMap((d) => FOCUS_BY_DISCIPLINE[d]))], int(2, 3)),
        record: fights && !coach && rand() < 0.6 ? `${int(0, 9)}-${int(0, 4)}` : '',
        years,
        availability: sample(AVAIL, int(1, 3)),
        likesYou: rand() < 0.55,
        joinedAt: daysAgo(int(0, 90)),
        bio: coach
          ? `${years} years teaching ${disciplines[0]}. Privates and small-group sessions around ${metro}. ${pick(ASKS)}`
          : `${goalFor(BELT_FOR(years))} ${pick(ASKS)}`,
      }),
    )
  })
  return out
}

// Real profiles are a mix of headshots, rolling shots, gym and gear photos. Separate RNG keeps the roster itself stable.
const photoRand = rng(4242)
const SCENES = Object.entries(PHOTO_CREDITS)
const ACTION = SCENES.filter(([, c]) => c.tag === 'm')
const AMBIENT = SCENES.filter(([, c]) => c.tag === 'a')
const cursor = { m: 0, a: 0 }

function mixPhoto(p) {
  const female = /\/fighters\/n?w/.test(p.photo ?? '')
  const r = photoRand()
  const pool = !female && r < 0.38 ? 'm' : r < (female ? 0.22 : 0.5) ? 'a' : null
  if (!pool) return p
  const list = pool === 'm' ? ACTION : AMBIENT
  const [id, c] = list[cursor[pool]++ % list.length]
  return { ...p, photo: `/fighters/${id}.webp`, photoCredit: { creator: c.creator, license: c.license, page: c.page } }
}

export const SEED_PROFILES = [
  ...HANDCRAFTED.map((p, i) => ({ ...p, joinedAt: daysAgo(30 + i * 9) })),
  ...generate().map(mixPhoto),
  ...generateNational().map(mixPhoto),
]

const NOTES = {
  instructor: ['Best fundamentals coach around. Every detail matters.', 'Made me feel welcome from day one.', 'Tough but fair — my game leveled up fast.', 'Patient with beginners, great explanations.', 'Cornered me for my first fight. Absolute pro.', 'Classes are organized and the room is safe.'],
  member: ['Safe, technical partner. Taps early, rolls smart.', 'Always pushes the pace. Great for comp prep.', 'Helps the new white belts every class.', 'Controlled sparring partner, zero ego.', 'Shows up every single day. Inspiring.'],
}

function generateRatings() {
  const ratings = []
  const stateOf = (p) => p.city?.split(', ').pop()
  const coaches = SEED_PROFILES.filter((p) => p.role === 'instructor')
  const members = SEED_PROFILES.filter((p) => p.role === 'member')
  for (const target of [...coaches, ...sample(members, 120)]) {
    const nearby = SEED_PROFILES.filter((p) => p.uid !== target.uid && stateOf(p) === stateOf(target))
    const raters = sample(nearby, target.role === 'instructor' ? int(3, 9) : int(1, 4))
    for (const from of raters) {
      ratings.push({ from: from.uid, to: target.uid, stars: rand() < 0.75 ? 5 : 4, note: rand() < 0.7 ? pick(NOTES[target.role]) : '', at: daysAgo(int(1, 90)) })
    }
  }
  return ratings
}

export const SEED_RATINGS = generateRatings()

const SPOT_TEMPLATES = [
  ['Sunday Park Rolls', 'Park / outdoor', 'Sun 9:00am', 'Bring a mat or a towel. No-gi, positional rounds, all levels. Weather permitting.', ['BJJ']],
  ['Garage Mat Club', 'Garage / home mats', 'Tue & Thu 7:00pm', '400 sq ft of mats in my garage. Small group, max 6. Message first — address shared after you’re approved.', ['BJJ', 'Wrestling']],
  ['Rec Center Open Mat', 'Rec center / school', 'Sat 12:00pm', 'Community room with wrestling mats. $5 drop-in covers the room rental.', ['BJJ', 'Judo']],
  ['Early Bird Drilling Crew', 'Garage / home mats', 'Mon/Wed/Fri 6:00am', 'Drilling and light flow rolls before work. Coffee after.', ['BJJ']],
  ['Beach Sparring Session', 'Park / outdoor', 'Sat 8:00am', 'Pad work and light technical sparring outdoors. Gloves required.', ['Muay Thai', 'Boxing']],
  ['Lunch Hour Rolls', 'Other', 'Weekdays 12:00pm', 'Office building gym with puzzle mats. Message for guest pass.', ['BJJ']],
]

export const SEED_SPOTS = METROS.filter((_, i) => i % 3 === 0).map(([metro, st, lat, lng], i) => {
  const [name, type, schedule, description, disciplines] = SPOT_TEMPLATES[i % SPOT_TEMPLATES.length]
  const host = SEED_PROFILES.find((p) => p.city === `${metro}, ${st}` || (metro === 'Orlando' && p.city === 'Orlando, FL'))
  const home = type === 'Garage / home mats'
  return {
    id: `s-${i + 1}`,
    name: `${metro} ${name}`,
    type,
    schedule,
    description,
    disciplines,
    city: `${metro}, ${st}`,
    lat: +(lat + (rand() - 0.5) * 0.12).toFixed(home ? 2 : 4),
    lng: +(lng + (rand() - 0.5) * 0.12).toFixed(home ? 2 : 4),
    approximate: home,
    hostUid: host?.uid ?? '',
    status: 'approved',
    createdAt: daysAgo(int(1, 60)),
  }
})

const uidsAt = (gymId, n) =>
  sample(SEED_PROFILES.filter((p) => (gymId ? p.gymId === gymId : p.city?.endsWith(', FL'))).map((p) => p.uid), n)

export const seedEvents = () => [
  { id: 'e-1', title: '5:30am Shark Tank', type: 'Open Mat', gymId: 'g-lakemary', start: at(2, 5, 30), description: 'Early rounds before work. Coffee after. All belts welcome.', hostUid: 'p-maya', rsvps: ['p-maya', 'p-jordan', ...uidsAt('g-lakemary', 6)] },
  { id: 'e-2', title: 'Seminole County Community Open Mat', type: 'Open Mat', gymId: 'g-longwood', start: at(6, 10), description: 'Every gym, every belt. Bring gi and no-gi gear — we run both.', hostUid: 'p-rafael', rsvps: ['p-rafael', 'p-sara', 'p-lena', 'p-devon', ...uidsAt('', 18)] },
  { id: 'e-3', title: 'Leg Lock Lab', type: 'Drilling', gymId: 'g-winterpark', start: at(4, 18, 30), description: 'Positional rounds from saddle and 50/50. Tap early, tap often.', hostUid: 'p-tre', rsvps: ['p-tre', 'p-jordan', 'p-carlos', ...uidsAt('g-winterpark', 5)] },
  { id: 'e-4', title: 'Sunday Funday Open Mat', type: 'Open Mat', gymId: 'g-orlando', start: at(0, 11), description: 'Relaxed rounds, good music, potluck after.', hostUid: 'p-mike', rsvps: ['p-mike', 'p-marcus', 'p-ellie', ...uidsAt('g-orlando', 8)] },
  { id: 'e-5', title: 'Guard Retention Seminar with Ana Gutierrez', type: 'Seminar', gymId: 'g-sanford', start: at(6, 13, 0, 1), description: 'Two hours on frames, hip escapes, and re-guarding. $20 drop-in, free for members.', hostUid: 'p-ana', rsvps: ['p-ana', 'p-nick', 'p-sara', ...uidsAt('', 12)] },
  { id: 'e-6', title: 'Central Florida Grappling Open', type: 'Competition', gymId: '', location: 'Orlando, FL', start: at(6, 8, 0, 2), description: 'Gi and no-gi divisions for kids, adults, and masters. Register early.', hostUid: 'p-mike', rsvps: ['p-marcus', 'p-jordan', 'p-maya', ...uidsAt('', 34)] },
  { id: 'e-7', title: 'Fight Camp Hard Sparring', type: 'Sparring', gymId: 'g-kissimmee', start: at(2, 19), description: 'Amateur fight team rounds. Mouthpiece, cup, 16oz gloves, shin guards. Coach approval required.', hostUid: uidsAt('g-kissimmee', 1)[0], rsvps: uidsAt('g-kissimmee', 9) },
  { id: 'e-8', title: 'Muay Thai Clinch Clinic', type: 'Seminar', gymId: 'g-altamonte', start: at(6, 15), description: 'Plum, collar ties, knees, and off-balancing. Great for MMA and BJJ folks who want to stand.', hostUid: uidsAt('g-altamonte', 1)[0], rsvps: uidsAt('', 14) },
  { id: 'e-9', title: 'Wrestling for Jiu-Jitsu', type: 'Drilling', gymId: 'g-apopka', start: at(3, 19), description: 'Singles, doubles, and sprawls for grapplers who are tired of pulling guard.', hostUid: uidsAt('g-apopka', 1)[0], rsvps: uidsAt('', 11) },
  { id: 'e-10', title: 'Knights No-Gi Open Mat', type: 'Open Mat', gymId: 'g-knights', start: at(1, 20), description: 'Free for students. $10 drop-in for everyone else. Rounds until they kick us out.', hostUid: uidsAt('g-knights', 1)[0], rsvps: uidsAt('', 22) },
  { id: 'e-11', title: 'Women’s Open Mat', type: 'Open Mat', gymId: 'g-clermont', start: at(0, 10), description: 'All women, all levels, all gyms. Gi or no-gi.', hostUid: 'p-ana', rsvps: ['p-ana', 'p-sara', 'p-maya', 'p-lena', 'p-ellie'] },
  { id: 'e-12', title: 'Friday Night Fights: Rounds + Watch Party', type: 'Sparring', gymId: 'g-downtown', start: at(5, 19), description: 'Technical sparring at 7, fights on the big screen at 9. Bring a friend.', hostUid: uidsAt('g-downtown', 1)[0], rsvps: uidsAt('', 26) },
]

const CLASS_TEMPLATES = [
  ['Mon', '6:00am', 'Early Bird No-Gi', 'All levels'], ['Mon', '6:30pm', 'Fundamentals', 'Beginners'], ['Mon', '7:30pm', 'Advanced Gi', 'Blue belt+'],
  ['Tue', '12:00pm', 'Lunch Rolls', 'All levels'], ['Tue', '6:30pm', 'No-Gi', 'All levels'], ['Wed', '6:30pm', 'Fundamentals', 'Beginners'],
  ['Wed', '7:30pm', 'Competition Team', 'Invite only'], ['Thu', '6:30pm', 'Gi', 'All levels'], ['Fri', '6:30pm', 'Open Mat', 'All levels'],
  ['Sat', '10:00am', 'Open Mat', 'All levels'], ['Sat', '9:00am', 'Kids', 'Ages 6–12'],
]
const STRIKING_CLASSES = [['Mon', '6:00pm', 'Muay Thai Fundamentals', 'All levels'], ['Tue', '7:00pm', 'MMA Sparring', 'Fighters'], ['Thu', '6:00pm', 'Boxing Technique', 'All levels'], ['Sat', '9:00am', 'Fight Team Conditioning', 'All levels']]

export const DEFAULT_SCHEDULES = Object.fromEntries(
  SEED_GYMS.map((g, i) => {
    const base = CLASS_TEMPLATES.filter((_, k) => (k + i) % 3 !== 0)
    const extra = g.disciplines.some((d) => ['MMA', 'Muay Thai', 'Boxing', 'Kickboxing'].includes(d)) ? STRIKING_CLASSES : []
    return [g.id, [...base, ...extra].map(([day, time, title, level]) => ({ day, time, title, level }))]
  }),
)

const postRand = rng(777)
const pPick = (arr) => arr[Math.floor(postRand() * arr.length)]
const POST_TEXT = [
  (n) => `Hit my first ${n} in live rolling today. Months of drilling finally paid off. 🙏`,
  () => 'Shark tank rounds at 6am. Coffee has never tasted better.',
  () => 'Who’s going to the open mat Saturday? Looking for heavyweights to roll with.',
  (n) => `Got caught in a ${n} three times tonight. Back to the drawing board. Tap early, train tomorrow.`,
  () => 'Two stripes today! Huge thanks to my coaches and everyone who rolls with me. Oss.',
  () => 'Drilled half guard sweeps for an hour. My hips hate me. My game loves me.',
  () => 'First competition in 3 weeks. Cutting sugar, adding rounds. Let’s go.',
  () => 'Visited a new gym this week through Grapplr — super welcoming crew. Highly recommend dropping in.',
  (n) => `Positional sparring from back control. Finished the ${n} twice — the seatbelt grip details from last week are clicking.`,
  () => 'Rest day. Mobility, sauna, and watching match footage.',
  () => 'Shoutout to my training partners for the hard rounds this week. Iron sharpens iron.',
  () => 'Looking for a lunch-hour drilling partner near downtown. DM me.',
]
const COMMENT_TEXT = ['Oss! 🤙', 'Let’s go!!', 'Huge, congrats', 'See you on the mats', 'I’m in for Saturday', 'Tap early, tap often 😂', 'That setup is nasty', 'Proud of you', 'Need that drill breakdown']
const SUB_NAMES = ['armbar', 'triangle', 'rear naked choke', 'kimura', 'guillotine', 'darce', 'heel hook', 'bow and arrow']

export const SEED_POSTS = (() => {
  const fl = SEED_PROFILES.filter((p) => p.city?.endsWith(', FL'))
  return Array.from({ length: 36 }, (_, i) => {
    const author = pPick(fl)
    const sub = pPick(SUB_NAMES)
    const withRecap = postRand() < 0.55
    const reactors = fl.filter(() => postRand() < 0.08).map((p) => p.uid)
    const commenters = fl.filter(() => postRand() < 0.025)
    const at = Date.now() - Math.floor(postRand() * 9 * 86400e3)
    return {
      id: `post-seed-${i}`,
      uid: author.uid,
      text: pPick(POST_TEXT)(sub),
      at,
      recap: withRecap
        ? { type: pPick(['Class', 'Open mat', 'Drilling', 'Sparring']), duration: pPick([60, 75, 90, 120]), rounds: 3 + Math.floor(postRand() * 6), intensity: 5 + Math.floor(postRand() * 5), subs: postRand() < 0.6 ? [sub[0].toUpperCase() + sub.slice(1)] : [] }
        : null,
      reactions: Object.fromEntries(reactors.map((u) => [u, true])),
      comments: commenters.map((c, k) => ({ id: `c-${i}-${k}`, uid: c.uid, text: pPick(COMMENT_TEXT), at: at + (k + 1) * 3600e3 })),
    }
  })
})()
