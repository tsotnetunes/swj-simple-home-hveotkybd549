// Makes the homepage's share card: the picture a link to the live site shows in a chat, a
// feed or an email (og:image, 1200 x 630). It is the homepage's first screen as a card:
// the name, the headline with its coral words, the line under it, the address, and a
// still of the page's first 3D model, taken from the built page.
//
//   npm run build && npm run card
//
// It writes the file live.json names as the homepage's `shareImage` (in public/, so the
// next build carries it). Name another page of live.json to draw that page's card instead:
// `npm run card -- digital-twin`. Platforms keep a card by its address: to change a card,
// give it a new file name in live.json (og-home-3.png), run this, and build and place the
// live page.
//
// It needs Playwright, as `npm run shots` does:
//   npm install --no-save playwright && npx playwright install chromium
const { createServer } = require('node:http')
const { existsSync, readFileSync, statSync } = require('node:fs')
const { extname, join } = require('node:path')

let chromium
try {
  ;({ chromium } = require('playwright'))
} catch (error) {
  console.error('Playwright is missing: npm install --no-save playwright && npx playwright install chromium')
  process.exit(1)
}

const root = join(__dirname, '..')
const dist = join(root, 'dist')
const live = JSON.parse(readFileSync(join(root, 'live.json'), 'utf8'))
// the card shows the homepage, or the page of live.json that was named
const entry = live.pages.find((item) => item.name === (process.argv[2] || 'home'))
if (!entry) {
  console.error(`Not a page of live.json: ${process.argv[2]}`)
  process.exit(1)
}
const shown = entry.page
const page = shown.split('/')
const folder = { homepage: 'h', versions: 'v', industries: 'i', twins: 't' }[page[0]]
const slug = page[1].replace(/^\d+-/, '').replace(/\.md$/, '')
const target = join(root, 'public', entry.shareImage.split('?')[0])
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain', '.webp': 'image/webp' }

if (!existsSync(join(dist, folder, slug, 'index.html'))) {
  console.error(`dist/${folder}/${slug}/ is missing: run \`npm run build\` first.`)
  process.exit(1)
}

// the words of the card, read from the page's own copy so they cannot drift from it
const { readCopy } = (() => {
  // src/copy.js is an ES module; its reader is small enough to repeat here
  const readCopy = (text) => {
    const values = {}
    const lines = text.split('\n')
    lines.forEach((line, index) => {
      const match = line.trim().match(/^<!--\s*copy:([a-z0-9_.-]+)\s*-->$/)
      if (!match) return
      const value = []
      for (const next of lines.slice(index + 1)) {
        if (!next.trim()) break
        value.push(next.trim())
      }
      values[match[1]] = value.join(' ')
    })
    return values
  }
  return { readCopy }
})()
const copy = { ...readCopy(readFileSync(join(root, 'content/home.md'), 'utf8')), ...readCopy(readFileSync(join(root, 'content', shown), 'utf8')) }
const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
// (each sentence of the headline starts a line of its own, as on the page)
const heading = escape(copy['hero.heading'])
  .replace(/\*([^*]+)\*/g, '<em>$1</em>')
  .split(/(?<=[.?!])\s+/)
  .map((sentence) => `<span>${sentence}</span>`)
  .join(' ')
// the line under the headline: the last sentence of the page's opening paragraph
const sub = escape(copy['hero.sub'].split(/(?<=\.)\s+/).pop())
const address = (live.siteUrl + entry.path).replace(/^https?:\/\//, '').replace(/\/$/, '')

const server = createServer((request, response) => {
  let path = join(dist, decodeURIComponent(new URL(request.url, 'http://localhost').pathname))
  if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html')
  if (!path.startsWith(dist) || !existsSync(path)) {
    response.writeHead(404).end()
    return
  }
  response.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }).end(readFileSync(path))
})

const card = (model) => `<!doctype html><html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Inter', -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; -webkit-font-smoothing: antialiased; }
  #card { position: relative; width: 1200px; height: 630px; overflow: hidden; color: #0b0b0c; background:
      radial-gradient(46% 62% at 10% 22%, rgba(255, 90, 72, 0.20), transparent 72%),
      radial-gradient(50% 66% at 92% 12%, rgba(92, 124, 255, 0.20), transparent 72%),
      #f4f4f7; }
  .mark { position: absolute; left: 72px; top: 56px; font-weight: 650; font-size: 27px; letter-spacing: -0.01em; }
  .mark i, em { font-style: normal; color: #ff5a48; }
  .words { position: absolute; left: 72px; top: 116px; bottom: 92px; width: 560px; display: flex; flex-direction: column; justify-content: center; gap: 24px; }
  h1 { font-family: 'Inter Display', 'Inter', -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 70px; line-height: 1; letter-spacing: -0.035em; font-weight: 800; }
  h1 span { display: block; text-wrap: balance; }
  p { width: 520px; font-size: 28px; line-height: 1.3; color: #5e5e66; font-weight: 450; }
  .url { position: absolute; left: 72px; bottom: 50px; color: #8a8a92; font-size: 22px; font-weight: 550; }
  img { position: absolute; right: -12px; top: 36px; width: 600px; }
</style></head><body><div id="card">
  <div class="mark">${escape(copy['header.brand'])}<i>_</i></div>
  <div class="words"><h1>${heading}</h1><p>${sub}</p></div>
  <div class="url">${escape(address)}</div>
  <img src="${model}" alt="">
</div></body></html>`

;(async () => {
  await new Promise((resolve) => server.listen(0, resolve))
  const port = server.address().port
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    // the first model, in light, at rest, alone on a clear background
    const shot = await (await browser.newContext({ viewport: { width: 1360, height: 1000 }, deviceScaleFactor: 2, colorScheme: 'light', reducedMotion: 'reduce' })).newPage()
    await shot.goto(`http://localhost:${port}/${folder}/${slug}/`, { waitUntil: 'load' })
    await shot.waitForSelector('.twin-stage.is-live', { timeout: 120000 })
    await shot.addStyleTag({ content: 'html,body,main,.hero,.twin-hero{background:transparent !important;background-image:none !important} .twin-tap,.twin-caption{display:none !important}' })
    await shot.waitForTimeout(900)
    const model = (await shot.locator('.twin-figure .twin-stage').screenshot({ omitBackground: true })).toString('base64')
    // the card, drawn at twice its size and saved at 1200 x 630
    const draw = await (await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 })).newPage()
    await draw.setContent(card(`data:image/png;base64,${model}`))
    await draw.waitForTimeout(400)
    const big = (await draw.locator('#card').screenshot()).toString('base64')
    const small = await (await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })).newPage()
    await small.setContent(`<body style="margin:0"><img id="c" src="data:image/png;base64,${big}" style="display:block;width:1200px;height:630px"></body>`)
    await small.waitForTimeout(200)
    await small.locator('#c').screenshot({ path: target })
    console.log(`Wrote ${target.replace(root + '/', '')}: 1200 x 630, "${copy['hero.heading'].replace(/\*/g, '')}"`)
  } finally {
    await browser.close()
    server.close()
  }
})()
