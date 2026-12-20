import { useEffect, useRef, useState } from 'react'
import { file } from '../site.jsx'

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A digital twin model on a twin page: a 3D scene that shows the part each answer is about.
 * A picture of the model (public/twins/, made by `npm run shots`) is there from the first
 * paint; the 3D code loads after it and draws over it, and where a browser cannot draw 3D
 * the picture simply stays. The labels on the model pick an answer, like the tabs do. A
 * model that explains itself in steps moves to the next step when it is clicked anywhere
 * else: the page keeps the step (`view`) and shows the words that go with it.
 *
 * @param {{ kind: string, name: string, theme: 'light'|'dark', focus: number, labels: string[],
 *           notes?: string[], view?: number, words?: string[][], turn?: string, hint?: boolean,
 *           onTurn?: () => void, onPick: (index: number) => void, description: string }} props
 *   `name` names this model on its page: its picture is public/twins/<name>-<theme>.webp.
 *   `notes` are captions the scene has places for (the names of the stack's layers).
 *   `view` is the step in sight; `words[view]` are the words that step writes on the model.
 *   `turn` says what a click does (for a screen reader, and as the hint while `hint` is on).
 */
export function TwinStage({ kind, name, theme, focus, labels, notes = [], view = 0, words = [], turn = '', hint = false, onTurn, onPick, description }) {
  const canvas = useRef(null)
  const tags = useRef([])
  const captions = useRef([])
  const marks = useRef([])
  const scene = useRef(null)
  const [live, setLive] = useState(false)
  const [marked, setMarked] = useState([]) // which words the scene has places for
  const stale = useRef(false) // the words changed, so their sizes must be read again
  const latest = useRef({ theme, focus })
  latest.current = { theme, focus }

  useEffect(() => {
    let gone = false
    // The labels' own sizes, read once and again when the stage changes size, so that a
    // label near the edge can be held inside the stage instead of being cut off.
    let sizes = null
    const measure = () => {
      const box = canvas.current.parentElement
      sizes = {
        width: box.clientWidth,
        height: box.clientHeight,
        tags: tags.current.map((tag) => (tag ? [tag.offsetWidth / 2, tag.offsetHeight / 2] : [0, 0])),
        captions: captions.current.map((caption) => (caption ? caption.offsetWidth + 12 : 0)),
        marks: marks.current.map((mark) => (mark ? [mark.offsetWidth / 2, mark.offsetHeight / 2] : [0, 0])),
      }
    }
    const resized = new ResizeObserver(() => {
      sizes = null
    })
    resized.observe(canvas.current.parentElement)
    const place = (points, ends, spots) => {
      if (!sizes || stale.current) measure()
      stale.current = false
      const boxes = [] // where each label ended up: a word may sit under one
      points.forEach((point, i) => {
        const tag = tags.current[i]
        if (!tag) return
        const [halfW, halfH] = sizes.tags[i]
        let x = point.x
        let y = point.y
        let lift = '-50%'
        if ('dx' in point) {
          // the point is on the edge of the thing's stand: the label lies beyond it
          x += point.dx * (halfW + 5)
          y += point.dy * (halfH + 5)
        } else if (point.side) {
          lift = point.side > 0 ? '5px' : 'calc(-100% - 5px)'
        }
        x = Math.max(halfW + 2, Math.min(sizes.width - halfW - 2, x))
        if (!point.side) y = Math.max(halfH + 2, Math.min(sizes.height - halfH - 2, y))
        tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${lift})`
        const topOf = point.side ? (point.side > 0 ? y + 5 : y - 5 - 2 * halfH) : y - halfH
        boxes[i] = { x, top: topOf, bottom: topOf + 2 * halfH }
      })
      // a caption ends just left of its point
      ends.forEach((point, i) => {
        const caption = captions.current[i]
        if (!caption) return
        const x = Math.max(sizes.captions[i], point.x)
        caption.style.transform = `translate(${x.toFixed(1)}px, ${point.y.toFixed(1)}px) translate(calc(-100% - 10px), -50%)`
        caption.style.opacity = point.shown.toFixed(2)
      })
      // the words a step writes on the model: centred on their point, kept inside the stage
      spots.forEach((point, i) => {
        const mark = marks.current[i]
        if (!mark) return
        const [halfW, halfH] = sizes.marks[i] || [0, 0]
        const box = point.under === undefined ? null : boxes[point.under]
        const x = Math.max(halfW + 2, Math.min(sizes.width - halfW - 2, box ? box.x : point.x))
        let y = Math.max(halfH + 2, Math.min(sizes.height - halfH - 2, point.y))
        if (box) {
          // under its label, or over it where the stage ends just below
          y = box.bottom + halfH + 2
          if (y + halfH > sizes.height - 2) y = box.top - halfH - 2
        }
        mark.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`
        mark.style.opacity = point.shown.toFixed(2)
      })
    }
    import('./scene.js')
      .then(({ createTwinScene }) => {
        if (gone || !canvas.current) return
        scene.current = createTwinScene(canvas.current, {
          kind,
          theme: latest.current.theme,
          focus: latest.current.focus,
          still: prefersStill(),
          onLayout: place,
        })
        // for `npm run shots`, which saves each model's picture from here
        window.__twins = { ...window.__twins, [name]: scene.current }
        setMarked(scene.current.callouts)
        setLive(true)
      })
      .catch(() => {
        // no WebGL, or the file did not arrive: the poster stays
      })
    return () => {
      gone = true
      resized.disconnect()
      scene.current?.dispose()
      scene.current = null
    }
  }, [kind, name])

  useEffect(() => {
    scene.current?.setFocus(focus)
  }, [focus, live])
  useEffect(() => {
    scene.current?.setTheme(theme)
  }, [theme, live])
  useEffect(() => {
    scene.current?.setView(view)
  }, [view, live])
  useEffect(() => {
    stale.current = true
  }, [focus, view, marked, words])
  const canTurn = live && onTurn && scene.current?.views > 1

  return (
    <div className={live ? 'twin-stage is-live' : 'twin-stage'} data-twin={name}>
      <img className="twin-poster" src={file(`twins/${name}-${theme}.webp`)} alt="" />
      <canvas ref={canvas} role="img" aria-label={description} />
      {canTurn && (
        <button type="button" className="twin-turn" onClick={onTurn} aria-label={turn}>
          {hint && (
            <span className="twin-hint" aria-hidden="true">
              {turn}
            </span>
          )}
        </button>
      )}
      {/* The tabs are the real control; these repeat it for a pointer, on the model. */}
      <div className="twin-tags" aria-hidden="true">
        {notes.map((note, i) => (
          <span
            className="twin-note"
            key={note}
            ref={(node) => {
              captions.current[i] = node
            }}
          >
            {note}
          </span>
        ))}
        {marked.map((mark, i) => (
          <span
            className="twin-word"
            key={`${mark.view}-${mark.only ?? mark.n}`}
            style={{ opacity: 0 }}
            ref={(node) => {
              marks.current[i] = node
            }}
          >
            {(words[mark.view] || [])[mark.only ?? mark.n] ?? (words[mark.view] || [])[0] ?? ''}
          </span>
        ))}
        {labels.map((label, i) => (
          <button
            type="button"
            tabIndex={-1}
            key={label}
            ref={(node) => {
              tags.current[i] = node
            }}
            className={i === focus ? 'twin-tag is-on' : 'twin-tag'}
            onClick={() => onPick(i)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
