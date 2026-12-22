// The page's checks. Run them after `npm run build`; the deploy workflow does, and publishes
// nothing when one fails. The copy rules are those of scripts/check-site.mjs in
// johnvon23/ai-services, so the words can move between the two projects unchanged.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  ANSWER_LETTERS,
  ANSWERS,
  DAY_JOBS,
  HOME_SCENES,
  HOMEPAGE_KEYS,
  HOMEPAGE_LETTERS,
  isMoreFaq,
  repeatedKeys,
  TWIN_BASE_KEYS,
  TWIN_JOB_KEYS,
  TWIN_JOBS,
  TWIN_KEYS,
  TWIN_LAYOUTS,
  TWIN_MORE_KEYS,
  TWIN_PART_KEYS,
  TWIN_SCENES,
  TWIN_STEP_WORDS,
  VERSION_MUST_SET,
  VERSION_ONLY,
} from '../src/content-keys.js'
import { listOf, readCopy, versionFromFile } from '../src/copy.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = (path) => readFileSync(join(root, path), 'utf8')
const problems = []
const fail = (message) => problems.push(message)

const files = (dir) =>
  readdirSync(join(root, dir)).flatMap((name) => {
    const path = join(dir, name)
    return statSync(join(root, path)).isDirectory() ? files(path) : [path]
  })

// ---------- 1. The words: all in content/, under the live site's rules ----------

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
const copyFiles = ['content/home.md', 'content/proof.md', ...files('content/versions'), ...files('content/industries'), ...files('content/twins'), ...files('content/homepage')]
for (const path of copyFiles) {
  const text = read(path)
  for (const phrase of FORBIDDEN) {
    if (text.includes(phrase)) fail(`${path} contains "${phrase}", which the live site's rules ban.`)
  }
}
if (copy['cta.primary'] !== 'Free 30-minute session') {
  fail('Every booking button reads "Free 30-minute session" (cta.primary in content/home.md).')
}

// Every key the page asks for exists, and every key in the file is shown somewhere.
const sources = files('src')
  .filter((path) => /\.(jsx?|tsx?)$/.test(path) && !path.includes('components/liquid-glass'))
  .map((path) => [path, read(path)])
