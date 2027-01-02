export const BELTS = [
  { id: 'white', label: 'White', color: '#f8fafc', text: '#0f172a', border: '#cbd5e1' },
  { id: 'blue', label: 'Blue', color: '#1d4ed8', text: '#ffffff' },
  { id: 'purple', label: 'Purple', color: '#7e22ce', text: '#ffffff' },
  { id: 'brown', label: 'Brown', color: '#78350f', text: '#ffffff' },
  { id: 'black', label: 'Black', color: '#0f172a', text: '#ffffff' },
]

export const beltById = (id) => BELTS.find((b) => b.id === id) ?? BELTS[0]

export const FOCUS = [
  'Gi',
  'No-Gi',
  'Competition',
  'Hobbyist',
  'Self-Defense',
  'Wrestling',
  'Judo',
  'Leg Locks',
  'Drilling',
  'Conditioning',
]

export const AVAILABILITY = ['Early mornings', 'Lunch', 'Evenings', 'Weekends']

export const WEIGHTS = ['Under 150 lb', '150–170 lb', '170–190 lb', '190–210 lb', '210+ lb']

export const EVENT_TYPES = ['Open Mat', 'Sparring', 'Seminar', 'Competition', 'Drilling']

export const DISCIPLINES = ['BJJ', 'MMA', 'Muay Thai', 'Wrestling', 'Boxing', 'Judo', 'Kickboxing']

export const SPOT_TYPES = ['Gym not listed', 'Garage / home mats', 'Park / outdoor', 'Rec center / school', 'Other']

export const ROLES = [
  { id: 'member', label: 'Member', hint: 'I train and want partners' },
  { id: 'instructor', label: 'Instructor', hint: 'I coach or run classes' },
]

export const REPORT_REASONS = ['Harassment or bullying', 'Inappropriate content', 'Unsafe training behavior', 'Spam or scam', 'Fake profile', 'Other']

export const SUPPORT_EMAIL = 'support@grapplr.org'

export const SESSION_TYPES = ['Class', 'Open mat', 'Private', 'Drilling', 'Competition', 'Sparring']

export const SUBMISSIONS = [
  'Rear naked choke', 'Armbar', 'Triangle', 'Kimura', 'Guillotine', 'Darce', 'Anaconda', 'Arm triangle',
  'Bow and arrow', 'Cross collar choke', 'Ezekiel', 'Americana', 'Omoplata', 'Heel hook', 'Kneebar',
  'Straight ankle lock', 'Toe hold', 'Calf slicer', 'North-south choke', 'Loop choke', 'Baseball bat choke', 'Wristlock',
]

export const POSITIONS = ['Standing', 'Closed guard', 'Open guard', 'Half guard', 'Passing', 'Side control', 'Mount', 'Back', 'Leg entanglements', 'Turtle']

export const RESULTS = [
  { id: 'win', label: 'I tapped them' },
  { id: 'loss', label: 'They tapped me' },
  { id: 'draw', label: 'No tap' },
]

// Launch incentives: members who join and gyms that claim before this date are "Founding".
export const FOUNDING_CUTOFF = Date.UTC(2027, 2, 1)
export const FOUNDING_LABEL = 'March 1, 2027'
// Gym owners need a short member profile (name, headshot, belt) to claim, so they also show in Discover.
// Owners who finish it get Featured free through this date.
export const PROFILE_REWARD_UNTIL = Date.UTC(2027, 6, 2, 23, 59, 59)
export const PROFILE_REWARD_LABEL = 'July 2, 2027'
export const claimProfileReady = (p) => Boolean(p?.name?.trim() && p?.photo && p?.belt)
export const isFounding = (person) => Boolean(person?.acceptedTermsAt && person.acceptedTermsAt < FOUNDING_CUTOFF)
