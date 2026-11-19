// Next occurrence of a weekday (0 = Sunday), optionally pushed out by extra weeks.
function at(weekday, hour, minute = 0, extraWeeks = 0) {
  const d = new Date()
  d.setDate(d.getDate() + (((weekday - d.getDay() + 7) % 7) || 7) + extraWeeks * 7)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

const daysAgo = (n) => Date.now() - n * 86400e3

export const SEED_GYMS = [
  {
    id: 'g-longwood',
    name: 'Longwood Jiu-Jitsu Collective',
    city: 'Longwood, FL',
    lat: 28.7,
    lng: -81.35,
    openMats: 'Sat 10:00am',
    description: 'Family-first academy off 434. Gi and no-gi for all levels — beginners welcome every night.',
  },
  {
    id: 'g-orlando',
    name: 'Orlando Grappling Co.',
    city: 'Orlando, FL',
    lat: 28.55,
    lng: -81.37,
    openMats: 'Sun 11:00am',
    description: 'Mills 50 competition team with a big hobbyist crew. Strong wrestling-based no-gi program.',
  },
  {
    id: 'g-winterpark',
    name: 'Winter Park Submission Club',
    city: 'Winter Park, FL',
    lat: 28.6,
    lng: -81.34,
    openMats: 'Fri 6:30pm',
    description: 'Leg-lock heavy no-gi club with a laid-back, sweat-together vibe.',
  },
  {
    id: 'g-sanford',
    name: 'Sanford Mat Society',
    city: 'Sanford, FL',
    lat: 28.8,
    lng: -81.27,
    openMats: 'Wed 7:00pm',
    description: 'Co-op style gym run by its members near the riverwalk. Drilling-focused, zero ego.',
  },
  {
    id: 'g-oviedo',
    name: 'Oviedo Grappling Academy',
    city: 'Oviedo, FL',
    lat: 28.67,
    lng: -81.21,
    openMats: 'Sat 1:00pm',
    description: 'Early-bird classes, a strong masters division, and plenty of UCF students. Visitors always welcome.',
  },
  {
    id: 'g-lakemary',
    name: 'Lake Mary BJJ Family',
    city: 'Lake Mary, FL',
    lat: 28.76,
    lng: -81.32,
    openMats: 'Thu 12:00pm',
    description: 'Lunch-hour classes for the office crowd and a thriving kids program.',
  },
]

const person = (p) => ({ seed: true, stripes: 0, role: 'member', ...p })

export const SEED_PROFILES = [
  person({
    uid: 'p-marcus', name: 'Marcus Reyes', belt: 'blue', stripes: 2, weight: '170–190 lb', gymId: 'g-orlando',
    city: 'Orlando, FL', lat: 28.55, lng: -81.36, focus: ['No-Gi', 'Competition', 'Wrestling'],
    availability: ['Evenings', 'Weekends'], likesYou: true,
    bio: 'Prepping for my first big no-gi tournament. Looking for hard rounds, honest feedback, and someone to drag me to morning cardio at Lake Eola.',
    reply: "Oss! I'm at Orlando Grappling most nights — come through Thursday and we'll get rounds in.",
  }),
  person({
    uid: 'p-sara', name: 'Sara Lindqvist', belt: 'purple', stripes: 1, weight: 'Under 150 lb', gymId: 'g-longwood',
    city: 'Longwood, FL', lat: 28.7, lng: -81.34, focus: ['Gi', 'Drilling', 'Competition'],
    availability: ['Early mornings', 'Weekends'], likesYou: true,
    bio: 'Spider guard nerd. Happy to help newer folks with guard retention — I just ask for good drilling reps in return.',
    reply: 'Hey! Saturday open mat in Longwood? I can show you the lasso stuff I mentioned.',
  }),
  person({
    uid: 'p-rafael', name: 'Rafael Souza', role: 'instructor', belt: 'black', stripes: 3, weight: '170–190 lb',
    gymId: 'g-longwood', city: 'Longwood, FL', lat: 28.71, lng: -81.35, focus: ['Gi', 'Self-Defense', 'Competition'],
    availability: ['Evenings', 'Weekends'], likesYou: true,
    bio: 'Head coach at Longwood Jiu-Jitsu Collective. 20 years on the mats. Drop-ins and travelers always have a home here.',
    reply: 'Welcome to the family! Come to the 6pm fundamentals class and introduce yourself.',
  }),
  person({
    uid: 'p-devon', name: 'Devon Carter', belt: 'white', stripes: 3, weight: '190–210 lb', gymId: 'g-winterpark',
    city: 'Winter Park, FL', lat: 28.6, lng: -81.35, focus: ['No-Gi', 'Hobbyist', 'Conditioning'],
    availability: ['Lunch', 'Evenings'], likesYou: true,
    bio: 'Dad of two, rolling to stay sane. Looking for chill, technical rounds and a lunch-hour crew.',
  }),
  person({
    uid: 'p-ana', name: 'Ana Gutierrez', role: 'instructor', belt: 'brown', weight: '150–170 lb', gymId: 'g-sanford',
    city: 'Sanford, FL', lat: 28.8, lng: -81.27, focus: ['Gi', 'Self-Defense', 'Drilling'],
    availability: ['Evenings'], likesYou: false,
    bio: 'Assistant coach and women’s program lead. I love positional sparring and building game plans with people.',
  }),
  person({
    uid: 'p-jordan', name: 'Jordan Kim', belt: 'blue', weight: 'Under 150 lb', gymId: 'g-oviedo',
    city: 'Oviedo, FL', lat: 28.67, lng: -81.2, focus: ['No-Gi', 'Leg Locks', 'Competition'],
    availability: ['Early mornings', 'Lunch'], likesYou: true,
    bio: 'UCF grad student and leg lock enthusiast looking for people who want to play the footlock game — safely.',
  }),
  person({
    uid: 'p-mike', name: "Mike O'Brien", role: 'instructor', belt: 'black', stripes: 2, weight: '210+ lb', gymId: 'g-orlando',
    city: 'Orlando, FL', lat: 28.54, lng: -81.38, focus: ['Gi', 'Competition', 'Judo'],
    availability: ['Weekends'], likesYou: false,
    bio: "Coach and masters competitor. Big guys: I see you. Let's work.",
  }),
  person({
    uid: 'p-lena', name: 'Lena Park', belt: 'white', stripes: 1, weight: 'Under 150 lb', gymId: 'g-longwood',
    city: 'Altamonte Springs, FL', lat: 28.66, lng: -81.37, focus: ['Gi', 'Hobbyist', 'Self-Defense'],
    availability: ['Evenings', 'Weekends'], likesYou: true,
    bio: 'Six months in and completely hooked. Looking for training buddies to drill fundamentals with.',
  }),
  person({
    uid: 'p-tre', name: 'Tre Williams', belt: 'purple', stripes: 3, weight: '170–190 lb', gymId: 'g-winterpark',
    city: 'Maitland, FL', lat: 28.63, lng: -81.36, focus: ['No-Gi', 'Wrestling', 'Conditioning'],
    availability: ['Early mornings', 'Evenings'], likesYou: true,
    bio: 'Former wrestler turned guard player (sort of). Down for wrestle-up drills anytime.',
  }),
  person({
    uid: 'p-nick', name: 'Nick Rossi', belt: 'blue', stripes: 4, weight: '190–210 lb', gymId: 'g-sanford',
    city: 'Sanford, FL', lat: 28.79, lng: -81.28, focus: ['Gi', 'No-Gi', 'Drilling'],
    availability: ['Lunch', 'Weekends'], likesYou: false,
    bio: 'Purple belt soon (hopefully). Looking for consistent drilling partners on Sundays.',
  }),
  person({
    uid: 'p-maya', name: 'Maya Johnson', belt: 'blue', stripes: 1, weight: '150–170 lb', gymId: 'g-lakemary',
    city: 'Lake Mary, FL', lat: 28.76, lng: -81.33, focus: ['Gi', 'Competition', 'Conditioning'],
    availability: ['Early mornings'], likesYou: true,
    bio: "5:30am crew captain. If you're up, I'm up.",
  }),
  person({
    uid: 'p-carlos', name: 'Carlos Mendez', belt: 'brown', stripes: 3, weight: '170–190 lb', gymId: '',
    city: 'Winter Springs, FL', lat: 28.7, lng: -81.28, focus: ['No-Gi', 'Leg Locks', 'Wrestling'],
    availability: ['Evenings', 'Weekends'], likesYou: true,
    bio: 'Just moved here from Tampa. Looking for a new home gym and a crew to train with.',
  }),
  person({
    uid: 'p-ellie', name: 'Ellie Novak', belt: 'white', weight: '150–170 lb', gymId: 'g-orlando',
    city: 'Orlando, FL', lat: 28.56, lng: -81.37, focus: ['Hobbyist', 'Self-Defense', 'Gi'],
    availability: ['Lunch'], likesYou: true,
    bio: 'Brand new and a little nervous. Looking for patient partners!',
  }),
]

export const SEED_RATINGS = [
  { from: 'p-sara', to: 'p-rafael', stars: 5, note: 'Best fundamentals coach in Seminole County. Every detail matters.', at: daysAgo(12) },
  { from: 'p-lena', to: 'p-rafael', stars: 5, note: 'Made me feel welcome from day one.', at: daysAgo(30) },
  { from: 'p-rafael', to: 'p-sara', stars: 5, note: 'Always helps the new white belts. Great teammate.', at: daysAgo(8) },
  { from: 'p-marcus', to: 'p-mike', stars: 5, note: 'Tough but fair. My comp game is way better.', at: daysAgo(20) },
  { from: 'p-ellie', to: 'p-mike', stars: 4, note: 'Patient with beginners, great explanations.', at: daysAgo(5) },
  { from: 'p-mike', to: 'p-marcus', stars: 4, note: 'Hard worker, controlled rounds.', at: daysAgo(15) },
  { from: 'p-nick', to: 'p-ana', stars: 5, note: 'Her positional sparring classes are gold.', at: daysAgo(9) },
  { from: 'p-tre', to: 'p-devon', stars: 5, note: 'Safe, chill partner. Taps early, rolls smart.', at: daysAgo(4) },
]

export const seedEvents = () => [
  {
    id: 'e-1', title: '5:30am Shark Tank', type: 'Open Mat', gymId: 'g-lakemary', start: at(2, 5, 30),
    description: 'Early rounds before work. Coffee after. All belts welcome.', hostUid: 'p-maya',
    rsvps: ['p-maya', 'p-jordan'],
  },
  {
    id: 'e-2', title: 'Seminole County Community Open Mat', type: 'Open Mat', gymId: 'g-longwood', start: at(6, 10),
    description: 'Every gym, every belt. Bring gi and no-gi gear — we run both.', hostUid: 'p-rafael',
    rsvps: ['p-rafael', 'p-sara', 'p-lena', 'p-devon'],
  },
  {
    id: 'e-3', title: 'Leg Lock Lab', type: 'Drilling', gymId: 'g-winterpark', start: at(4, 18, 30),
    description: 'Positional rounds from saddle and 50/50. Tap early, tap often.', hostUid: 'p-tre',
    rsvps: ['p-tre', 'p-jordan', 'p-carlos'],
  },
  {
    id: 'e-4', title: 'Sunday Funday Open Mat', type: 'Open Mat', gymId: 'g-orlando', start: at(0, 11),
    description: 'Relaxed rounds, good music, potluck after.', hostUid: 'p-mike',
    rsvps: ['p-mike', 'p-marcus', 'p-ellie'],
  },
  {
    id: 'e-5', title: 'Guard Retention Seminar with Ana Gutierrez', type: 'Seminar', gymId: 'g-sanford',
    start: at(6, 13, 0, 1), description: 'Two hours on frames, hip escapes, and re-guarding. $20 drop-in, free for members.',
    hostUid: 'p-ana', rsvps: ['p-ana', 'p-nick', 'p-sara'],
  },
  {
    id: 'e-6', title: 'Central Florida Grappling Open', type: 'Competition', gymId: '', location: 'Orlando, FL',
    start: at(6, 8, 0, 2), description: 'Gi and no-gi divisions for kids, adults, and masters. Register early.',
    hostUid: 'p-mike', rsvps: ['p-marcus', 'p-jordan', 'p-maya'],
  },
]