// page.* and versions.title/description: vite.config.js; meta.* and hero.heading: the compare page
const used = new Set([
  'page.title',
  'page.description',
  'versions.title',
  'versions.description',
  'meta.name',
  'meta.buyer',
  'meta.product',
  ...repeatedKeys(),
])
for (const [, source] of sources) {
  for (const [, key] of source.matchAll(/\b(?:t|rich|sentences)\(\s*'([^'`$]+)'\s*\)/g)) used.add(key)
}
for (const key of used) {
  if (!(key in copy) && !VERSION_ONLY.includes(key) && !TWIN_KEYS.includes(key) && !HOMEPAGE_KEYS.includes(key)) fail(`The page asks for copy key "${key}", which content/home.md lacks.`)
}
for (const key of Object.keys(copy)) if (!used.has(key) && !isMoreFaq(key)) fail(`content/home.md has "${key}", which the page never shows.`)

// ---------- 2. The proof list and the versions ----------

// Every result a page may show is in content/proof.md, as a stat and a body.
let results = {}
try {
  results = readCopy(read('content/proof.md'), 'content/proof.md')
} catch (error) {
  fail(error.message)
}
const resultIds = new Set(Object.keys(results).map((key) => key.split('.')[1]))
for (const id of resultIds) {
  for (const part of ['stat', 'body']) {
    if (!(`result.${id}.${part}` in results)) fail(`content/proof.md: result "${id}" has no ${part}.`)
  }
}
for (const key of Object.keys(results)) {
  if (!/^result\.[a-z0-9]+\.(stat|body)$/.test(key)) fail(`content/proof.md: "${key}" should be result.<id>.stat or .body.`)
}

// A number on a version's page must already be in content/proof.md or content/home.md:
// a new claim is approved there first. ("2am" and "6:30am" are times of day, not claims.)
const numbersIn = (text) => (text.replace(/\b\d{1,2}(:\d{2})?(am|pm)\b/g, '').match(/\d[\d,.]*/g) || []).map((n) => n.replace(/[,.]+$/, ''))
// The four examples on the homepage are made up, and the page says so: their prices and
// numbers are part of the example.
const isExample = (key) => /^taps\.\d/.test(key)
const knownNumbers = new Set(numbersIn(Object.values({ ...copy, ...results }).join(' ')))

const proofOf = (pageCopy, where) => {
  const ids = [pageCopy['proof.lead'], ...listOf(pageCopy['proof.more'])]
  for (const id of ids) if (!resultIds.has(id)) fail(`${where}: no result "${id}" in content/proof.md.`)
  if (listOf(pageCopy['proof.more']).length > 2) fail(`${where}: proof.more holds two results at most.`)
}
proofOf(copy, 'content/home.md')

const lettersOf = (pageCopy) => ANSWERS.reduce((sum, n) => sum + (pageCopy[`answer.${n}.label`] || '').length, 0)
if (lettersOf(copy) > ANSWER_LETTERS) fail(`content/home.md: the four answer labels hold ${lettersOf(copy)} letters; ${ANSWER_LETTERS} fit a phone.`)

// The words of a model that explains itself in steps: as many as the scene has places for.
const stepWords = (v, sceneKey, prefix) => {
  const places = TWIN_STEP_WORDS[v.own[sceneKey]]
  if (!places) fail(`${v.path}: ${sceneKey} must be a model that explains itself in steps (${Object.keys(TWIN_STEP_WORDS).join(', ')}).`)
  for (const [n, want] of Object.entries(places || {})) {
    const words = listOf(v.own[`${prefix}.step_${n}.words`])
    if (words.length !== want) fail(`${v.path}: ${prefix}.step_${n}.words needs ${want} ${want === 1 ? 'entry' : 'entries'}, with commas between, and has ${words.length}.`)
  }
}
const posters = (names) => {
  for (const name of names) {
    for (const theme of ['light', 'dark']) {
      if (!existsSync(join(root, `public/twins/${name}-${theme}.webp`))) fail(`public/twins/${name}-${theme}.webp is missing: run \`npm run shots\`.`)
    }
  }
}

