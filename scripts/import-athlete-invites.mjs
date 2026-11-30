import { readFileSync, writeFileSync } from 'node:fs'
import { parse } from 'csv-parse/sync'
import { csvLine } from './lib/csv.mjs'

const EMAIL = /^[a-z0-9][a-z0-9.!#$%&'*+/=?^_`{|}~-]*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i
const RESERVED_DOMAIN = /(?:^|\.)(?:invalid|localhost|test|example|example\.(?:com|net|org))$/i
const HEADER = ['email', 'name', 'consent']
const SIGNUP = 'https://grapplr.org/login?signup=1&utm_source=spreadsheet-invite'

function importInvites([input, output, ...extra]) {
  if (!input || !output || extra.length || ![input, output].every((file) => /\.csv$/i.test(file))) {
    throw new Error('Usage: node scripts/import-athlete-invites.mjs <opt-in-contacts.csv> <new-invite-drafts.csv>')
  }
  const [header, ...rows] = parse(readFileSync(input), { bom: true, skip_empty_lines: true, trim: true })
  if (header?.length !== HEADER.length || !HEADER.every((column, i) => header[i] === column)) {
    throw new Error('Expected the header email,name,consent. Test athlete spreadsheets are not accepted.')
  }
  const excluded = new Set(rows.filter(([, , consent]) => consent.toLowerCase() !== 'yes').map(([email]) => email.toLowerCase()))
  const recipients = new Map()
  for (const [i, [address, name, consent]] of rows.entries()) {
    if (consent.toLowerCase() !== 'yes') continue
    const email = address.toLowerCase()
    if (excluded.has(email)) continue
    if (email.length > 254 || !EMAIL.test(email) || RESERVED_DOMAIN.test(email.split('@')[1])) {
      throw new Error(`Data row ${i + 1} has an invalid or reserved email address.`)
    }
    if (name.length > 100 || /[\u0000-\u001f\u007f]/.test(name)) {
      throw new Error(`Data row ${i + 1} has an invalid name.`)
    }
    if (!recipients.has(email)) recipients.set(email, name)
  }
  if (!recipients.size) throw new Error('No contacts with consent=yes. No drafts were written.')

  const drafts = [...recipients].map(([email, name]) => [
    email,
    'Your invitation to Grapplr',
    `Hi${name ? ` ${name}` : ''},\n\nYou asked for an invitation to Grapplr. Join free to find training partners, martial arts gyms, and open mats. No app store needed.\n\nCreate your own profile: ${SIGNUP}\n\nIf you no longer want to join, just ignore this invitation.\n\nJameson, Grapplr`,
  ])
  writeFileSync(output, [['email', 'subject', 'body'], ...drafts].map(csvLine).join('\r\n') + '\r\n', {
    flag: 'wx',
    mode: 0o600,
  })
  console.log(`Prepared ${drafts.length} invite drafts. Skipped ${rows.length - drafts.length} duplicate or non-consenting rows. No emails sent or accounts created.`)
}

try {
  importInvites(process.argv.slice(2))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
