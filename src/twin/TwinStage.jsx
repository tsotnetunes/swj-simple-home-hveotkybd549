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
 * The 3D scene starts when the model is near the screen, so a model further down the page
 * costs nothing until the visitor is on the way to it.
 *
 * @param {{ kind: string, name: string, theme: 'light'|'dark', focus: number, labels: string[],
 *           notes?: string[], view?: number, words?: string[][], turn?: string, hint?: boolean,
 *           onTurn?: () => void, onPick: (index: number) => void, description: string }} props
 *   `name` names this model on its page: its picture is public/twins/<name>-<theme>.webp.
 *   `notes` are captions the scene has places for (the names of the stack's layers); with
 *   `notesUnder` each is centred under its point instead of ending to the left of it.
 *   `first` marks the model of the first screen: its picture loads before anything else.
 *   `view` is the step in sight; `words[view]` are the words that step writes on the model.
 *   `turn` says what a click does (for a screen reader); the tap mark in the corner beckons while `hint` is on.
 *   `numbers` gives each label a small number, which the scene keeps (what is waiting there).
 *   `data` is handed to the scene (see its file).
 *   `onLive` is told once, when the 3D model has taken the place of its picture.
 */
export function TwinStage({ kind, name, theme, focus, labels, notes = [], notesUnder = false, first = false, view = 0, words = [], turn = '', hint = false, numbers = false, data, onLive, onTurn, onPick, description }) {
  const canvas = useRef(null)
  const tags = useRef([])
  const captions = useRef([])
  const marks = useRef([])
  const counts = useRef([])
  const scene = useRef(null)
  const [live, setLive] = useState(false)
  const [marked, setMarked] = useState([]) // which words the scene has places for
  const stale = useRef(false) // the words changed, so their sizes must be read again
  const latest = useRef({ theme, focus })
  latest.current = { theme, focus }
  const under = useRef(notesUnder)
  under.current = notesUnder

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
        captionHeight: captions.current[0]?.offsetHeight || 0,
        marks: marks.current.map((mark) => (mark ? [mark.offsetWidth / 2, mark.offsetHeight / 2] : [0, 0])),
      }
    }
    const resized = new ResizeObserver(() => {
      sizes = null
    })
    resized.observe(canvas.current.parentElement)
    // A style is written only when it changes: most frames move a label by less than the
    // tenth of a pixel it is placed to.
    const was = new WeakMap()
    const set = (node, key, value) => {
      let last = was.get(node)
      if (!last) was.set(node, (last = {}))
      if (last[key] === value) return
      last[key] = value
      node.style[key] = value
    }
    const place = (points, ends, spots) => {
      if (!sizes || stale.current) measure()
      stale.current = false
      const boxes = [] // where each label ended up: a word may sit under one
      points.forEach((point, i) => {
        const tag = tags.current[i]
        if (!tag) return
        // a thing the camera has left out of the frame (a close view) has no label
        const gone = point.x < -12 || point.x > sizes.width + 12 || point.y < -12 || point.y > sizes.height + 12
        const clear = gone ? 0 : point.shown ?? 1
        set(tag, 'opacity', clear.toFixed(2).replace(/\.?0+$/, ''))
        set(tag, 'pointerEvents', clear < 0.5 ? 'none' : '')
        const count = counts.current[i]
        if (count && point.badge !== undefined && count.textContent !== point.badge) {
          count.textContent = point.badge
          count.classList.toggle('is-clear', point.badge === '✓')
        }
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
        set(tag, 'transform', `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${lift})`)
        const topOf = point.side ? (point.side > 0 ? y + 5 : y - 5 - 2 * halfH) : y - halfH
        boxes[i] = { x, top: topOf, bottom: topOf + 2 * halfH }
      })
      // a caption ends just left of its point, or sits centred under it
      ends.forEach((point, i) => {
        const caption = captions.current[i]
        if (!caption) return
        if ('dx' in point) {
          // the point is on the edge of the model: the caption lies beyond it
          const halfW = (sizes.captions[i] - 12) / 2
          const halfH = sizes.captionHeight / 2
          const x = Math.max(halfW + 2, Math.min(sizes.width - halfW - 2, point.x + point.dx * (halfW + 7)))
          const y = Math.max(halfH + 2, Math.min(sizes.height - halfH - 2, point.y + point.dy * (halfH + 7)))
          set(caption, 'transform', `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`)
        } else if (under.current) {
          const halfW = (sizes.captions[i] - 12) / 2
          const x = Math.max(halfW + 2, Math.min(sizes.width - halfW - 2, point.x))
          const y = Math.min(sizes.height - sizes.captionHeight - 2, point.y + 6)
          set(caption, 'transform', `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, 0)`)
        } else {
          const x = Math.max(sizes.captions[i], point.x)
          set(caption, 'transform', `translate(${x.toFixed(1)}px, ${point.y.toFixed(1)}px) translate(calc(-100% - 10px), -50%)`)
        }
        set(caption, 'opacity', point.shown.toFixed(2))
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
        set(mark, 'transform', `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`)
        set(mark, 'opacity', point.shown.toFixed(2))
      })
    }
    const start = () =>
      import('./scene.js')
      .then(({ createTwinScene }) => {
        if (gone || !canvas.current) return
        scene.current = createTwinScene(canvas.current, {
          kind,
          theme: latest.current.theme,
          focus: latest.current.focus,
          still: prefersStill(),
          data,
          onLayout: place,
        })
        // for `npm run shots`, which saves each model's picture from here
        window.__twins = { ...window.__twins, [name]: scene.current }
        setMarked(scene.current.callouts)
        setLive(true)
        onLive?.()
      })
      .catch(() => {
        // no WebGL, or the file did not arrive: the poster stays
      })
    // Start when the model is within about half a screen of the window (at once, for a
    // model that is already there): until then its picture stands in for it.
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        near.disconnect()
        start()
      },
      { rootMargin: '60% 0px' },
    )
    near.observe(canvas.current.parentElement)
    return () => {
      gone = true
      near.disconnect()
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
  const canTurn = live && onTurn && scene.current?.turns

  return (
    <div className={live ? 'twin-stage is-live' : 'twin-stage'} data-twin={name}>
      <img
        className="twin-poster"
        src={file(`twins/${name}-${theme}.webp`)}
        alt=""
        decoding="async"
        loading={first ? 'eager' : 'lazy'}
        fetchPriority={first ? 'high' : 'auto'}
      />
      <canvas ref={canvas} role="img" aria-label={description} />
      {canTurn && (
        <button type="button" className="twin-turn" onClick={onTurn} aria-label={turn} title={turn}>
          {/* the tap mark: it beckons until this model has been tapped once, then stays quietly */}
          <span className={hint ? 'twin-tap is-new' : 'twin-tap'} aria-hidden="true" />
        </button>
      )}
      {/* The tabs are the real control; these repeat it for a pointer, on the model. */}
      <div className="twin-tags" aria-hidden="true">
        {notes.map((note, i) => (
          <span
            className={notesUnder ? 'twin-note is-under' : 'twin-note'}
            key={note}
            style={{ opacity: 0 }}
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
            key={i}
            style={{ opacity: 0 }}
            ref={(node) => {
              marks.current[i] = node
            }}
          >
            {(words[mark.view] || [])[mark.n] ?? (words[mark.view] || [])[0] ?? ''}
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
            className={`twin-tag${i === focus ? ' is-on' : ''}${numbers ? ' has-count' : ''}`}
            onClick={() => onPick(i)}
          >
            {label}
            {numbers && (
              <span
                className="twin-count"
                ref={(node) => {
                  counts.current[i] = node
                }}
              />
            )}
          </button>
        ))}
      </div>
    </div>
  )
}
