import { useEffect, useRef } from 'react'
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

// Cal.com draws the calendar in a frame and makes the frame as tall as the calendar, so the
// frame never needs to scroll. Yet where scrollbars are always drawn (Windows, or a Mac with
// a mouse) the frame shows one of its own down its right side, white on a dark page. Two
// things take it away:
// - the frame is told not to scroll (`scrolling="no"`), as soon as Cal.com adds it;
// - where a browser draws the bar all the same, the frame says how much narrower its page
//   is than the frame (its first size message): the frame is made wider by exactly that,
//   and the part with the bar is cut off by the box around it (see .calendar-frame).
function hideFrameScrollbar(calendar) {
  const still = () => {
    for (const frame of calendar.querySelectorAll('iframe')) {
      if (frame.getAttribute('scrolling') !== 'no') frame.setAttribute('scrolling', 'no')
    }
  }
  still()
  new MutationObserver(still).observe(calendar, { childList: true, subtree: true })
  window.addEventListener('message', (event) => {
    const size = event.data
    if (!size || size.originator !== 'CAL' || size.type !== '__dimensionChanged' || !size.data?.isFirstTime) return
    let host = ''
    try {
      host = new URL(event.origin).hostname
    } catch (error) {
      return
    }
    if (host !== 'cal.com' && !host.endsWith('.cal.com')) return
    const frame = calendar.querySelector('iframe')
    const bar = frame ? frame.clientWidth - Number(size.data.iframeWidth) : 0
    // a scrollbar is a few pixels wide; anything else is not one
    calendar.style.setProperty('--frame-bar', bar > 0 && bar <= 24 ? `${bar}px` : '0px')
  })
}

// The calendar is the heaviest thing on the page and sits at the bottom of it, so it does
// not start with the page. It starts at the first of: the calendar comes within two screens
// of the window; the visitor points at, touches or tabs to a booking button; the address
// asks for the calendar (#book); or the page has loaded and had a moment of quiet. In
// practice it is drawn before anyone reaches it, and the first screen loads without it.
function startWhenWanted(calendar, start) {
  let done = false
  const stops = []
  const go = () => {
    if (done) return
    done = true
    stops.forEach((stop) => stop())
    start()
  }
  if (window.location.hash === '#book') return go()
  const near = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && go(), { rootMargin: '200% 0px' })
  near.observe(calendar)
  stops.push(() => near.disconnect())
  const wanted = (event) => event.target instanceof Element && event.target.closest('[data-book], a[href$="#book"]') && go()
  for (const type of ['pointerover', 'touchstart', 'focusin']) {
    document.addEventListener(type, wanted, { passive: true })
    stops.push(() => document.removeEventListener(type, wanted))
  }
  const quiet = () => {
    const timer = window.setTimeout(() => (window.requestIdleCallback ? window.requestIdleCallback(go, { timeout: 2000 }) : go()), 2500)
    stops.push(() => window.clearTimeout(timer))
  }
  if (document.readyState === 'complete') quiet()
  else {
    window.addEventListener('load', quiet, { once: true })
    stops.push(() => window.removeEventListener('load', quiet))
  }
  return go
}

export function Booking({ theme, fallbackLabel }) {
  const look = useRef(theme)
  look.current = theme
  useEffect(() => {
    if (started) return
    started = true
    const calendar = document.getElementById('my-cal-inline-30min')
    hideFrameScrollbar(calendar)
    startWhenWanted(calendar, () => {
      startCalendar(look.current)
      watchCalendar(calendar)
    })
    // runs once; later theme changes go through the effect below
  }, [])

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
