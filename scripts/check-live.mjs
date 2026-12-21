// Checks on the page built for the live site (`npm run build:live`, in dist-live/), before
// it is placed there: it is the page live.json names, search engines may keep it, nothing of
// the preview is left on it, and every file it asks for is in the build.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'dist-live')
const problems = []
const fail = (message) => problems.push(message)

if (!existsSync(join(out, 'index.html'))) {
  console.error('dist-live/index.html is missing: run `npm run build:live` first.')
  process.exit(1)
}
const live = JSON.parse(readFileSync(join(root, 'live.json'), 'utf8'))
const html = readFileSync(join(out, 'index.html'), 'utf8')
const slug = live.page.split('/').pop().replace(/^\d+-/, '').replace(/\.md$/, '')

if (!html.includes(`data-version="${slug}"`)) fail(`The page is not ${slug}, the one live.json names.`)
if (/noindex|nofollow/.test(html)) fail('The page still asks search engines not to keep it.')
if (!html.includes(`<link rel="canonical" href="${live.siteUrl}${live.path}">`)) fail('The page does not name its address on the live site (rel="canonical").')
for (const tag of ['og:title', 'og:description', 'og:image', 'og:url', 'twitter:card']) {
  if (!html.includes(`"${tag}"`)) fail(`The share card is missing ${tag}.`)
}
// the share card is in the build, and the page names it by its address on the live site
const card = live.shareImage.split('?')[0]
if (!existsSync(join(out, card))) fail(`The share card ${card} is not in the build: run \`npm run card\` and build again.`)
if (!html.includes(`<meta property="og:image" content="${live.siteUrl}${live.shareImage}">`)) fail('The page does not name the share card of live.json (og:image).')
if ((html.match(/<title>/g) || []).length !== 1) fail('The page needs exactly one <title>.')
if (html.includes('—')) fail('The page has an em dash.')

let page = null
try {
  page = JSON.parse(html.match(/<script type="application\/json" id="page-copy">(.*?)<\/script>/s)[1])
} catch (error) {
  fail('The page does not carry its words (the page-copy script).')
}
if (page && page.slug !== slug) fail(`The words on the page are those of ${page.slug}, not ${slug}.`)

let data = null
try {
  data = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])
} catch (error) {
  fail('The structured data is missing or is not JSON.')
}
const faq = data?.['@graph']?.find((item) => item['@type'] === 'FAQPage')
if (!faq || faq.mainEntity.length < 1) fail('The structured data has no questions.')

// every file the page asks for is in the build, and none has a name GitHub Pages would drop
for (const [, path] of html.matchAll(/(?:src|href)="\.\/([^"#?]+)"/g)) {
  if (path !== 'site-config.js' && !existsSync(join(out, path))) fail(`The page asks for ${path}, which is not in the build.`)
}
const scripts = readdirSync(join(out, 'app'))
for (const name of scripts) {
  if (/^[_.#~]/.test(name)) fail(`app/${name}: GitHub Pages does not serve a file whose name starts with "${name[0]}".`)
}
const bundle = scripts.filter((name) => name.endsWith('.js')).map((name) => readFileSync(join(out, 'app', name), 'utf8')).join('\n')
// what only a preview has must not be in the live script
// (the page's words travel as written in content/home.md, notes and all: what is looked
// for here is the code that would show them)
for (const [word, what] of [['preview-pill', 'the Preview label'], ['"versions/"', 'the link to the compare page'], ['compare-group', 'the compare page']]) {
  if (bundle.includes(word)) fail(`The live script still has ${what} ("${word}").`)
}
if (!bundle.includes('Free 30-minute session') && !html.includes('Free 30-minute session')) fail('The booking button label "Free 30-minute session" is missing.')
for (const name of ['', '-ask', '-work']) {
  for (const theme of ['light', 'dark']) {
    if (page?.folder === 't' && page.copy['jobs.pick'] && !existsSync(join(out, `twins/${slug}${name}-${theme}.webp`))) fail(`twins/${slug}${name}-${theme}.webp is missing.`)
  }
}

if (problems.length) {
  for (const problem of problems) console.error(`- ${problem}`)
  console.error(`\n${problems.length} problem(s) with the live page.`)
  process.exit(1)
}
console.log(`The live page is ready: ${slug}, at ${live.siteUrl}${live.path}, with ${faq.mainEntity.length} questions and ${scripts.length} files in app/.`)
