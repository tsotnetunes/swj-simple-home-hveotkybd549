/**
 * Text that changes with a pick, in a box that never changes size.
 *
 * Every version is on the page at once, all in the same grid cell, and only the current one
 * can be seen. The cell is therefore always as tall as the tallest version, at any width,
 * so nothing under it moves when the pick changes. Use it wherever a pick swaps text: a
 * fixed or guessed height would be wrong at some width.
 *
 * @param {{ keys: string[], current: string, className?: string, itemClass?: string,
 *           moved?: boolean, children: (key: string) => import('react').ReactNode }} props
 *   `moved` plays the small arrival on the current version (off before the first pick).
 */
export function Swap({ keys, current, className = '', itemClass = '', moved = false, children }) {
  return (
    <div className={`swap ${className}`.trim()}>
      {keys.map((key) => {
        const on = key === current
        const classes = ['swap-item', itemClass, on && 'is-current', on && moved && 'is-picked'].filter(Boolean).join(' ')
        return (
          <div className={classes} key={key} aria-hidden={on ? undefined : true} inert={!on}>
            {children(key)}
          </div>
        )
      })}
    </div>
  )
}
