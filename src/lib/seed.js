// Next occurrence of a weekday (0 = Sunday), optionally pushed out by extra weeks.
function at(weekday, hour, minute = 0, extraWeeks = 0) {
  const d = new Date()
  d.setDate(d.getDate() + (((weekday - d.getDay() + 7) % 7) || 7) + extraWeeks * 7)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

export const SEED_GYMS = [
  {
    id: 'g-lakecountry',
    name: 'Lake Country Grappling',
    city: 'Pewaukee, WI',
    lat: 43.08,
    lng: -88.26,
    openMats: 'Sat 10:00am',
    description: 'Family-first academy. Gi and no-gi for all levels — beginners welcome every night.',
  },
  {
    id: 'g-brewcity',
    name: 'Brew City Jiu-Jitsu',
    city: 'Milwaukee, WI',
    lat: 43.04,
    lng: -87.91,
    openMats: 'Sun 11:00am',
    description: 'Competition team with a big hobbyist crew. Strong wrestling-based no-gi program.',
  },
  {
    id: 'g-tosa',
    name: 'Tosa Submission Club',
    city: 'Wauwatosa, WI',
    lat: 43.05,
    lng: -88.01,
    openMats: 'Fri 6:30pm',
    description: 'Leg-lock heavy no-gi club with a laid-back, sweat-together vibe.',
  },
  {
    id: 'g-waukesha',
    name: 'Waukesha BJJ Collective',
    city: 'Waukesha, WI',
    lat: 43.01,
    lng: -88.23,
    openMats: 'Wed 7:00pm',
    description: 'Co-op style gym run by its members. Drilling-focused, zero ego.',
  },
  {
    id: 'g-northshore',
    name: 'North Shore Grappling Co.',
    city: 'Shorewood, WI',
    lat: 43.09,
    lng: -87.89,
    openMats: 'Sat 1:00pm',
    description: 'Early-bird classes and a strong masters division. Visitors always welcome.',
  },
]

const person = (p) => ({ seed: true, stripes: 0, ...p })

export const SEED_PROFILES = [
  person({
    uid: 'p-marcus', name: 'Marcus Reyes', belt: 'blue', stripes: 2, weight: '170–190 lb', gymId: 'g-brewcity',
    city: 'Milwaukee, WI', lat: 43.04, lng: -87.92, focus: ['No-Gi', 'Competition', 'Wrestling'],
    availability: ['Evenings', 'Weekends'], likesYou: true,
    bio: 'Prepping for my first big no-gi tournament. Looking for hard rounds, honest feedback, and someone to drag me to morning cardio.',
    reply: "Oss! I'm at Brew City most nights — come through Thursday and we'll get rounds in.",
  }),
  person({
    uid: 'p-sara', name: 'Sara Lindqvist', belt: 'purple', stripes: 1, weight: 'Under 150 lb', gymId: 'g-lakecountry',
    city: 'Pewaukee, WI', lat: 43.08, lng: -88.25, focus: ['Gi', 'Drilling', 'Competition'],
    availability: ['Early mornings', 'Weekends'], likesYou: true,
    bio: 'Spider guard nerd. Happy to help newer folks with guard retention — I just ask for good drilling reps in return.',
    reply: 'Hey! Saturday open mat at Lake Country? I can show you the lasso stuff I mentioned.',
  }),
  person({
    uid: 'p-devon', name: 'Devon Carter', belt: 'white', stripes: 3, weight: '190–210 lb', gymId: 'g-tosa',
    city: 'Wauwatosa, WI', lat: 43.06, lng: -88.0, focus: ['No-Gi', 'Hobbyist', 'Conditioning'],
    availability: ['Lunch', 'Evenings'], likesYou: true,
    bio: 'Dad of two, rolling to stay sane. Looking for chill, technical rounds and a lunch-hour crew.',
  }),
  person({
    uid: 'p-ana', name: 'Ana Gutierrez', belt: 'brown', weight: '150–170 lb', gymId: 'g-waukesha',
    city: 'Waukesha, WI', lat: 43.01, lng: -88.22, focus: ['Gi', 'Self-Defense', 'Drilling'],
    availability: ['Evenings'], likesYou: false,
    bio: 'Assistant coach. I love positional sparring and building game plans with people.',
  }),
  person({
    uid: 'p-jordan', name: 'Jordan Kim', belt: 'blue', weight: 'Under 150 lb', gymId: 'g-northshore',
    city: 'Shorewood, WI', lat: 43.09, lng: -87.88, focus: ['No-Gi', 'Leg Locks', 'Competition'],
    availability: ['Early mornings', 'Lunch'], likesYou: true,
    bio: 'Leg lock enthusiast looking for people who want to play the footlock game — safely.',
  }),
  person({
    uid: 'p-mike', name: "Mike O'Brien", belt: 'black', stripes: 2, weight: '210+ lb', gymId: 'g-brewcity',
    city: 'Milwaukee, WI', lat: 43.03, lng: -87.9, focus: ['Gi', 'Competition', 'Judo'],
    availability: ['Weekends'], likesYou: false,
    bio: "Coach and masters competitor. Big guys: I see you. Let's work.",
  }),
  person({
    uid: 'p-lena', name: 'Lena Park', belt: 'white', stripes: 1, weight: 'Under 150 lb', gymId: 'g-lakecountry',
    city: 'Hartland, WI', lat: 43.1, lng: -88.34, focus: ['Gi', 'Hobbyist', 'Self-Defense'],
    availability: ['Evenings', 'Weekends'], likesYou: true,
    bio: 'Six months in and completely hooked. Looking for training buddies to drill fundamentals with.',
  }),
  person({
    uid: 'p-tre', name: 'Tre Williams', belt: 'purple', stripes: 3, weight: '170–190 lb', gymId: 'g-tosa',
    city: 'Wauwatosa, WI', lat: 43.05, lng: -88.03, focus: ['No-Gi', 'Wrestling', 'Conditioning'],
    availability: ['Early mornings', 'Evenings'], likesYou: true,
    bio: 'Former D3 wrestler turned guard player (sort of). Down for wrestle-up drills anytime.',
  }),
  person({
    uid: 'p-nick', name: 'Nick Rossi', belt: 'blue', stripes: 4, weight: '190–210 lb', gymId: 'g-waukesha',
    city: 'Waukesha, WI', lat: 43.0, lng: -88.24, focus: ['Gi', 'No-Gi', 'Drilling'],
    availability: ['Lunch', 'Weekends'], likesYou: false,
    bio: 'Purple belt soon (hopefully). Looking for consistent drilling partners on Sundays.',
  }),
  person({
    uid: 'p-maya', name: 'Maya Johnson', belt: 'blue', stripes: 1, weight: '150–170 lb', gymId: 'g-northshore',
    city: 'Shorewood, WI', lat: 43.1, lng: -87.9, focus: ['Gi', 'Competition', 'Conditioning'],
    availability: ['Early mornings'], likesYou: true,
    bio: "5:30am crew captain. If you're up, I'm up.",
  }),
  person({
    uid: 'p-carlos', name: 'Carlos Mendez', belt: 'brown', stripes: 3, weight: '170–190 lb', gymId: '',
    city: 'Brookfield, WI', lat: 43.06, lng: -88.11, focus: ['No-Gi', 'Leg Locks', 'Wrestling'],
    availability: ['Evenings', 'Weekends'], likesYou: true,
    bio: 'Just moved to the area. Looking for a new home gym and a crew to train with.',
  }),
  person({
    uid: 'p-ellie', name: 'Ellie Novak', belt: 'white', weight: '150–170 lb', gymId: 'g-brewcity',
    city: 'Milwaukee, WI', lat: 43.05, lng: -87.9, focus: ['Hobbyist', 'Self-Defense', 'Gi'],
    availability: ['Lunch'], likesYou: true,
    bio: 'Brand new and a little nervous. Looking for patient partners!',
  }),
]

export const seedEvents = () => [
  {
    id: 'e-1', title: '5:30am Shark Tank', type: 'Open Mat', gymId: 'g-northshore', start: at(2, 5, 30),
    description: 'Early rounds before work. Coffee after. All belts welcome.', hostUid: 'p-maya',
    rsvps: ['p-maya', 'p-jordan'],
  },
  {
    id: 'e-2', title: 'Saturday Community Open Mat', type: 'Open Mat', gymId: 'g-lakecountry', start: at(6, 10),
    description: 'Every gym, every belt. Bring gi and no-gi gear — we run both.', hostUid: 'p-sara',
    rsvps: ['p-sara', 'p-lena', 'p-devon'],
  },
  {
    id: 'e-3', title: 'Leg Lock Lab', type: 'Drilling', gymId: 'g-tosa', start: at(4, 18, 30),
    description: 'Positional rounds from saddle and 50/50. Tap early, tap often.', hostUid: 'p-tre',
    rsvps: ['p-tre', 'p-jordan', 'p-carlos'],
  },
  {
    id: 'e-4', title: 'Sunday Funday Open Mat', type: 'Open Mat', gymId: 'g-brewcity', start: at(0, 11),
    description: 'Relaxed rounds, good music, potluck after.', hostUid: 'p-mike',
    rsvps: ['p-mike', 'p-marcus', 'p-ellie'],
  },
  {
    id: 'e-5', title: 'Guard Retention Seminar with Ana Gutierrez', type: 'Seminar', gymId: 'g-waukesha',
    start: at(6, 13, 0, 1), description: 'Two hours on frames, hip escapes, and re-guarding. $20 drop-in, free for members.',
    hostUid: 'p-ana', rsvps: ['p-ana', 'p-nick', 'p-sara'],
  },
  {
    id: 'e-6', title: 'Cream City Grappling Open', type: 'Competition', gymId: '', location: 'Downtown Milwaukee',
    start: at(6, 8, 0, 2), description: 'Gi and no-gi divisions for kids, adults, and masters. Register early.',
    hostUid: 'p-mike', rsvps: ['p-marcus', 'p-jordan', 'p-maya'],
  },
]
