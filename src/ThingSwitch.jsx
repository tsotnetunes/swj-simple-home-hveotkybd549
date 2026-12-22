import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { ANSWERS } from './content-keys.js'
import { t } from './site.jsx'

/** The switch of one model: which of the four things it shows. It sits right under its
 *  model, and the choice made is in the coral the thing has on the model. Every model has
 *  its own. With `Mark` (marks.jsx) each choice carries its thing in miniature: beside the
 *  word, or over it with the class `is-stacked` (longer words then fit a phone).
 *
 *  The coral is one pill that slides from the old choice to the new one and stays coral all
 *  the way. It is a second copy of the row (coral, with dark words) cut to the shape of the
 *  pill, so a word is dark exactly where the coral covers it and nowhere else, at every
 *  moment of the move. Its front edge sets off first and the back edge follows, so the pill
 *  stretches toward the choice and settles on it. The radio group itself (one tab stop,
 *  arrow keys) is the kit's own, from UI SDK. */
export function ThingSwitch({ label, size = 'md', value, onChange, Mark, className = '' }) {
  const box = useRef(null)
  const cover = useRef(null)
  const placed = useRef(false)

  // put the pill on the choice made; `slide` only when the choice changed
  const place = (slide) => {
    const group = box.current?.querySelector('[role="radiogroup"]')
    const on = group?.querySelector('[role="radio"][aria-checked="true"]')
    const pill = cover.current
    if (!group || !pill) return
    if (!on) {
      pill.style.visibility = 'hidden'
      return
    }
    // measured to the part of a pixel: words are rarely a whole number of pixels wide
    const row = group.getBoundingClientRect()
    const spot = on.getBoundingClientRect()
    const left = spot.left - row.left
    const before = Number.parseFloat(pill.style.getPropertyValue('--pill-left'))
    pill.dataset.move = !slide ? 'none' : left >= before ? 'right' : 'left'
    pill.style.setProperty('--pill-left', `${left}px`)
    pill.style.setProperty('--pill-right', `${row.right - spot.right}px`)
    pill.style.setProperty('--pill-top', `${spot.top - row.top}px`)
    pill.style.setProperty('--pill-bottom', `${row.bottom - spot.bottom}px`)
    pill.style.visibility = ''
  }

  useLayoutEffect(() => {
    place(placed.current)
    placed.current = true
  }, [value])

  // the choices change width with the font and the space there is: the pill follows at once
  useEffect(() => {
    const group = box.current?.querySelector('[role="radiogroup"]')
    if (!group || typeof ResizeObserver === 'undefined') return undefined
    const watch = new ResizeObserver(() => place(false))
    watch.observe(group)
    group.querySelectorAll('[role="radio"]').forEach((option) => watch.observe(option))
    return () => watch.disconnect()
  }, [])

  const options = ANSWERS.map((n, index) => ({ value: String(n), text: t(`answer.${n}.label`), index }))
  const inside = (option) => (
    <>
      {Mark && <Mark index={option.index} />}
      <span>{option.text}</span>
    </>
  )

  return (
    <div className={`thing-switch ${className}`.trim()} ref={box}>
      <SegmentedControl
        aria-label={label}
        value={value}
        onValueChange={(next) => {
          if (next !== null) onChange(next)
        }}
        className={`thing-row is-${size}`}
      >
        {options.map((option) => (
          <SegmentedControlItem key={option.value} value={option.value} className="thing-option">
            {inside(option)}
          </SegmentedControlItem>
        ))}
        <span className="thing-pill" ref={cover} aria-hidden="true" style={{ visibility: 'hidden' }}>
          {options.map((option) => (
            <span key={option.value} className="thing-option">
              {inside(option)}
            </span>
          ))}
        </span>
      </SegmentedControl>
    </div>
  )
}
