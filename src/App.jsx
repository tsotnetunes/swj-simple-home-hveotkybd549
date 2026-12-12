import { useEffect, useState } from 'react'
import { GlassButton, GlassCard, GlassTabs } from '@/components/liquid-glass'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import {
  GlassAccordion,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionTrigger,
} from '@/components/liquid-glass/glass-accordion'
import homeText from '../content/home.md?raw'
import { setupAnalytics, track } from './analytics.js'
import { Booking } from './Booking.jsx'
import { ANSWERS, FAQ, STEPS } from './content-keys.js'
import { readCopy } from './copy.js'

const copy = readCopy(homeText)

/** One string of the page, by its key in content/home.md. */
function t(key) {
  if (!(key in copy)) throw new Error(`content/home.md has no copy key "${key}"`)
  return copy[key]
}

/** The same, with `*words*` set in italics. */
function rich(key) {
  return t(key)
    .split(/\*([^*]+)\*/)
    .map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))
}

const config = window.SITE_CONFIG || {}
/** A link to the full site: absolute while this page lives elsewhere, relative once it moves in. */
const site = (path) => (config.siteUrl || '') + path

const LOGOS = [
  { file: 'futureproof.png', name: 'Futureproof Music School' },
  { file: 'tunepal.png', name: 'TunePal' },
  { file: '343-labs.png', name: '343 Labs' },
  { file: 'icon-collective.png', name: 'Icon Collective' },
  { file: 'point-blank.svg', name: 'Point Blank' },
  { file: 'native-instruments.svg', name: 'Native Instruments' },
]

function savedTheme() {
  try {
    return localStorage.getItem('swj-theme')
  } catch (error) {
    return null
  }
}

/** Light or dark: the visitor's own choice, else the device's, kept on <html data-theme>. */
function useTheme() {
  const [theme, setTheme] = useState(() =>
    document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light',
  )
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const follow = (event) => {
      if (!savedTheme()) setTheme(event.matches ? 'dark' : 'light')
    }
    media.addEventListener('change', follow)
    return () => media.removeEventListener('change', follow)
  }, [])
  const choose = (next) => {
    setTheme(next)
    try {
      localStorage.setItem('swj-theme', next)
    } catch (error) {
      // the choice lasts for this visit only
    }
    track('theme_changed', { theme: next })
  }
  return [theme, choose]
}

/** Whether this browser draws WebGL2, the kit's glass. Its buttons, tabs, card and questions
 *  keep a plain CSS look without it, but its Switch is drawn only in WebGL2 (commit 476bd84),
 *  so the page shows a plain switch there instead of an empty space. */
const canDrawGlass = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return Boolean(gl)
  } catch (error) {
    return false
  }
})()

/** Light or dark, on the kit's Switch; a plain switch where WebGL2 is missing. */
function ThemeSwitch({ checked, onChange, label }) {
  if (canDrawGlass) {
    return <Switch label={label} labelSide="left" checked={checked} onChange={onChange} color="#FF5A48" />
  }
  return (
    <label className="plain-switch">
      <span>{label}</span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}>
        <span aria-hidden="true" />
      </button>
    </label>
  )
}

/** The answer tabs: the 48 px touch row where it fits, one size down on narrow phones, as the
 *  kit's own demo does (a control is never scaled). Tune the widths here if a label changes. */
const TAB_SIZES = [
  ['(min-width: 390px)', 'lg'],
  ['(min-width: 345px)', 'md'],
]

function fittingTabSize() {
  const fit = TAB_SIZES.find(([query]) => window.matchMedia(query).matches)
  return fit ? fit[1] : 'sm'
}

function useTabSize() {
  const [size, setSize] = useState(fittingTabSize)
  useEffect(() => {
    const lists = TAB_SIZES.map(([query]) => window.matchMedia(query))
    const update = () => setSize(fittingTabSize())
    lists.forEach((list) => list.addEventListener('change', update))
    return () => lists.forEach((list) => list.removeEventListener('change', update))
  }, [])
  return size
}

/** The one call to action: tinted glass, near-black in light mode and near-white in dark. */
function BookButton({ placement, size = 'lg' }) {
  return (
    <GlassButton
      asChild
      size={size}
      material="tinted"
      className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
    >
      <a href="#book" data-book={placement} onClick={() => track('book_session_click', { placement })}>
        {t('cta.primary')}
      </a>
    </GlassButton>
  )
}

