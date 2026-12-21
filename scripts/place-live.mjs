// Puts the page built for the live site (dist-live/, from `npm run build:live`) into the
// live site's files:   node scripts/place-live.mjs [folder of the live site]
// Without a folder it is the one above this one, which is right when this repository sits
// in the live site's repository (johnvon23/ai-services) as _home/.
//
// It writes index.html, replaces app/ (the page's script and stylesheet) and the model
// pictures in twins/, and adds the images and the licence text the page needs. It never
// touches the live site's own site-config.js, robots.txt, icons or other pages, and it
// stops if an image it would add already exists there with other contents.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'dist-live')
const site = resolve(process.argv[2] || join(root, '..'))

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

const html = readFileSync(join(out, 'index.html'), 'utf8')
const slug = html.match(/data-version="([^"]+)"/)[1]
const files = (folder) => readdirSync(folder, { recursive: true }).map(String).filter((name) => statSync(join(folder, name)).isFile())
const same = (a, b) => readFileSync(a).equals(readFileSync(b))

// images and the licence text are added, never changed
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

rmSync(join(site, 'app'), { recursive: true, force: true })
cpSync(join(out, 'app'), join(site, 'app'), { recursive: true })
rmSync(join(site, 'twins'), { recursive: true, force: true })
mkdirSync(join(site, 'twins'))
const pictures = readdirSync(join(out, 'twins')).filter((name) => name === `${slug}-light.webp` || name === `${slug}-dark.webp` || new RegExp(`^${slug}-[a-z]+-(light|dark)\\.webp$`).test(name))
for (const name of pictures) cpSync(join(out, 'twins', name), join(site, 'twins', name))
for (const [from, to] of added) {
  mkdirSync(dirname(to), { recursive: true })
  cpSync(from, to)
}
cpSync(join(out, 'index.html'), join(site, 'index.html'))

console.log(`Placed the ${slug} page in ${site}:`)
console.log(`  index.html, app/ (${readdirSync(join(site, 'app')).length} files), twins/ (${pictures.length} pictures)`)
console.log(added.length ? `  added: ${added.map(([, to]) => relative(site, to)).join(', ')}` : '  no new images')