// product versions (content/versions/, at /v/), industry pages (content/industries/, at /i/),
// digital twin pages (content/twins/, at /t/) and the homepage (content/homepage/, at /h/)
const versions = []
const pageFiles = [
  ...files('content/versions').sort().map((path) => [path, 'v']),
  ...files('content/industries').sort().map((path) => [path, 'i']),
  ...files('content/twins').sort().map((path) => [path, 't']),
  ...files('content/homepage').sort().map((path) => [path, 'h']),
]
for (const [path, folder] of pageFiles) {
  let own = {}
  try {
    own = readCopy(read(path), path)
    versions.push({ ...versionFromFile(path), path, own, folder })
  } catch (error) {
    fail(error.message)
    continue
  }
  for (const key of VERSION_MUST_SET) if (!(key in own)) fail(`${path} must set "${key}".`)
  for (const key of Object.keys(own)) {
    const ownKey = (folder === 't' && TWIN_KEYS.includes(key)) || (folder === 'h' && HOMEPAGE_KEYS.includes(key))
    if (!(key in copy) && !VERSION_ONLY.includes(key) && !ownKey && !isMoreFaq(key)) fail(`${path} sets "${key}", which the page has no place for.`)
  }
  const letters = folder === 'h' ? HOMEPAGE_LETTERS : ANSWER_LETTERS
  if (lettersOf(own) > letters) fail(`${path}: the four answer labels hold ${lettersOf(own)} letters; ${letters} fit a phone.`)
  // the questions run from 1 without a gap, each with its answer
  const page = { ...copy, ...own }
  const asked = Object.keys(page).filter((key) => /^faq\.question_/.test(key)).map((key) => Number(key.split('_')[1])).sort((a, b) => a - b)
  asked.forEach((n, i) => {
    if (n !== i + 1) fail(`${path}: the questions must run from 1 without a gap (faq.question_${i + 1} is missing).`)
    if (!(`faq.answer_${n}` in page)) fail(`${path}: faq.question_${n} has no answer.`)
  })
  proofOf({ ...copy, ...own }, path)
  for (const [key, value] of Object.entries(own)) {
    if (key === 'proof.lead' || key === 'proof.more' || isExample(key)) continue // ids, not words on the page; made-up examples
    for (const number of numbersIn(value)) {
      if (!knownNumbers.has(number)) fail(`${path} ${key}: the number ${number} is not in content/proof.md or content/home.md.`)
    }
  }
  if (own['hero.heading'] === copy['hero.heading']) fail(`${path} has the control's headline.`)
}
const slugs = versions.map((v) => v.slug)
const places = versions.map((v) => `${v.folder}/${v.number}`)
if (new Set(slugs).size !== slugs.length) fail('Two pages share a name: every file in content/versions/, content/industries/, content/twins/ and content/homepage/ needs its own.')
if (new Set(places).size !== places.length) fail('Two files in one content folder share a number.')
for (const v of versions.filter((page) => page.folder === 'i')) {
  if (!('hero.tools' in v.own)) fail(`${v.path} must set "hero.tools", the line about the tools that industry uses.`)
}
for (const v of versions.filter((page) => page.folder === 't')) {
  // its own section is either the three parts or the two jobs
  const hasJobs = 'jobs.pick' in v.own
  for (const key of [...TWIN_BASE_KEYS, ...(hasJobs ? TWIN_JOB_KEYS : TWIN_PART_KEYS)]) if (!(key in v.own)) fail(`${v.path} must set "${key}".`)
  const models = [['twin.scene', v.slug], ...(hasJobs ? TWIN_JOBS.map((job) => [`${job}.scene`, `${v.slug}-${job}`]) : [])]
  for (const [key] of models) if (!TWIN_SCENES.includes(v.own[key])) fail(`${v.path}: ${key} is one of ${TWIN_SCENES.join(', ')}.`)
  if (hasJobs && v.own['twin.layers'].split(',').length !== 3) fail(`${v.path}: twin.layers names the three layers, top to bottom, with commas between.`)
  if (hasJobs) {
    stepWords(v, 'twin.scene', 'twin')
    for (const job of TWIN_JOBS) stepWords(v, `${job}.scene`, job)
  }
  if (!TWIN_LAYOUTS.includes(v.own['twin.layout'])) fail(`${v.path}: twin.layout is one of ${TWIN_LAYOUTS.join(', ')}.`)
  if (!/digital twin/i.test(v.own['hero.heading'] || '')) fail(`${v.path}: a twin page's headline says "digital twin".`)
  posters(models.map(([, name]) => name))
  // the second half of a twin page: all of it, or none
  if ('works.heading' in v.own) {
    for (const key of TWIN_MORE_KEYS) if (!(key in v.own)) fail(`${v.path} must set "${key}".`)
    for (const n of DAY_JOBS) if (!/^\d{1,2}:\d{2}(am|pm)$/.test(v.own[`day.${n}.time`] || '')) fail(`${v.path}: day.${n}.time is written like 6:30am.`)
    if (listOf(v.own['day.quarters']).length !== 4) fail(`${v.path}: day.quarters names midnight, 6am, noon and 6pm.`)
    if (listOf(v.own['day.words']).length !== 2) fail(`${v.path}: day.words holds two notes: who comes in at nine, and what is done by then.`)
    if (!(Number(v.own['day.early']) <= Number(v.own['day.total']))) fail(`${v.path}: day.early (jobs before 9am) is a part of day.total.`)
    posters([`${v.slug}-day`])
  } else for (const key of TWIN_MORE_KEYS) if (key in v.own) fail(`${v.path} sets "${key}" without "works.heading".`)
}
for (const v of versions.filter((page) => page.folder === 'h')) {
  for (const key of HOMEPAGE_KEYS) if (!(key in v.own)) fail(`${v.path} must set "${key}".`)
  if (!HOME_SCENES.includes(v.own['model.scene'])) fail(`${v.path}: model.scene is one of ${HOME_SCENES.join(', ')}.`)
  else stepWords(v, 'model.scene', 'model')
  if (listOf(v.own['model.names']).length !== 2) fail(`${v.path}: model.names holds two names: the AI, and the owner.`)
  posters([v.slug])
}
if (slugs.includes('home') || slugs.includes('versions')) fail('"home" and "versions" are taken: rename that version file.')

