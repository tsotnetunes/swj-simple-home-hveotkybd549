import { useEffect } from 'react'
import { onceInView, track } from './analytics.js'

const NAMESPACE = '30min'
let started = false

const bookingUrl = () => (window.SITE_CONFIG || {}).bookingUrl || 'https://cal.com/john-von-seggern-czdmwr/30min'

// Cal.com's own inline embed, as kept in _booking.html of johnvon23/ai-services, with the
// calendar's light or dark look following the page. The look goes through `ui` only: a
// theme in the inline config becomes part of the calendar's address and then can't change.
function startCalendar(theme) {
  const calLink = bookingUrl().replace(/^https:\/\/cal\.com\//, '')
  // prettier-ignore
  ;(function (C, A, L) { let p = function (a, ar) { a.q.push(ar); }; let d = C.document; C.Cal = C.Cal || function () { let cal = C.Cal; let ar = arguments; if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement("script")).src = A; cal.loaded = true; } if (ar[0] === L) { const api = function () { p(api, arguments); }; const namespace = ar[1]; api.q = api.q || []; if(typeof namespace === "string"){cal.ns[namespace] = cal.ns[namespace] || api;p(cal.ns[namespace], ar);p(cal, ["initNamespace", namespace]);} else p(cal, ar); return;} p(cal, ar); }; })(window, "https://app.cal.com/embed/embed.js", "init");
  const Cal = window.Cal
  Cal('init', NAMESPACE, { origin: 'https://app.cal.com' })
  Cal.config = Cal.config || {}
  Cal.config.forwardQueryParams = true
  Cal.ns[NAMESPACE]('inline', {
    elementOrSelector: '#my-cal-inline-30min',
    config: { layout: 'month_view', useSlotsViewOnSmallScreen: 'true' },
    calLink,
  })
  Cal.ns[NAMESPACE]('ui', { hideEventTypeDetails: false, layout: 'month_view', theme, colorScheme: theme })
}

// The booking events of _page.js: the calendar seen, drawn, booked, or failing to load.
function watchCalendar(calendar) {
  onceInView(calendar, () => track('calendar_viewed'))
  window.setTimeout(() => {
    if (!calendar.querySelector('iframe')) track('calendar_failed', { code: 'embed_not_loaded' })
  }, 12000)
  const cal = window.Cal.ns[NAMESPACE]
  let loaded = false
  cal('on', {
    action: 'bookerViewed',
    callback: () => {
      if (loaded) return
      loaded = true
      track('calendar_loaded')
    },
  })
  cal('on', {
    action: 'bookingSuccessfulV2',
    callback: (event) => track('booking_completed', { status: event?.detail?.data?.status ?? null }),
  })
  cal('on', {
    action: 'linkFailed',
    callback: (event) => track('calendar_failed', { code: event?.detail?.data?.code ?? null }),
  })
}

export function Booking({ theme, fallbackLabel }) {
  useEffect(() => {
    if (started) return
    started = true
    startCalendar(theme)
    watchCalendar(document.getElementById('my-cal-inline-30min'))
    // runs once; later theme changes go through the effect below
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const cal = window.Cal?.ns?.[NAMESPACE]
    if (cal) cal('ui', { theme, colorScheme: theme })
  }, [theme])

  return (
    <>
      <div id="my-cal-inline-30min" className="calendar-frame" />
      <a
        className="calendar-fallback"
        id="booking-fallback"
        data-book="calendar_tab"
        href={bookingUrl()}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track('book_session_click', { placement: 'calendar_tab' })}
      >
        {fallbackLabel}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </>
  )
}
