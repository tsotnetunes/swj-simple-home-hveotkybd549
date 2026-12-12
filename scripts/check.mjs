// The page's checks. Run them after `npm run build`; the deploy workflow does, and publishes
// nothing when one fails. The copy rules are those of scripts/check-site.mjs in
// johnvon23/ai-services, so the words can move between the two projects unchanged.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { repeatedKeys } from '../src/content-keys.js'
import { readCopy } from '../src/copy.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = (path) => readFileSync(join(root, path), 'utf8')
const problems = []
const fail = (message) => problems.push(message)

const files = (dir) =>
  readdirSync(join(root, dir)).flatMap((name) => {
    const path = join(dir, name)
    return statSync(join(root, path)).isDirectory() ? files(path) : [path]
  })

// ---------- 1. The words: all in content/home.md, under the live site's rules ----------

const copyText = read('content/home.md')
let copy = {}
try {
  copy = readCopy(copyText)
} catch (error) {
  fail(error.message)
}

// The live site's list (scripts/check-site.mjs): the em dash, draft words and retired lines.
const FORBIDDEN = [
  '—',
  'The Placeholder Agency',
  'Draft for review',
  'Book a free call',
  'Get started',
  'Request a demo',
  'Subtle Data',
  'Every school is different. The goal is the same.',
  'AI operations for education',
  'education companies',
  'Enrollment operations',
  'student communication',
  'Not the admin burden.',
  'AI systems for music companies',
  'royalty',
  'built systems for',
]
for (const phrase of FORBIDDEN) {
  if (copyText.includes(phrase)) fail(`content/home.md contains "${phrase}", which the live site's rules ban.`)
}
if (copy['cta.primary'] !== 'Free 30-minute session') {
  fail('Every booking button reads "Free 30-minute session" (cta.primary in content/home.md).')
}

// Every key the page asks for exists, and every key in the file is shown somewhere.
const sources = files('src')
  .filter((path) => /\.(jsx?|tsx?)$/.test(path) && !path.includes('components/liquid-glass'))
  .map((path) => [path, read(path)])
const used = new Set(['page.title', 'page.description', ...repeatedKeys()]) // the first two: vite.config.js
for (const [, source] of sources) {
  for (const [, key] of source.matchAll(/\b(?:t|rich)\(\s*'([^'`$]+)'\s*\)/g)) used.add(key)
}
for (const key of used) if (!(key in copy)) fail(`The page asks for copy key "${key}", which content/home.md lacks.`)
for (const key of Object.keys(copy)) if (!used.has(key)) fail(`content/home.md has "${key}", which the page never shows.`)

// ---------- 2. The page's structure, as the live site checks its own ----------

const app = sources.map(([, source]) => source).join('\n')
const count = (pattern) => (app.match(pattern) || []).length
if (count(/<h1[\s>]/g) !== 1) fail(`The page should have exactly one H1, found ${count(/<h1[\s>]/g)}.`)
for (const id of ['book', 'my-cal-inline-30min', 'booking-fallback', 'main']) {
  const found = count(new RegExp(`id="${id}"`, 'g'))
  if (found !== 1) fail(`The page should have exactly one #${id}, found ${found}.`)
}
const ids = new Set([...app.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]))
for (const [, target] of app.matchAll(/href="#([^"]+)"/g)) {
  if (!ids.has(target)) fail(`Broken anchor #${target}.`)
}

// One booking calendar: site-config.js and the embed's fallback name the same Cal.com event.
const config = read('public/site-config.js')
const booking = read('src/Booking.jsx')
const configured = /bookingUrl:\s*"([^"]+)"/.exec(config)?.[1]
const fallback = /\|\|\s*'(https:\/\/cal\.com\/[^']+)'/.exec(booking)?.[1]
if (!configured || configured !== fallback) {
  fail(`bookingUrl in public/site-config.js (${configured}) and the fallback in src/Booking.jsx (${fallback}) differ.`)
}

// ---------- 3. Liquid Glass UI: its files stay exactly as published ----------

const KIT = 'src/components/liquid-glass'
const expected = new Map(
  read('scripts/liquid-glass.sha256')
    .trim()
    .split('\n')
    .map((line) => {
      const [hash, path] = line.split(/\s+/)
      return [path.replace(/^\.\//, ''), hash]
    }),
)
const present = files(KIT).map((path) => relative(join(root, KIT), join(root, path)).split('\\').join('/'))
for (const path of present) {
  if (!expected.has(path)) {
    fail(`${KIT}/${path} is not one of the kit's files. Put your own code outside the kit's folder.`)
    continue
  }
  const hash = createHash('sha256').update(readFileSync(join(root, KIT, path))).digest('hex')
  if (hash !== expected.get(path)) {
    fail(`${KIT}/${path} differs from the kit's published file. Change it through props and classes instead.`)
  }
}
for (const path of expected.keys()) if (!present.includes(path)) fail(`${KIT}/${path} is missing.`)

// The page shows no credit, so the kit's MIT licence travels with the site's files instead.
if (read('public/licenses/liquid-glass-ui.txt') !== read(`${KIT}/LICENSE`)) {
  fail("public/licenses/liquid-glass-ui.txt must be an exact copy of the kit's LICENSE.")
}

// ---------- 4. The build ----------

if (!existsSync(join(root, 'dist/index.html'))) {
  fail('dist/index.html is missing: run `npm run build` first.')
} else {
  const html = read('dist/index.html')
  if (/%PAGE_[A-Z]+%/.test(html)) fail('dist/index.html still has a %PAGE_…% placeholder.')
  for (const [, path] of html.matchAll(/(?:src|href)="\.\/([^"#?]+)"/g)) {
    if (!existsSync(join(root, 'dist', path))) fail(`dist/index.html loads ./${path}, which the build lacks.`)
  }
  for (const path of ['site-config.js', 'assets/john-von-640.jpg', 'assets/tsotne-photo-640.jpg', 'licenses/liquid-glass-ui.txt']) {
    if (!existsSync(join(root, 'dist', path))) fail(`dist/${path} is missing.`)
  }
  if (html.includes('—')) fail('dist/index.html contains an em dash.')
}

if (problems.length) {
  console.error(`${problems.length} problem${problems.length === 1 ? '' : 's'}:\n- ${problems.join('\n- ')}`)
  process.exit(1)
}
console.log(`All checks passed: ${Object.keys(copy).length} copy keys, ${present.length} kit files, one H1, one calendar.`)
