// Puts a page built for the live site (dist-live/, from `npm run build:live`) into the live
// site's files:
//
//   node scripts/place-live.mjs [page ...] [folder of the live site]
//
// The pages are the names in live.json: `home` (the homepage) and `digital-twin`. Without a
// name it places the homepage alone, so the other pages stay as they are until they are
// named: `npm run place:live -- digital-twin`. Without a folder it is the one above this
// one, which is right when this repository sits in the live site's repository
// (johnvon23/ai-services) as _home/.
//
// The homepage: it writes index.html, replaces app/ (the page's script and stylesheet) and
// the model pictures in twins/, and adds the images and the licence text the page needs.
// Any other page has a folder of its own (digital-twin/) with all it needs in it; the
// folder is replaced whole.
//
// It never touches the live site's own site-config.js, robots.txt, icons or other pages, it
// stops if an image it would add already exists there with other contents, and it replaces
// a folder only if that folder holds a page built here.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'dist-live')
const live = JSON.parse(readFileSync(join(root, 'live.json'), 'utf8'))
const names = live.pages.map((entry) => entry.name)
const asked = process.argv.slice(2)
const wanted = asked.filter((word) => names.includes(word))
const elsewhere = asked.filter((word) => !names.includes(word))
if (elsewhere.length > 1) {
  console.error(`Not a page of live.json (${names.join(', ')}): ${elsewhere.join(', ')}`)
  process.exit(1)
}
const site = resolve(elsewhere[0] || join(root, '..'))
const pages = live.pages.filter((entry) => (wanted.length ? wanted.includes(entry.name) : entry.path === '/'))

if (!existsSync(join(out, 'index.html'))) {
  console.error('dist-live/index.html is missing: run `npm run build:live` and `npm run check:live` first.')
  process.exit(1)
}
for (const mark of ['CNAME', 'site-config.js', '_assemble.py']) {
  if (!existsSync(join(site, mark))) {
    console.error(`${site} does not look like the live site's folder (no ${mark}).`)
    process.exit(1)
  }
}

const files = (folder) => readdirSync(folder, { recursive: true }).map(String).filter((name) => statSync(join(folder, name)).isFile())
const same = (a, b) => readFileSync(a).equals(readFileSync(b))
const builtHere = (file) => existsSync(file) && /<html lang="en" data-version="[^"]+" data-base=/.test(readFileSync(file, 'utf8'))

// images and the licence text at the top of the site are added, never changed
const added = []
for (const folder of ['assets', 'licenses']) {
  for (const name of files(join(out, folder))) {
    const from = join(out, folder, name)
    const to = join(site, folder, name)
    if (existsSync(to)) {
      if (!same(from, to)) {
        console.error(`${folder}/${name} is already on the live site with other contents. Nothing was changed.`)
        process.exit(1)
      }
      continue
    }
    added.push([from, to])
  }
}
// a page's folder is replaced only if it is a page's folder
for (const entry of pages.filter((item) => item.path !== '/')) {
  const folder = entry.path.replace(/^\/|\/$/g, '')
  if (existsSync(join(site, folder)) && !builtHere(join(site, folder, 'index.html'))) {
    console.error(`${folder}/ is on the live site and is not a page built here. Nothing was changed.`)
    process.exit(1)
  }
  if (!existsSync(join(out, folder, 'index.html'))) {
    console.error(`dist-live/${folder}/index.html is missing: run \`npm run build:live\` first.`)
    process.exit(1)
  }
}

for (const [from, to] of added) {
  mkdirSync(dirname(to), { recursive: true })
  cpSync(from, to)
}
if (added.length) console.log(`Added at the top of the site: ${added.map(([, to]) => relative(site, to)).join(', ')}`)

for (const entry of pages) {
  if (entry.path === '/') {
    const html = readFileSync(join(out, 'index.html'), 'utf8')
    const slug = html.match(/data-version="([^"]+)"/)[1]
    rmSync(join(site, 'app'), { recursive: true, force: true })
    cpSync(join(out, 'app'), join(site, 'app'), { recursive: true })
    rmSync(join(site, 'twins'), { recursive: true, force: true })
    mkdirSync(join(site, 'twins'))
    const pictures = readdirSync(join(out, 'twins')).filter((name) => new RegExp(`^${slug}(-[a-z]+)?-(light|dark)\\.webp$`).test(name))
    for (const name of pictures) cpSync(join(out, 'twins', name), join(site, 'twins', name))
    cpSync(join(out, 'index.html'), join(site, 'index.html'))
    console.log(`Placed ${entry.name} (${slug}) at /: index.html, app/ (${readdirSync(join(site, 'app')).length} files), twins/ (${pictures.length} pictures)`)
    continue
  }
  const folder = entry.path.replace(/^\/|\/$/g, '')
  rmSync(join(site, folder), { recursive: true, force: true })
  cpSync(join(out, folder), join(site, folder), { recursive: true })
  console.log(`Placed ${entry.name} at ${entry.path}: ${folder}/ (${files(join(site, folder)).length} files)`)
}
