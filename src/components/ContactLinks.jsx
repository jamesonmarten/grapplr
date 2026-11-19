import { AtSign, Mail } from 'lucide-react'
import { instagramUrl } from '../lib/links.js'

export default function ContactLinks({ person }) {
  const ig = instagramUrl(person.instagram)
  return (
    <>
      {ig && (
        <a href={ig} target="_blank" rel="noopener noreferrer" className="btn btn-ghost px-2.5" aria-label="Instagram">
          <AtSign className="h-4 w-4" />
        </a>
      )}
      {person.contactEmail && (
        <a href={`mailto:${person.contactEmail}`} className="btn btn-ghost px-2.5" aria-label="Email">
          <Mail className="h-4 w-4" />
        </a>
      )}
    </>
  )
}
