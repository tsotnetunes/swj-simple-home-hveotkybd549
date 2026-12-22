// Checks on the pages built for the live site (`npm run build:live`, in dist-live/), before
// they are placed there: each is the page live.json names, at its address; search engines
// may keep it; nothing of the preview is left on it; and every file it asks for is in the
// build, beside it.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'dist-live')
const problems = []

if (!existsSync(join(out, 'index.html'))) {
  console.error('dist-live/index.html is missing: run `npm run build:live` first.')
  process.exit(1)
}
const live = JSON.parse(readFileSync(join(root, 'live.json'), 'utf8'))
const done = []

for (const entry of live.pages) {
  const fail = (message) => problems.push(`${entry.name}: ${message}`)
  const folder = join(out, entry.path.replace(/^\/|\/$/g, ''))
  const slug = entry.page.split('/').pop().replace(/^\d+-/, '').replace(/\.md$/, '')
  const address = live.siteUrl + entry.path
  const shareImage = entry.shareImage || live.shareImage
  if (!/^\/([a-z0-9-]+\/)*$/.test(entry.path)) fail(`its address ${entry.path} must start and end with "/" (lower-case letters, digits and hyphens).`)
  if (!existsSync(join(folder, 'index.html'))) {
    fail(`${entry.path}index.html is not in the build.`)
    continue
  }
  const html = readFileSync(join(folder, 'index.html'), 'utf8')

  if (!html.includes(`data-version="${slug}"`)) fail(`the page is not ${slug}, the one live.json names.`)
  if (/noindex|nofollow/.test(html)) fail('the page still asks search engines not to keep it.')
  if (!html.includes(`<link rel="canonical" href="${address}">`)) fail('the page does not name its address on the live site (rel="canonical").')
  for (const tag of ['og:title', 'og:description', 'og:image', 'og:url', 'twitter:card']) {
    if (!html.includes(`"${tag}"`)) fail(`the share card is missing ${tag}.`)
  }
  // the share card is in the build, and the page names it by its address on the live site
  const card = shareImage.split('?')[0]
  if (!existsSync(join(out, card))) fail(`the share card ${card} is not in the build: run \`npm run card\` and build again.`)
  if (!html.includes(`<meta property="og:image" content="${live.siteUrl}${shareImage}">`)) fail('the page does not name the share card of live.json (og:image).')
  if ((html.match(/<title>/g) || []).length !== 1) fail('the page needs exactly one <title>.')
  if (html.includes('—')) fail('the page has an em dash.')
  // the live site's own settings, at the top of the site
  const up = '../'.repeat(entry.path.split('/').filter(Boolean).length) || './'
  if (!html.includes(`src="${up}site-config.js"`)) fail(`the page does not load the live site's site-config.js (${up}site-config.js).`)

  let page = null
  try {
    page = JSON.parse(html.match(/<script type="application\/json" id="page-copy">(.*?)<\/script>/s)[1])
  } catch (error) {
    fail('the page does not carry its words (the page-copy script).')
  }
  if (page && page.slug !== slug) fail(`the words on the page are those of ${page.slug}, not ${slug}.`)

  let data = null
  try {
    data = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])
  } catch (error) {
    fail('the structured data is missing or is not JSON.')
  }
  const faq = data?.['@graph']?.find((item) => item['@type'] === 'FAQPage')
  if (!faq || faq.mainEntity.length < 1) fail('the structured data has no questions.')

  // every file the page asks for is in the build beside it, and none has a name GitHub
  // Pages would drop
  for (const [, path] of html.matchAll(/(?:src|href)="\.\/([^"#?]+)"/g)) {
    if (!existsSync(join(folder, path))) fail(`the page asks for ${path}, which is not beside it in the build.`)
  }
  const scripts = readdirSync(join(folder, 'app'))
  for (const name of scripts) {
    if (/^[_.#~]/.test(name)) fail(`app/${name}: GitHub Pages does not serve a file whose name starts with "${name[0]}".`)
  }
  const bundle = scripts.filter((name) => name.endsWith('.js')).map((name) => readFileSync(join(folder, 'app', name), 'utf8')).join('\n')
  // what only a preview has must not be in the live script (the page's words travel as
  // written in content/home.md, notes and all: what is looked for is the code that would
  // show them)
  for (const [word, what] of [['preview-pill', 'the Preview label'], ['"versions/"', 'the link to the compare page'], ['compare-group', 'the compare page']]) {
    if (bundle.includes(word)) fail(`the live script still has ${what} ("${word}").`)
  }
  if (!bundle.includes('Free 30-minute session') && !html.includes('Free 30-minute session')) fail('the booking button label "Free 30-minute session" is missing.')
  // the images the script asks for by name are beside the page
  for (const [, image] of bundle.matchAll(/assets\/((?:logos\/)?[a-z0-9-]+\.(?:webp|jpg|png|svg))/g)) {
    if (!existsSync(join(folder, 'assets', image))) fail(`assets/${image} is not beside the page.`)
  }
  // the picture of every 3D model on the page
  const models = page?.folder === 'h' ? [''] : page?.folder === 't' ? ['', ...(page.copy['jobs.pick'] ? ['-ask', '-work'] : []), ...(page.copy['works.heading'] ? ['-day'] : [])] : []
  for (const name of models) {
    for (const theme of ['light', 'dark']) {
      if (!existsSync(join(folder, `twins/${slug}${name}-${theme}.webp`))) fail(`twins/${slug}${name}-${theme}.webp is missing.`)
    }
  }
  // the second brain page is replaced by /digital-twin/: no live page links to it
  if (html.includes('/secondbrain') || bundle.includes('/secondbrain')) fail('the page still links to /secondbrain.')
  done.push(`${entry.name} (${slug}) at ${address}`)
}

if (problems.length) {
  for (const problem of problems) console.error(`- ${problem}`)
  console.error(`\n${problems.length} problem(s) with the live pages.`)
  process.exit(1)
}
console.log(`The live pages are ready: ${done.join('; ')}.`)
