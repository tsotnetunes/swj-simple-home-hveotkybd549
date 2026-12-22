import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { faqOf } from './src/content-keys.js'
import { readCopy, versionFromFile } from './src/copy.js'

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const here = (path) => new URL(path, import.meta.url)
const home = () => readCopy(readFileSync(here('./content/home.md'), 'utf8'))

// Each folder of content/ is a kind of page, at an address of its own.
const FOLDERS = { homepage: 'h', versions: 'v', industries: 'i', twins: 't' }

// The live site shows pages of this repository at addresses of its own: live.json lists
// them (the homepage, and /digital-twin/), and `npm run build:live` builds those alone (see
// "Publish to the live site" in the README).
const live = () => JSON.parse(readFileSync(here('./live.json'), 'utf8'))
const livePages = () =>
  live().pages.map((entry) => {
    const name = entry.page.split('/').pop()
    return {
      ...entry,
      file: name,
      folder: FOLDERS[entry.page.split('/')[0]],
      own: readCopy(readFileSync(here(`./content/${entry.page}`), 'utf8'), name),
    }
  })
const livePageCopy = () => livePages()[0]

// The <title> and the description come from content/home.md, like every other word; on the
// live site, from the page that is the homepage.
const pageHead = (isLive) => ({
  name: 'swj-page-head',
  transformIndexHtml(html) {
    const copy = isLive ? { ...home(), ...livePageCopy().own } : home()
    return html
      .replace('%PAGE_TITLE%', escapeHtml(copy['page.title']))
      .replace('%PAGE_DESCRIPTION%', escapeHtml(copy['page.description']))
  },
})

// One address per page. After the build, the control's index.html is copied to
// v/<slug>/index.html for each file in content/versions/, to i/<slug>/index.html for each
// file in content/industries/, to t/<slug>/index.html for each file in content/twins/, to
// h/<slug>/index.html for each file in content/homepage/, and to versions/index.html for
// the compare page: the same script and stylesheet, its own title and description, and on
// <html> the version's name and the way back to the shared files.
const versionPages = () => ({
  name: 'swj-version-pages',
  apply: 'build',
  closeBundle() {
    // The glass kit fetches its drawing code after the page's script has run: every page
    // asks for that file from its HTML instead, so the two download side by side.
    const glass = readdirSync(here('./dist/app/')).find((file) => /^runtime-.*\.js$/.test(file))
    let control = readFileSync(here('./dist/index.html'), 'utf8')
    if (glass && !control.includes(glass)) {
      control = control.replace('</head>', `<link rel="modulepreload" crossorigin href="./app/${glass}">\n</head>`)
      writeFileSync(here('./dist/index.html'), control)
    }
    const copy = home()
    // `page` is a version's number, folder and own words: its HTML carries them, so its
    // script need not hold every page's words (src/site.jsx reads them back).
    const write = (folder, version, title, description, page) => {
      const up = '../'.repeat(folder.split('/').length)
      const extra = page ? [`<script type="application/json" id="page-copy">${JSON.stringify(page).replace(/</g, '\\u003c')}</script>`] : []
      const html = control
        .replace('<html lang="en"', `<html lang="en" data-version="${version}" data-base="${up}"`)
        .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`)
        .replace(/(<meta name="description" content=")[^"]*(")/, `$1${escapeHtml(description)}$2`)
        .replace('</head>', `${extra.join('\n')}\n</head>`)
        .replaceAll('="./', `="${up}`)
      mkdirSync(here(`./dist/${folder}/`), { recursive: true })
      writeFileSync(here(`./dist/${folder}/index.html`), html)
    }
    for (const [source, folder] of Object.entries(FOLDERS)) {
      for (const name of readdirSync(here(`./content/${source}/`)).filter((file) => file.endsWith('.md'))) {
        const { slug, number } = versionFromFile(name)
        const own = readCopy(readFileSync(here(`./content/${source}/${name}`), 'utf8'), name)
        write(`${folder}/${slug}`, slug, own['page.title'], own['page.description'], { number, slug, folder, copy: own })
      }
    }
    write('versions', 'versions', copy['versions.title'], copy['versions.description'])
  },
})

