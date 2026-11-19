import { mkdirSync, readFileSync } from 'node:fs'
import sharp from 'sharp'

// Renders the brand SVG into the PNGs needed by the PWA and @capacitor/assets.
const svg = readFileSync(new URL('../public/favicon.svg', import.meta.url))
const fullBleed = Buffer.from(
  svg.toString().replace('rx="16"', 'rx="0"'),
)
const splash = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="2732" height="2732"><rect width="2732" height="2732" fill="#2563eb"/>
  <text x="1366" y="1480" font-family="Inter,Arial,sans-serif" font-size="360" font-weight="900" text-anchor="middle" fill="#fff">grapplr</text></svg>`,
)

mkdirSync('assets', { recursive: true })
const png = (input, size, out) =>
  sharp(input, size > 1024 ? {} : { density: 1200 }).resize(size, size).png().toFile(out)

await Promise.all([
  png(fullBleed, 1024, 'assets/icon-only.png'),
  png(fullBleed, 1024, 'assets/icon-foreground.png'),
  sharp({ create: { width: 1024, height: 1024, channels: 4, background: '#2563eb' } }).png().toFile('assets/icon-background.png'),
  png(splash, 2732, 'assets/splash.png'),
  png(splash, 2732, 'assets/splash-dark.png'),
  png(fullBleed, 180, 'public/apple-touch-icon.png'),
  png(svg, 192, 'public/icon-192.png'),
  png(svg, 512, 'public/icon-512.png'),
  png(fullBleed, 512, 'public/icon-maskable-512.png'),
])
console.log('icons generated')
