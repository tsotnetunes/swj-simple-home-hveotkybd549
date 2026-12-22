// Takes the site's pictures from the built pages:
//   public/shots/   the first screen of every page on a phone, light and dark, for the
//                   compare page (/versions/)
//   public/twins/   each 3D model of the digital twin pages and of the homepage as a
//                   picture, light and dark: what the page shows until the 3D code has
//                   loaded, and where 3D is missing
// Run it after a change to a headline, a question or a 3D scene, then build again and
// commit the pictures:
//
//   npm run build && npm run shots && npm run build
//
// To retake one group only, name its folder: `npm run shots -- t` (v, i, t or h; "home" for
// the control), or one page: `npm run shots -- twin-all`.
//
// It needs Playwright, which is not one of the page's own packages:
//   npm install --no-save playwright && npx playwright install chromium
const { createServer } = require('node:http')
const { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } = require('node:fs')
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
const posters = join(root, 'public/twins')
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain', '.webp': 'image/webp' }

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
  mkdirSync(posters, { recursive: true })
  await new Promise((resolve) => server.listen(0, resolve))
  const origin = `http://localhost:${server.address().port}`
  const slugsIn = (folder) => (existsSync(join(dist, folder)) ? readdirSync(join(dist, folder)) : [])
  const only = process.argv.slice(2)
  const wanted = (group, slug) => !only.length || only.includes(group) || only.includes(slug)
  const pages = [
    ...(wanted('home') ? [['home', '/']] : []),
    ...['v', 'i', 't', 'h'].flatMap((folder) => slugsIn(folder).filter((slug) => wanted(folder, slug)).map((slug) => [slug, `/${folder}/${slug}/`])),
  ]
  // the pages with 3D models
  const modelled = pages.filter(([, path]) => /^\/[th]\//.test(path))
  // software WebGL, so the glass and the 3D models are drawn the same on any machine
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })

  // every model on the page has drawn. A model starts when it is near the window, so each
  // one is brought into view first
  const allModelsLive = async () => {
    const stages = [...document.querySelectorAll('.twin-stage')]
    if (!stages.length) throw new Error('This page has no model.')
    for (const stage of stages) {
      stage.scrollIntoView({ block: 'center' })
      for (let tries = 0; !(window.__twins && window.__twins[stage.dataset.twin]); tries += 1) {
        if (tries > 900) throw new Error(`The model ${stage.dataset.twin} never started.`)
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
    }
    window.scrollTo(0, 0)
  }
  // the first model on the page has drawn
  const firstModelLive = () => {
    const stage = document.querySelector('.twin-stage')
    return !!(stage && window.__twins && window.__twins[stage.dataset.twin])
  }

  // 1. the posters: each model alone, with no background
  for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, colorScheme: theme, reducedMotion: 'reduce' })
    for (const [, path] of modelled) {
      const page = await context.newPage()
      await page.goto(origin + path, { waitUntil: 'load' })
      await page.evaluate(allModelsLive)
      // each model on the page, alone, in the shape it asks for, 520 px on its short side
      const pictures = await page.evaluate(async () => {
        const out = {}
        for (const stage of document.querySelectorAll('.twin-stage')) {
          const model = window.__twins[stage.dataset.twin]
          const [w, h] = model.aspect >= 1 ? [Math.round(520 * model.aspect), 520] : [520, Math.round(520 / model.aspect)]
          stage.style.cssText = `width:${w}px;height:${h}px;aspect-ratio:auto;flex:none;max-width:none`
          await new Promise((resolve) => setTimeout(resolve, 400)) // the scene follows its box
          out[stage.dataset.twin] = model.snapshot('image/webp', 0.9)
        }
        return out
      })
      for (const [name, picture] of Object.entries(pictures)) {
        writeFileSync(join(posters, `${name}-${theme}.webp`), Buffer.from(picture.split(',')[1], 'base64'))
        console.log(`twins/${name}-${theme}.webp`)
      }
      await page.close()
    }
    await context.close()
  }

  // 2. the first screens, on a phone. Motion is off, so a 3D model is one still frame.
  for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width: 390, height: 640 }, deviceScaleFactor: 2, colorScheme: theme, reducedMotion: 'reduce' })
    for (const [slug, path] of pages) {
      const page = await context.newPage()
      await page.goto(origin + path, { waitUntil: 'load' })
      if (modelled.some(([name]) => name === slug)) await page.waitForFunction(firstModelLive, null, { timeout: 90000 })
      await page.waitForTimeout(1800) // the glass draws after the first paint
      await page.screenshot({ path: join(out, `${slug}-${theme}.jpg`), type: 'jpeg', quality: 78 })
      await page.close()
      console.log(`shots/${slug}-${theme}.jpg`)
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