// The live pages: each page live.json lists, at its address on the live site. A page's HTML
// carries its words (as every built page does), and what the live site's pages have in
// their head: the address search engines should keep, the card shown when the page is
// shared, the live site's icons, and the organisation, the founders and the questions as
// structured data. The homepage is the build's own index.html. Any other page gets a folder
// of its own with everything it needs in it (its script and stylesheet, its pictures, its
// images), so that it stays as it is when the homepage is built and placed again.
const livePage = () => {
  let out = 'dist'
  return {
    name: 'swj-live-page',
    apply: 'build',
    configResolved(config) {
      out = config.build.outDir
    },
    closeBundle() {
      const settings = live()
      const { siteUrl, organization, founders } = settings
      const built = readFileSync(here(`./${out}/index.html`), 'utf8')
      const proof = readCopy(readFileSync(here('./content/proof.md'), 'utf8'), 'content/proof.md')
      const safe = (value) => JSON.stringify(value).replace(/</g, '\\u003c')
      const glass = readdirSync(here(`./${out}/app/`)).find((item) => /^runtime-.*\.js$/.test(item))

      const write = (entry) => {
        const { slug, number } = versionFromFile(entry.file)
        const copy = { ...home(), ...proof, ...entry.own }
        const title = escapeHtml(copy['page.title'])
        const description = escapeHtml(copy['page.description'])
        const address = siteUrl + entry.path
        const image = siteUrl + (entry.shareImage || settings.shareImage)
        const imageAlt = escapeHtml(entry.shareImageAlt || settings.shareImageAlt)
        // how far the page is from the top of the site, to reach the site's own site-config.js
        const up = '../'.repeat(entry.path.split('/').filter(Boolean).length) || './'
        const questions = faqOf(copy).map((n) => ({
          '@type': 'Question',
          name: copy[`faq.question_${n}`],
          acceptedAnswer: { '@type': 'Answer', text: copy[`faq.answer_${n}`] },
        }))
        const data = {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': ['Organization', 'ProfessionalService'],
              '@id': `${siteUrl}/#org`,
              name: organization.name,
              url: `${siteUrl}/`,
              description: organization.description,
              founder: founders.map((person) => ({ '@id': `${siteUrl}/#${person.id}` })),
            },
            ...founders.map((person) => ({
              '@type': 'Person',
              '@id': `${siteUrl}/#${person.id}`,
              name: person.name,
              url: person.url,
              sameAs: [person.url],
              jobTitle: person.jobTitle,
              worksFor: { '@id': `${siteUrl}/#org` },
            })),
            { '@type': 'FAQPage', '@id': `${address}#faq`, mainEntity: questions },
          ],
        }
        const head = [
          `<link rel="canonical" href="${address}">`,
          '<meta property="og:type" content="website">',
          `<meta property="og:site_name" content="${escapeHtml(organization.name)}">`,
          `<meta property="og:url" content="${address}">`,
          `<meta property="og:title" content="${title}">`,
          `<meta property="og:description" content="${description}">`,
          `<meta property="og:image" content="${image}">`,
          '<meta property="og:image:type" content="image/png">',
          '<meta property="og:image:width" content="1200">',
          '<meta property="og:image:height" content="630">',
          `<meta property="og:image:alt" content="${imageAlt}">`,
          '<meta name="twitter:card" content="summary_large_image">',
          `<meta name="twitter:title" content="${title}">`,
          `<meta name="twitter:description" content="${description}">`,
          `<meta name="twitter:image" content="${image}">`,
          `<meta name="twitter:image:alt" content="${imageAlt}">`,
          '<link rel="icon" href="/favicon.ico" sizes="32x32">',
          '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
          '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
          `<script type="application/ld+json">${safe(data)}</script>`,
          `<script type="application/json" id="page-copy">${safe({ number, slug, folder: entry.folder, copy: entry.own })}</script>`,
          ...(glass ? [`<link rel="modulepreload" crossorigin href="./app/${glass}">`] : []),
        ]
        const html = built
          .replace('<html lang="en"', `<html lang="en" data-version="${slug}" data-base="./"`)
          .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
          .replace(/<meta name="description" content="[^"]*"/, `<meta name="description" content="${description}"`)
          .replace(/<!-- A test page:[^\n]*\n<meta name="robots"[^\n]*\n/, '')
          .replace(/<link rel="icon" href="\.\/favicon\.svg"[^\n]*\n/, '')
          .replace('src="./site-config.js"', `src="${up}site-config.js"`)
          .replace(/<noscript>[\s\S]*?<\/noscript>/, `<noscript><p>${escapeHtml(copy['page.description'])}</p><p>This page needs JavaScript. You can still book: <a href="${settings.bookingUrl}">${escapeHtml(copy['cta.primary'])}</a>.</p></noscript>`)
          .replace('</head>', `${head.join('\n')}\n</head>`)
        if (/noindex/.test(html) || !html.includes('data-version=') || !html.includes(`src="${up}site-config.js"`)) {
          throw new Error(`The live page ${entry.name} was not written as expected: check index.html against livePage() in vite.config.js.`)
        }
        if (entry.path === '/') {
          writeFileSync(here(`./${out}/index.html`), html)
          return
        }
        // a page of its own: a folder that holds all it needs
        const root = fileURLToPath(here(`./${out}/`))
        const folder = `${root}${entry.path.replace(/^\/|\/$/g, '')}`
        mkdirSync(`${folder}/twins`, { recursive: true })
        cpSync(`${root}app`, `${folder}/app`, { recursive: true })
        cpSync(`${root}assets`, `${folder}/assets`, { recursive: true, filter: (source) => !/[\\/]og-[^\\/]*\.png$/.test(source) })
        for (const picture of readdirSync(`${root}twins`)) {
          if (picture.startsWith(`${slug}-`)) cpSync(`${root}twins/${picture}`, `${folder}/twins/${picture}`)
        }
        writeFileSync(`${folder}/index.html`, html)
      }

      const pages = livePages()
      // the pages in folders first: they are written from the build as Vite left it
      for (const entry of pages.filter((item) => item.path !== '/')) write(entry)
      for (const entry of pages.filter((item) => item.path === '/')) write(entry)
    },
  }
}

export default defineConfig(({ mode }) => {
  const isLive = mode === 'live'
  return {
  // Relative paths: the built page works from any folder, a GitHub Pages project
  // address today, the root of systemswithjudgment.com later.
  base: './',
  // The page's own script and stylesheet go in app/, apart from the images in assets/, so
  // the build can sit beside the live site's files without mixing with them.
  build: { assetsDir: 'app' },
  // true in the build for the live site, where the page drops what only a preview has: the
  // Preview label, the links to the other pages under test, a page named in the address.
  define: { __LIVE__: JSON.stringify(isLive) },
  plugins: [react(), tailwindcss(), pageHead(isLive), isLive ? livePage() : versionPages()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  }
})
