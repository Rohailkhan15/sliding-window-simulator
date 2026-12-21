// Copies the single-file build to release/ under a name that explains itself
// on a USB stick, and refuses if the build is not actually self-contained:
// a stray <script src> or <link href> to a file would show a blank page on
// the demo machine, which is the one failure we cannot recover from live.
import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs'

const SRC = 'dist/index.html'
const OUT = 'release/SlidingWindowSimulator.html'

const html = readFileSync(SRC, 'utf8')
const external = [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="(?!data:)([^"]+)"/g)].map((m) => m[1])
if (external.length) {
  console.error(`Not self-contained; it references: ${external.join(', ')}`)
  process.exit(1)
}

mkdirSync('release', { recursive: true })
copyFileSync(SRC, OUT)
const kb = Math.round(statSync(OUT).size / 1024)
console.log(`${OUT}  ${kb} KB, self-contained. Double-click it to run; no server or install needed.`)