export default function App() {
  const [theme, setTheme] = useTheme()
  const [answer, setAnswer] = useState(ANSWERS[0])
  // the answer fades in when the visitor picks one, not on the first paint
  const [picked, setPicked] = useState(false)
  const tabSize = useTabSize()

  useEffect(() => {
    setupAnalytics()
    // A link to a part of the page (…/#book) arrives before React has drawn that part:
    // go there once it exists, as a static page would.
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (id) document.getElementById(id)?.scrollIntoView()
  }, [])

  const pick = (value) => {
    if (!value) return
    setAnswer(value)
    setPicked(true)
    track('answer_selected', { answer: value })
  }

  return (
    <>
      <a className="skip-link" href="#main">
        {t('page.skip')}
      </a>

      <header className="site-header">
        <div className="shell header-row">
          <a className="brand" href={site('/')}>
            <span className="wordmark">{t('header.brand')}</span>
          </a>
          <span className="preview-pill">{t('header.preview')}</span>
          <div className="header-actions">
            <ThemeSwitch
              label={t('header.theme')}
              checked={theme === 'dark'}
              onChange={(on) => setTheme(on ? 'dark' : 'light')}
            />
            <span className="header-cta">
              <BookButton placement="header" size="md" />
            </span>
          </div>
        </div>
      </header>

      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="shell hero-inner">
            <h1 id="hero-title">{rich('hero.heading')}</h1>
            <p className="hero-sub">{rich('hero.sub')}</p>

            <p className="hero-question" id="hero-question">
              {t('hero.question')}
            </p>
            <div className="hero-tabs">
              <GlassTabs
                aria-label={t('hero.question')}
                size={tabSize}
                value={answer}
                onValueChange={pick}
                options={ANSWERS.map((value) => ({ value, label: t(`answer.${value}.label`) }))}
              />
            </div>

            <GlassCard className="answer-card">
              <div aria-live="polite">
                <div className={picked ? 'answer-copy is-picked' : 'answer-copy'} key={answer}>
                  <h2>{rich(`answer.${answer}.heading`)}</h2>
                  <p>{rich(`answer.${answer}.body`)}</p>
                </div>
              </div>
              <div className="answer-action">
                <BookButton placement="answer" />
              </div>
              <p className="note">{t('answer.note')}</p>
            </GlassCard>
          </div>
        </section>

        <section className="section" aria-labelledby="how-title">
          <div className="shell">
            <h2 className="section-title" id="how-title">
              {t('how.heading')}
            </h2>
            <ol className="steps">
              {STEPS.map((step, index) => (
                <li className="panel step" key={step}>
                  <span className="step-number" aria-hidden="true">
                    {index + 1}
                  </span>
                  <h3>{t(`how.${step}.heading`)}</h3>
                  <p className="step-when">{t(`how.${step}.when`)}</p>
                  <p>{t(`how.${step}.body`)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="section" aria-labelledby="proof-title">
          <div className="shell">
            <h2 className="section-title" id="proof-title">
              {t('proof.heading')}
            </h2>
            <div className="proof-grid">
              <p className="panel stat">
                <strong>{t('proof.stat')}</strong>
                <span>{t('proof.stat_body')}</span>
              </p>
              <ul className="panel people">
                <li>
                  <img src="./assets/john-von-640.jpg" alt="" width="56" height="56" />
                  <span>
                    <strong>{t('proof.john.name')}</strong>
                    <span>{t('proof.john.role')}</span>
                  </span>
                </li>
                <li>
                  <img src="./assets/tsotne-photo-640.jpg" alt="" width="56" height="56" />
                  <span>
                    <strong>{t('proof.tsotne.name')}</strong>
                    <span>{t('proof.tsotne.role')}</span>
                  </span>
                </li>
              </ul>
            </div>
            <p className="logos-label">{t('proof.logos_label')}</p>
            <ul className="logos">
              {LOGOS.map((logo) => (
                <li key={logo.file}>
                  <img src={`./assets/logos/${logo.file}`} alt={logo.name} loading="lazy" />
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section faq" aria-labelledby="faq-title">
          <div className="shell narrow">
            <h2 className="section-title" id="faq-title">
              {t('faq.heading')}
            </h2>
            <GlassAccordion variant="tiles" keepMounted>
              {FAQ.map((n) => (
                <GlassAccordionItem value={`question-${n}`} key={n}>
                  <GlassAccordionTrigger>{t(`faq.question_${n}`)}</GlassAccordionTrigger>
                  <GlassAccordionContent>{t(`faq.answer_${n}`)}</GlassAccordionContent>
                </GlassAccordionItem>
              ))}
            </GlassAccordion>
          </div>
        </section>

        <section className="section book" id="book" aria-labelledby="book-title">
          <div className="shell book-grid">
            <div className="book-copy">
              <h2 className="section-title" id="book-title">
                {t('book.heading')}
              </h2>
              <p>{rich('book.body')}</p>
              <p className="note">{t('answer.note')}</p>
            </div>
            <div className="panel calendar-panel">
              <Booking theme={theme} fallbackLabel={t('book.fallback')} />
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="shell footer-row">
          <p>
            {t('footer.copyright')} {t('footer.preview_note')}
          </p>
          <p className="footer-links">
            <a href={site('/')}>{t('footer.full_site')}</a>
            <a href="https://github.com/bilalgursen/liquid-glass" target="_blank" rel="noopener noreferrer">
              {t('footer.credit')}
            </a>
          </p>
        </div>
      </footer>
    </>
  )
}
