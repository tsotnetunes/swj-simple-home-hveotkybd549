// Takes the pictures the compare page (/versions/) shows: the first screen of the control,
// every version and every industry page on a phone, light and dark, into public/shots/. Run it after a change to a
// headline or a question, then build again and commit the pictures:
//
//   npm run build && npm run shots && npm run build
//
// It needs Playwright, which is not one of the page's own packages:
//   npm install --no-save playwright && npx playwright install chromium
const { createServer } = require('node:http')
const { existsSync, mkdirSync, readdirSync, readFileSync, statSync } = require('node:fs')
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
const out = join(root, 'public/shots')
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain' }

// the built site, served from dist/ for the length of the run
const server = createServer((request, response) => {
  let path = join(dist, decodeURIComponent(new URL(request.url, 'http://localhost').pathname))
  if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html')
  if (!path.startsWith(dist) || !existsSync(path)) {
    response.writeHead(404).end()
    return
  }
  response.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }).end(readFileSync(path))
})

;(async () => {
  if (!existsSync(join(dist, 'index.html'))) throw new Error('Run `npm run build` first.')
  mkdirSync(out, { recursive: true })
  await new Promise((resolve) => server.listen(0, resolve))
  const origin = `http://localhost:${server.address().port}`
  const pages = [['home', '/'], ...['v', 'i'].flatMap((folder) => readdirSync(join(dist, folder)).map((slug) => [slug, `/${folder}/${slug}/`]))]
  // software WebGL, so the glass is drawn the same on any machine
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width: 390, height: 640 }, deviceScaleFactor: 2, colorScheme: theme })
    for (const [slug, path] of pages) {
      const page = await context.newPage()
      await page.goto(origin + path, { waitUntil: 'load' })
      await page.waitForTimeout(1800) // the glass draws after the first paint
      await page.screenshot({ path: join(out, `${slug}-${theme}.jpg`), type: 'jpeg', quality: 78 })
      await page.close()
      console.log(`${slug}-${theme}.jpg`)
    }
    await context.close()
  }
  await browser.close()
  server.close()
})().catch((error) => {
  console.error(error.message)
  server.close()
  process.exit(1)
})
