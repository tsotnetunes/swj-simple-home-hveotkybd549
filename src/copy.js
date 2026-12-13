// Reads a page's words from a copy file: a `<!-- copy:key -->` marker, then the text up to
// the next blank line. It is the format of index.md in johnvon23/ai-services, so the files
// move between the two projects unchanged. Used by the page, the build and the checks.
const MARKER = /^<!--\s*copy:([a-z0-9_.-]+)\s*-->$/

export function readCopy(text, source = 'content/home.md') {
  const lines = text.split(/\r?\n/)
  const values = {}
  lines.forEach((line, index) => {
    const match = MARKER.exec(line.trim())
    if (!match) return
    const key = match[1]
    if (key in values) throw new Error(`Duplicate copy key in ${source}: ${key}`)
    const words = []
    for (const next of lines.slice(index + 1)) {
      if (!next.trim()) break
      words.push(next.trim())
    }
    if (!words.length) throw new Error(`Empty copy key in ${source}: ${key}`)
    values[key] = words.join(' ')
  })
  return values
}

/** A version's number and address from its file name: `…/03-retention-warning.md` is
 *  version 3 at /v/retention-warning/. */
export function versionFromFile(path) {
  const match = /(\d+)-([a-z0-9-]+)\.md$/.exec(path)
  if (!match) throw new Error(`A version file is named like 03-retention-warning.md, not ${path}`)
  return { number: Number(match[1]), slug: match[2] }
}

/** The ids in a `proof.more` line: "dubspot, growth343". */
export const listOf = (text) => (text || '').split(',').map((part) => part.trim()).filter(Boolean)
