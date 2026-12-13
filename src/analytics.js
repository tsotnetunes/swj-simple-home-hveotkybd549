// The events of _page.js in johnvon23/ai-services, so this page reports the same way:
// every event goes to window.dataLayer and, once site-config.js names a PostHog project
// key, to PostHog too. With no key no analytics script loads and nothing leaves the page.
const analytics = { enabled: false, ready: false, queue: [] }

const settings = () => window.SITE_CONFIG || {}

// Every event names the version of the page it came from ("home" is the control), so one
// analytics project can compare them.
const page =
  document.documentElement.dataset.version || new URLSearchParams(window.location.search).get('v') || 'home'

export function track(name, details = {}) {
  const payload = { version: page, ...details }
  try {
    window.dataLayer = window.dataLayer || []
    window.dataLayer.push({ event: name, ...payload })
  } catch (error) {
    // the page works without measurement
  }
  if (!analytics.enabled) return
  if (!analytics.ready) {
    analytics.queue.push([name, payload])
    return
  }
  try {
    window.posthog.capture(name, payload)
  } catch (error) {
    // as above
  }
}

export function setupAnalytics() {
  const { posthogKey: key, posthogHost, posthogCookieless } = settings()
  if (!key || window.posthog || analytics.enabled) return
  const host = posthogHost || 'https://us.i.posthog.com'
  analytics.enabled = true
  const script = document.createElement('script')
  script.async = true
  script.crossOrigin = 'anonymous'
  script.src = host.replace('.i.posthog.com', '-assets.i.posthog.com') + '/static/array.js'
  script.onload = () => {
    try {
      const options = { api_host: host, defaults: '2026-08-30' }
      // no cookies either way; cookieless mode counts returning visitors with PostHog's
      // daily anonymous hash, once "Cookieless tracking" is on in the project's settings
      if (posthogCookieless) options.cookieless_mode = 'always'
      else options.persistence = 'memory'
      window.posthog.init(key, options)
      analytics.ready = true
      while (analytics.queue.length) {
        const [name, payload] = analytics.queue.shift()
        window.posthog.capture(name, payload)
      }
    } catch (error) {
      analytics.enabled = false
    }
  }
  script.onerror = () => {
    analytics.enabled = false
    analytics.queue = []
  }
  document.head.appendChild(script)
}

export function onceInView(element, callback, threshold = 0.25) {
  if (!element) return
  if (!('IntersectionObserver' in window)) {
    callback()
    return
  }
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect()
        callback()
      }
    },
    { threshold },
  )
  observer.observe(element)
}
