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

// The <title> and the description come from content/home.md, like every other word.
const pageHead = () => ({
  name: 'swj-page-head',
  transformIndexHtml(html) {
    const copy = home()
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
    const control = readFileSync(here('./dist/index.html'), 'utf8')
    const copy = home()
    const write = (folder, version, title, description) => {
      const up = '../'.repeat(folder.split('/').length)
      const html = control
        .replace('<html lang="en"', `<html lang="en" data-version="${version}" data-base="${up}"`)
        .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`)
        .replace(/(<meta name="description" content=")[^"]*(")/, `$1${escapeHtml(description)}$2`)
        .replaceAll('="./', `="${up}`)
      mkdirSync(here(`./dist/${folder}/`), { recursive: true })
      writeFileSync(here(`./dist/${folder}/index.html`), html)
    }
    for (const [source, folder] of [['versions', 'v'], ['industries', 'i'], ['twins', 't']]) {
      for (const name of readdirSync(here(`./content/${source}/`)).filter((file) => file.endsWith('.md'))) {
        const { slug } = versionFromFile(name)
        const own = readCopy(readFileSync(here(`./content/${source}/${name}`), 'utf8'), name)
        write(`${folder}/${slug}`, slug, own['page.title'], own['page.description'])
      }
    }
    write('versions', 'versions', copy['versions.title'], copy['versions.description'])
  },
})

export default defineConfig({
  // Relative paths: the built page works from any folder, a GitHub Pages project
  // address today, the root of systemswithjudgment.com later.
  base: './',
  // The page's own script and stylesheet go in app/, apart from the images in assets/, so
  // the build can sit beside the live site's files without mixing with them.
  build: { assetsDir: 'app' },
  plugins: [react(), tailwindcss(), pageHead(), versionPages()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
})
