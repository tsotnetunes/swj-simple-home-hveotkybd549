import { useEffect, useRef, useState } from 'react'
import { file } from '../site.jsx'

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The digital twin on a twin page: a 3D model that shows the part each answer is about.
 * A picture of the model (public/twins/, made by `npm run shots`) is there from the first
 * paint; the 3D code loads after it and draws over it, and where a browser cannot draw 3D
 * the picture simply stays. The labels on the model pick an answer, like the tabs do.
 *
 * @param {{ kind: string, slug: string, theme: 'light'|'dark', focus: number,
 *           labels: string[], onPick: (index: number) => void, description: string }} props
 */
export function TwinStage({ kind, slug, theme, focus, labels, onPick, description }) {
  const canvas = useRef(null)
  const tags = useRef([])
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
      sizes = { width: box.clientWidth, tags: tags.current.map((tag) => (tag ? tag.offsetWidth / 2 + 2 : 0)) }
    }
    const resized = new ResizeObserver(() => {
      sizes = null
    })
    resized.observe(canvas.current.parentElement)
    const place = (points) => {
      if (!sizes) measure()
      points.forEach((point, i) => {
        const tag = tags.current[i]
        if (!tag) return
        const half = sizes.tags[i]
        const x = Math.max(half, Math.min(sizes.width - half, point.x))
        const lift = point.side > 0 ? '5px' : point.side < 0 ? 'calc(-100% - 5px)' : '-50%'
        tag.style.transform = `translate(${x.toFixed(1)}px, ${point.y.toFixed(1)}px) translate(-50%, ${lift})`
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
        window.__twin = scene.current // for `npm run shots`, which saves the poster from it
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
  }, [kind])

  useEffect(() => {
    scene.current?.setFocus(focus)
  }, [focus, live])
  useEffect(() => {
    scene.current?.setTheme(theme)
  }, [theme, live])

  return (
    <div className={live ? 'twin-stage is-live' : 'twin-stage'}>
      <img className="twin-poster" src={file(`twins/${slug}-${theme}.webp`)} alt="" width="1040" height="1040" />
      <canvas ref={canvas} role="img" aria-label={description} />
      {/* The tabs below are the real control; these repeat it for a pointer, on the model. */}
      <div className="twin-tags" aria-hidden="true">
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
