// Which page this is, and its words. One build holds the control, every product version,
// every industry page and every digital twin page; the address decides which one shows:
// /v/<slug>/, /i/<slug>/ or /t/<slug>/ (set on
// <html> by the build), or ?v=<slug> on the control's address, which also works with
// `npm run dev`.
import homeText from '../content/home.md?raw'
import proofText from '../content/proof.md?raw'
import { readCopy, versionFromFile } from './copy.js'

const versionFiles = import.meta.glob('../content/versions/*.md', { query: '?raw', import: 'default', eager: true })
const industryFiles = import.meta.glob('../content/industries/*.md', { query: '?raw', import: 'default', eager: true })
const twinFiles = import.meta.glob('../content/twins/*.md', { query: '?raw', import: 'default', eager: true })

const shared = { ...readCopy(homeText), ...readCopy(proofText, 'content/proof.md') }

const pagesFrom = (files, folder) =>
  Object.entries(files)
    .map(([path, text]) => ({ ...versionFromFile(path), folder, copy: { ...shared, ...readCopy(text, path) } }))
    .sort((a, b) => a.number - b.number)

/** The control (number 0, slug "home"), then each product version in the order of its file name. */
export const VERSIONS = [{ number: 0, slug: 'home', folder: '', copy: shared }, ...pagesFrom(versionFiles, 'v')]
/** Each industry page, in the order of its file name. */
export const INDUSTRIES = pagesFrom(industryFiles, 'i')
/** Each digital twin page, in the order of its file name. */
export const TWINS = pagesFrom(twinFiles, 't')

const root = document.documentElement
const asked = root.dataset.version || new URLSearchParams(window.location.search).get('v') || 'home'

/** True on /versions/, the page that shows all of them side by side. */
export const isComparePage = asked === 'versions'
export const version = [...VERSIONS, ...INDUSTRIES, ...TWINS].find((v) => v.slug === asked) || VERSIONS[0]
/** True on a digital twin page, which has its own first screen (TwinPage.jsx). */
export const isTwinPage = version.folder === 't'
/** The way back to the folder the control lives in: "./", "../" or "../../". */
export const base = root.dataset.base || './'

const copy = version.copy

export const has = (key) => key in copy

/** One string of this page, by its copy key. */
export function t(key) {
  if (!(key in copy)) throw new Error(`No copy key "${key}" for the page "${version.slug}"`)
  return copy[key]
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
