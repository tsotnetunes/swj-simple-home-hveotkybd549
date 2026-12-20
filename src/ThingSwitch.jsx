import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { ANSWERS } from './content-keys.js'
import { t } from './site.jsx'

/** Each thing as it stands on the models, in miniature: three balls, two pawns, a pile of
 *  cards, a pile of coins. */
function ThingMark({ index }) {
  return (
    <svg className="thing-mark" viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
      {index === 0 && (
        <>
          <circle cx="4.6" cy="10.6" r="2.7" />
          <circle cx="11.4" cy="10.6" r="2.7" />
          <circle cx="8" cy="4.9" r="2.7" />
        </>
      )}
      {index === 1 && (
        <>
          <circle cx="4.7" cy="4.4" r="2.1" />
          <path d="M1.9 14 3.6 7.2h2.2L7.5 14Z" />
          <circle cx="11.3" cy="4.4" r="2.1" />
          <path d="M8.5 14l1.7-6.8h2.2L14.1 14Z" />
        </>
      )}
      {index === 2 && (
        <>
          <path d="M1.5 4.6 9.3 2.2l5.2 2.6-7.8 2.4Z" />
          <path d="M1.5 7.6l5.2 2.6 7.8-2.4v1.5l-7.8 2.4-5.2-2.6Z" />
          <path d="M1.5 10.9l5.2 2.6 7.8-2.4v1.5l-7.8 2.4-5.2-2.6Z" opacity="0.75" />
        </>
      )}
      {index === 3 && (
        <>
          <ellipse cx="8" cy="4.3" rx="5.6" ry="2.3" />
          <path d="M2.4 6.9c1 1.1 3.1 1.8 5.6 1.8s4.6-.7 5.6-1.8v1.6c0 1.3-2.5 2.3-5.6 2.3S2.4 9.8 2.4 8.5Z" />
          <path d="M2.4 10.4c1 1.1 3.1 1.8 5.6 1.8s4.6-.7 5.6-1.8V12c0 1.3-2.5 2.3-5.6 2.3S2.4 13.3 2.4 12Z" opacity="0.75" />
        </>
      )}
    </svg>
  )
}

/** The switch of one model: which of the four things it shows. It sits right under its
 *  model, and the choice made is in the coral the thing has on the model. Every model has
 *  its own. With `marks`, each choice carries its thing in miniature: only for a page whose
 *  four things are the ones the marks draw (leads, students, tickets, cash).
 *
 *  The coral is one pill that slides from the old choice to the new one and stays coral all
 *  the way. It is a second copy of the row (coral, with dark words) cut to the shape of the
 *  pill, so a word is dark exactly where the coral covers it and nowhere else, at every
 *  moment of the move. Its front edge sets off first and the back edge follows, so the pill
 *  stretches toward the choice and settles on it. The radio group itself (one tab stop,
 *  arrow keys) is the kit's own, from UI SDK. */
export function ThingSwitch({ label, size = 'md', value, onChange, marks = false, className = '' }) {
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
      {marks && <ThingMark index={option.index} />}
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
