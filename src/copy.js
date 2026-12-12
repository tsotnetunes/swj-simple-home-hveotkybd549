// Reads the page's words from content/home.md: a `<!-- copy:key -->` marker, then the
// text up to the next blank line. It is the format of index.md in johnvon23/ai-services,
// so the file moves between the two projects unchanged. Used by the page and by the build.
const MARKER = /^<!--\s*copy:([a-z0-9_.-]+)\s*-->$/

export function readCopy(text) {
  const lines = text.split(/\r?\n/)
  const values = {}
  lines.forEach((line, index) => {
    const match = MARKER.exec(line.trim())
    if (!match) return
    const key = match[1]
    if (key in values) throw new Error(`Duplicate copy key in content/home.md: ${key}`)
    const words = []
    for (const next of lines.slice(index + 1)) {
      if (!next.trim()) break
      words.push(next.trim())
    }
    if (!words.length) throw new Error(`Empty copy key in content/home.md: ${key}`)
    values[key] = words.join(' ')
  })
  return values
}
