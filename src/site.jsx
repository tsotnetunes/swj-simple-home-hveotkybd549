// Which page this is, and its words. One build holds the control, every product version,
// every industry page and every digital twin page; the address decides which one shows:
// /v/<slug>/, /i/<slug>/ or /t/<slug>/ (set on
// <html> by the build), or ?v=<slug> on the control's address, which also works with
// `npm run dev`.
import { HOME, shared } from './shared-copy.js'

const root = document.documentElement
// On the live site (`npm run build:live`) the page is the one the build chose: an address
// cannot ask for another, and the other pages' words are not shipped.
const asked = root.dataset.version || (__LIVE__ ? '' : new URLSearchParams(window.location.search).get('v')) || 'home'

/** True on /versions/, the page that shows all of them side by side. */
export const isComparePage = asked === 'versions'

// A built page carries its own words: the build writes them into its HTML as
// <script type="application/json" id="page-copy">, so a page never downloads the words of
// the other pages. Where there is none (a page named in the address with ?v=<slug>, as
// `npm run dev` does), every page's words are fetched and the one asked for is picked.
const carried = () => {
  try {
    const page = JSON.parse(document.getElementById('page-copy').textContent)
    return page.slug === asked ? { ...page, copy: { ...shared, ...page.copy } } : null
  } catch (error) {
    return null
  }
}
/** This page: its number, its slug, the folder its address starts with, and its words. */
export let version = asked === 'home' || isComparePage ? HOME : carried() || HOME
/** Set while the words of a page named in the address are on their way: main.jsx waits for
 *  it before it draws anything. Null on every built page. */
export const ready =
  !__LIVE__ && version === HOME && asked !== 'home' && !isComparePage
    ? import('./all-pages.js').then(({ findPage }) => {
        version = findPage(asked) || HOME
      })
    : null
/** True on a digital twin page, which has its own first screen (TwinPage.jsx). */
export const isTwinPage = () => version.folder === 't'
/** The way back to the folder the control lives in: "./", "../" or "../../". */
export const base = root.dataset.base || './'

export const has = (key) => key in version.copy

/** One string of this page, by its copy key. */
export function t(key) {
  if (!(key in version.copy)) throw new Error(`No copy key "${key}" for the page "${version.slug}"`)
  return version.copy[key]
}

/** The same, with `*words*` set in italics. */
export function rich(key) {
  return t(key)
    .split(/\*([^*]+)\*/)
    .map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))
}

const config = window.SITE_CONFIG || {}
/** A link to the full site: absolute while this page lives elsewhere, relative once it moves in. */
export const site = (path) => (config.siteUrl || '') + path
/** A file that ships beside the control page: an image, a screenshot. */
export const file = (path) => base + path
/** The address of a version's own page. */
export const pageOf = (v) => (v.folder ? `${base}${v.folder}/${v.slug}/` : base)
