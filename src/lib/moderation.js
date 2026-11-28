// Blocks slurs, sexual content, and threats in user-generated text (App Store Guideline 1.2).
// Matching is on whole words after normalizing common character substitutions.
const BLOCKED = [
  // slurs
  'nigger', 'nigga', 'faggot', 'fag', 'retard', 'retarded', 'chink', 'spic', 'kike', 'wetback', 'tranny', 'gook', 'coon', 'dyke',
  // sexual
  'porn', 'porno', 'pussy', 'cock', 'cum', 'blowjob', 'handjob', 'nudes', 'nude', 'dick', 'dickpic', 'tits', 'boobs', 'anal', 'rape', 'rapist', 'molest', 'pedo', 'pedophile',
  // abuse and threats
  'cunt', 'whore', 'slut', 'kys', 'killyourself',
]
const PHRASES = ['kill yourself', 'kill urself', 'i will kill you', "i'll kill you", 'gonna kill you', 'send nudes']

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' }
const normalize = (text) =>
  String(text ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[013457@$!]/g, (c) => LEET[c])
    .replace(/(.)\1{2,}/g, '$1$1')

const WORDS = new Set(BLOCKED)

export function isObjectionable(text) {
  const clean = normalize(text)
  const words = clean.split(/[^a-z']+/).filter(Boolean)
  if (words.some((w) => WORDS.has(w) || WORDS.has(w.replace(/s$/, '')))) return true
  const spaced = ` ${words.join(' ')} `
  return PHRASES.some((p) => spaced.includes(` ${p} `))
}

export class ModerationError extends Error {
  constructor() {
    super('That contains language that isn’t allowed on Grapplr. Please keep it respectful.')
    this.code = 'objectionable'
  }
}

export function assertClean(...texts) {
  if (texts.some(isObjectionable)) throw new ModerationError()
}
