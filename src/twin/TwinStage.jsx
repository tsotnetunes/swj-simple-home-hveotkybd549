import { useEffect, useRef, useState } from 'react'
import { file } from '../site.jsx'

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A digital twin model on a twin page: a 3D scene that shows the part each answer is about.
 * A picture of the model (public/twins/, made by `npm run shots`) is there from the first
 * paint; the 3D code loads after it and draws over it, and where a browser cannot draw 3D
 * the picture simply stays. The labels on the model pick an answer, like the tabs do.
 *
 * @param {{ kind: string, name: string, theme: 'light'|'dark', focus: number, labels: string[],
 *           notes?: string[], onPick: (index: number) => void, description: string }} props
 *   `name` names this model on its page: its picture is public/twins/<name>-<theme>.webp.
 *   `notes` are captions the scene has places for (the names of the stack's layers).
 */
export function TwinStage({ kind, name, theme, focus, labels, notes = [], onPick, description }) {
  const canvas = useRef(null)
  const tags = useRef([])
  const captions = useRef([])
  const scene = useRef(null)
  const [live, setLive] = useState(false)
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
        tags: tags.current.map((tag) => (tag ? tag.offsetWidth / 2 + 2 : 0)),
        captions: captions.current.map((caption) => (caption ? caption.offsetWidth + 12 : 0)),
      }
    }
    const resized = new ResizeObserver(() => {
      sizes = null
    })
    resized.observe(canvas.current.parentElement)
    const place = (points, ends) => {
      if (!sizes) measure()
      points.forEach((point, i) => {
        const tag = tags.current[i]
        if (!tag) return
        const half = sizes.tags[i]
        const x = Math.max(half, Math.min(sizes.width - half, point.x))
        const lift = point.side > 0 ? '5px' : point.side < 0 ? 'calc(-100% - 5px)' : '-50%'
        tag.style.transform = `translate(${x.toFixed(1)}px, ${point.y.toFixed(1)}px) translate(-50%, ${lift})`
      })
      // a caption ends just left of its point
      ends.forEach((point, i) => {
        const caption = captions.current[i]
        if (!caption) return
        const x = Math.max(sizes.captions[i], point.x)
        caption.style.transform = `translate(${x.toFixed(1)}px, ${point.y.toFixed(1)}px) translate(calc(-100% - 10px), -50%)`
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

  return (
    <div className={live ? 'twin-stage is-live' : 'twin-stage'} data-twin={name}>
      <img className="twin-poster" src={file(`twins/${name}-${theme}.webp`)} alt="" />
      <canvas ref={canvas} role="img" aria-label={description} />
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
