import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { readCopy, versionFromFile } from './src/copy.js'

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const here = (path) => new URL(path, import.meta.url)
const home = () => readCopy(readFileSync(here('./content/home.md'), 'utf8'))

// The live site shows one page of this repository as its homepage: live.json names it, and
// `npm run build:live` builds that page alone (see "Publish to the live site" in the README).
const live = () => JSON.parse(readFileSync(here('./live.json'), 'utf8'))
const livePageCopy = () => {
  const { page } = live()
  const name = page.split('/').pop()
  return { name, folder: { versions: 'v', industries: 'i', twins: 't' }[page.split('/')[0]], own: readCopy(readFileSync(here(`./content/${page}`), 'utf8'), name) }
}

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
// file in content/industries/, to t/<slug>/index.html for each file in content/twins/, and
// to versions/index.html for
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
    for (const [source, folder] of [['versions', 'v'], ['industries', 'i'], ['twins', 't']]) {
      for (const name of readdirSync(here(`./content/${source}/`)).filter((file) => file.endsWith('.md'))) {
        const { slug, number } = versionFromFile(name)
        const own = readCopy(readFileSync(here(`./content/${source}/${name}`), 'utf8'), name)
        write(`${folder}/${slug}`, slug, own['page.title'], own['page.description'], { number, slug, folder, copy: own })
      }
    }
    write('versions', 'versions', copy['versions.title'], copy['versions.description'])
  },
})

// The live homepage: the one page live.json names, at the root of the site. Its HTML carries
// its words (as every built page does), and what the live site's pages have in their head:
// the address search engines should keep, the card shown when the page is shared, the live
// site's icons, and the organisation, the founders and the questions as structured data.
const livePage = () => {
  let out = 'dist'
  return {
    name: 'swj-live-page',
    apply: 'build',
    configResolved(config) {
      out = config.build.outDir
    },
    closeBundle() {
      const file = here(`./${out}/index.html`)
      const { siteUrl, path, shareImage, shareImageAlt, organization, founders } = live()
      const { name, folder, own } = livePageCopy()
      const { slug, number } = versionFromFile(name)
      const proof = readCopy(readFileSync(here('./content/proof.md'), 'utf8'), 'content/proof.md')
      const copy = { ...home(), ...proof, ...own }
      const title = escapeHtml(copy['page.title'])
      const description = escapeHtml(copy['page.description'])
      const address = siteUrl + path
      const image = siteUrl + shareImage
      const questions = []
      for (let n = 1; copy[`faq.question_${n}`]; n += 1) {
        questions.push({ '@type': 'Question', name: copy[`faq.question_${n}`], acceptedAnswer: { '@type': 'Answer', text: copy[`faq.answer_${n}`] } })
      }
      const data = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': ['Organization', 'ProfessionalService'],
            '@id': `${siteUrl}/#org`,
            name: organization.name,
            url: `${siteUrl}/`,
            description: organization.description,
            areaServed: 'Music',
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
          { '@type': 'FAQPage', '@id': `${siteUrl}/#faq`, mainEntity: questions },
        ],
      }
      const safe = (value) => JSON.stringify(value).replace(/</g, '\\u003c')
      const glass = readdirSync(here(`./${out}/app/`)).find((item) => /^runtime-.*\.js$/.test(item))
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
        `<meta property="og:image:alt" content="${escapeHtml(shareImageAlt)}">`,
        '<meta name="twitter:card" content="summary_large_image">',
        `<meta name="twitter:title" content="${title}">`,
        `<meta name="twitter:description" content="${description}">`,
        `<meta name="twitter:image" content="${image}">`,
        `<meta name="twitter:image:alt" content="${escapeHtml(shareImageAlt)}">`,
        '<link rel="icon" href="/favicon.ico" sizes="32x32">',
        '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
        '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
        `<script type="application/ld+json">${safe(data)}</script>`,
        `<script type="application/json" id="page-copy">${safe({ number, slug, folder, copy: own })}</script>`,
        ...(glass ? [`<link rel="modulepreload" crossorigin href="./app/${glass}">`] : []),
      ]
      const html = readFileSync(file, 'utf8')
        .replace('<html lang="en"', `<html lang="en" data-version="${slug}" data-base="./"`)
        .replace(/<!-- A test page:[^\n]*\n<meta name="robots"[^\n]*\n/, '')
        .replace(/<link rel="icon" href="\.\/favicon\.svg"[^\n]*\n/, '')
        .replace(/<noscript>[\s\S]*?<\/noscript>/, `<noscript><p>${escapeHtml(copy['page.description'])}</p><p>This page needs JavaScript. <a href="/secondbrain">${escapeHtml(copy['footer.secondbrain_link'])}</a></p></noscript>`)
        .replace('</head>', `${head.join('\n')}\n</head>`)
      if (/noindex/.test(html) || !html.includes('data-version=')) throw new Error('The live page was not written as expected: check index.html against livePage() in vite.config.js.')
      writeFileSync(file, html)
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
