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

export const EVENT_TYPES = ['Open Mat', 'Seminar', 'Competition', 'Drilling']