// ---------- 3. The page's structure, as the live site checks its own ----------

const app = sources.map(([, source]) => source).join('\n')
const count = (pattern) => (app.match(pattern) || []).length
// one H1 on a version's page (App.jsx), the homepage (HomePage.jsx), a twin page (TwinPage.jsx)
// and the compare page (Versions.jsx)
for (const [path, source] of sources) {
  const found = (source.match(/<h1[\s>]/g) || []).length
  const wanted = /\/(App|HomePage|TwinPage|Versions)\.jsx$/.test(`/${path}`) ? 1 : 0
  if (found !== wanted) fail(`${path} should have ${wanted} H1, found ${found}.`)
}
const times = (path, id) => read(path).split(`id="${id}"`).length - 1
for (const id of ['book', 'my-cal-inline-30min', 'booking-fallback']) {
  const found = times('src/sections.jsx', id) + times('src/Booking.jsx', id)
  if (found !== 1) fail(`A page should have exactly one #${id}, found ${found}.`)
}
for (const path of ['src/App.jsx', 'src/HomePage.jsx', 'src/TwinPage.jsx']) {
  if (times(path, 'main') !== 1) fail(`${path} should have exactly one #main.`)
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

// ---------- 4. Liquid Glass UI: its files stay exactly as published ----------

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

// ---------- 5. The build: the control, a page per version and industry, the compare page ----------

const pages = [
  { path: 'index.html', title: copy['page.title'] },
  ...versions.map((v) => ({ path: `${v.folder}/${v.slug}/index.html`, title: v.own['page.title'], version: v.slug })),
  { path: 'versions/index.html', title: copy['versions.title'], version: 'versions' },
]
const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
if (!existsSync(join(root, 'dist/index.html'))) {
  fail('dist/index.html is missing: run `npm run build` first.')
} else {
  for (const page of pages) {
    if (!existsSync(join(root, 'dist', page.path))) {
      fail(`dist/${page.path} is missing.`)
      continue
    }
    const html = read(`dist/${page.path}`)
    const folder = join('dist', page.path, '..')
    if (/%PAGE_[A-Z]+%/.test(html)) fail(`dist/${page.path} still has a %PAGE_…% placeholder.`)
    if (!html.includes(`<title>${escapeHtml(page.title || '')}</title>`)) fail(`dist/${page.path} has the wrong <title>.`)
    if (page.version && !html.includes(`data-version="${page.version}"`)) fail(`dist/${page.path} does not name its version.`)
    if (!html.includes('noindex')) fail(`dist/${page.path} is not hidden from search engines.`)
    for (const [, path] of html.matchAll(/(?:src|href)="((?:\.\.?\/)+[^"#?]+)"/g)) {
      if (!existsSync(join(root, folder, path))) fail(`dist/${page.path} loads ${path}, which the build lacks.`)
    }
    if (html.includes('—')) fail(`dist/${page.path} contains an em dash.`)
  }
  for (const path of ['site-config.js', 'assets/john-von-640.jpg', 'assets/tsotne-photo-640.jpg', 'licenses/liquid-glass-ui.txt']) {
    if (!existsSync(join(root, 'dist', path))) fail(`dist/${path} is missing.`)
  }
  // the compare page's pictures, made by `npm run shots`
  for (const slug of ['home', ...slugs]) {
    for (const theme of ['light', 'dark']) {
      if (!existsSync(join(root, `public/shots/${slug}-${theme}.jpg`))) fail(`public/shots/${slug}-${theme}.jpg is missing: run \`npm run shots\`.`)
    }
  }
}

if (problems.length) {
  console.error(`${problems.length} problem${problems.length === 1 ? '' : 's'}:\n- ${problems.join('\n- ')}`)
  process.exit(1)
}
console.log(
  `All checks passed: the homepage, the control, ${versions.filter((v) => v.folder === 'v').length} product versions, ${versions.filter((v) => v.folder === 'i').length} industry pages and ${versions.filter((v) => v.folder === 't').length} digital twin pages, ${resultIds.size} results in the proof list, ${present.length} kit files, ${pages.length} pages built.`,
)
