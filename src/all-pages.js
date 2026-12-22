// Every page's words at once. Only the compare page (/versions/) needs them all: a built
// page carries its own words in its HTML (vite.config.js writes them there), so this file
// stays out of every other page. It is also what finds a page named in the address
// (?v=<slug> on the control, which is how `npm run dev` shows a version).
import { readCopy, versionFromFile } from './copy.js'
import { HOME, shared } from './shared-copy.js'

const versionFiles = import.meta.glob('../content/versions/*.md', { query: '?raw', import: 'default', eager: true })
const industryFiles = import.meta.glob('../content/industries/*.md', { query: '?raw', import: 'default', eager: true })
const twinFiles = import.meta.glob('../content/twins/*.md', { query: '?raw', import: 'default', eager: true })
const homeFiles = import.meta.glob('../content/homepage/*.md', { query: '?raw', import: 'default', eager: true })

const pagesFrom = (files, folder) =>
  Object.entries(files)
    .map(([path, text]) => ({ ...versionFromFile(path), folder, copy: { ...shared, ...readCopy(text, path) } }))
    .sort((a, b) => a.number - b.number)

/** The control (number 0, slug "home"), then each product version in the order of its file name. */
export const VERSIONS = [HOME, ...pagesFrom(versionFiles, 'v')]
/** Each industry page, in the order of its file name. */
export const INDUSTRIES = pagesFrom(industryFiles, 'i')
/** Each digital twin page, in the order of its file name. */
export const TWINS = pagesFrom(twinFiles, 't')
/** The live homepage, and any other page of its kind. */
export const HOMEPAGES = pagesFrom(homeFiles, 'h')

export const findPage = (slug) => [...HOMEPAGES, ...VERSIONS, ...INDUSTRIES, ...TWINS].find((v) => v.slug === slug)
