// The small drawings of the page: the things on the models in miniature, the two who do the
// work (the AI and the owner), and a tick.

/** Each thing of the digital twin models in miniature: three balls, two pawns, a pile of
 *  cards, a pile of coins (leads, students, tickets, cash). */
export function ThingMark({ index }) {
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

/** The four everyday jobs of the homepage: an envelope, a calendar, an invoice, a megaphone. */
export function JobMark({ index }) {
  return (
    <svg
      className="thing-mark job-mark"
      viewBox="0 0 20 20"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {index === 0 && (
        <>
          <rect x="2.4" y="4.2" width="15.2" height="11.6" rx="2" />
          <path d="m3 6 7 5.2L17 6" />
        </>
      )}
      {index === 1 && (
        <>
          <rect x="2.8" y="4" width="14.4" height="13" rx="2" />
          <path d="M2.8 8.3h14.4M6.6 2.4v3M13.4 2.4v3M7.3 12.7l1.9 1.8 3.5-3.6" />
        </>
      )}
      {index === 2 && (
        <>
          <path d="M4 2.6h12v14.8l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4Z" />
          <path d="M7 6.6h6M7 10h6" />
        </>
      )}
      {index === 3 && (
        <>
          <path d="M3 8.2v3.8h2.8L14 16V4.2L5.8 8.2Z" />
          <path d="M6.2 12.2l1 4.4M16.8 8.3c.8.9.8 2.7 0 3.6" />
        </>
      )}
    </svg>
  )
}

/** The AI, as it hangs over the model: a cut stone. */
export function AiMark() {
  return (
    <svg className="who-mark" viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
      <path d="M24 5 40.5 14.5v19L24 43 7.5 33.5v-19Z" />
      <path d="M24 5 14.5 18h19ZM14.5 18 7.5 14.5M33.5 18l7-3.5M14.5 18 24 34.5 33.5 18M14.5 18l-7 15.5L24 34.5l16.5-1L33.5 18M24 34.5V43" />
    </svg>
  )
}

/** The owner, as they stand on the model: a pawn. */
export function OwnerMark() {
  return (
    <svg className="who-mark" viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
      <circle cx="24" cy="13" r="7.5" />
      <path d="M19.5 21.5 14 39c0 2.2 4.5 4 10 4s10-1.8 10-4l-5.5-17.5c-2.5 1.3-6.5 1.3-9 0Z" />
    </svg>
  )
}

export function Tick() {
  return (
    <svg className="tick" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m3.2 8.6 3.1 3.1 6.5-7" />
    </svg>
  )
}

export function Cross() {
  return (
    <svg className="cross" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="m4.4 4.4 7.2 7.2M11.6 4.4l-7.2 7.2" />
    </svg>
  )
}
