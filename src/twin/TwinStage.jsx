import { useEffect, useRef, useState } from 'react'
import { track } from '../analytics.js'
import { file } from '../site.jsx'

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A digital twin model on a twin page: a 3D scene that shows the part each answer is about.
 * A picture of the model (public/twins/, made by `npm run shots`) is there from the first
 * paint; the 3D code loads after it and draws over it, and where a browser cannot draw 3D
 * the picture simply stays. The labels on the model pick an answer, like the tabs do. A
 * model with several views changes to the next one when it is clicked anywhere else.
 *
 * @param {{ kind: string, name: string, theme: 'light'|'dark', focus: number, labels: string[],
 *           notes?: string[], views?: string[], turn?: string, onPick: (index: number) => void,
 *           description: string }} props
 *   `name` names this model on its page: its picture is public/twins/<name>-<theme>.webp.
 *   `notes` are captions the scene has places for (the names of the stack's layers).
 *   `views` are the names of the model's views, in order; `turn` says what a click does.
 */
export function TwinStage({ kind, name, theme, focus, labels, notes = [], views = [], turn = '', onPick, description }) {
  const canvas = useRef(null)
  const tags = useRef([])
  const captions = useRef([])
  const scene = useRef(null)
  const [live, setLive] = useState(false)
  const [view, setView] = useState(0)
  const [turned, setTurned] = useState(false)
  const latest = useRef({ theme, focus })
  latest.current = { theme, focus }

  useEffect(() => {
    let gone = false
    // The labels' own sizes, read once and again when the stage changes size, so that a
    // label near the edge can be held inside the stage instead of being cut off.
    let sizes = null
    const measure = () => {
      const box = canvas.current.parentElement
      // the tag that names the view sits in the bottom left corner: labels keep off it
      const corner = box.querySelector('.twin-view')
      sizes = {
        corner: corner ? { right: corner.offsetLeft + corner.offsetWidth + 4, top: corner.offsetTop - 3 } : null,
        width: box.clientWidth,
        height: box.clientHeight,
        tags: tags.current.map((tag) => (tag ? [tag.offsetWidth / 2, tag.offsetHeight / 2] : [0, 0])),
        captions: captions.current.map((caption) => (caption ? caption.offsetWidth + 12 : 0)),
      }
    }
    const resized = new ResizeObserver(() => {
      sizes = null
    })
    remeasure.current = () => {
      sizes = null
    }
    resized.observe(canvas.current.parentElement)
    const place = (points, ends) => {
      if (!sizes) measure()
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
        if (sizes.corner && x - halfW < sizes.corner.right && y + halfH > sizes.corner.top) y = sizes.corner.top - halfH
        tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${lift})`
      })
      // a caption ends just left of its point
      ends.forEach((point, i) => {
        const caption = captions.current[i]
        if (!caption) return
        const x = Math.max(sizes.captions[i], point.x)
        caption.style.transform = `translate(${x.toFixed(1)}px, ${point.y.toFixed(1)}px) translate(calc(-100% - 10px), -50%)`
        caption.style.opacity = point.shown.toFixed(2)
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
  // the tag that names the view changes width with its words: have the sizes read again
  const remeasure = useRef(() => {})
  useEffect(() => {
    remeasure.current()
  }, [view, turned, live])

  const next = () => {
    const to = (view + 1) % views.length
    setView(to)
    setTurned(true)
    track('twin_view_changed', { model: name, view: views[to].toLowerCase() })
  }
  const canTurn = live && views.length > 1

  return (
    <div className={live ? 'twin-stage is-live' : 'twin-stage'} data-twin={name}>
      <img className="twin-poster" src={file(`twins/${name}-${theme}.webp`)} alt="" />
      <canvas ref={canvas} role="img" aria-label={description} />
      {canTurn && (
        <button type="button" className="twin-turn" onClick={next} aria-label={`${turn}. ${views[view]}.`}>
          <span className="twin-view" aria-hidden="true">
            <span className="twin-view-dots">
              {views.map((label, i) => (
                <i key={label} className={i === view ? 'is-on' : undefined} />
              ))}
            </span>
            {views[view]}
            {!turned && <span className="twin-view-hint">{turn}</span>}
          </span>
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
