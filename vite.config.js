import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { readCopy } from './src/copy.js'

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// The <title> and the description come from content/home.md, like every other word.
const pageHead = () => ({
  name: 'swj-page-head',
  transformIndexHtml(html) {
    const copy = readCopy(readFileSync(new URL('./content/home.md', import.meta.url), 'utf8'))
    return html
      .replace('%PAGE_TITLE%', escapeHtml(copy['page.title']))
      .replace('%PAGE_DESCRIPTION%', escapeHtml(copy['page.description']))
  },
})

export default defineConfig({
  // Relative paths: the built page works from any folder, a GitHub Pages project
  // address today, the root of systemswithjudgment.com later.
  base: './',
  // The page's own script and stylesheet go in app/, apart from the images in assets/, so
  // the build can sit beside the live site's files without mixing with them.
  build: { assetsDir: 'app' },
  plugins: [react(), tailwindcss(), pageHead()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
})
