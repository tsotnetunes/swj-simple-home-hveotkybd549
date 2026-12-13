import { useEffect, useState } from 'react'
import { GlassButton, GlassCard, GlassTabs } from '@/components/liquid-glass'
import {
  GlassAccordion,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionTrigger,
} from '@/components/liquid-glass/glass-accordion'
import { setupAnalytics, track } from './analytics.js'
import { Booking } from './Booking.jsx'
import { ANSWERS, FAQ, STEPS } from './content-keys.js'
import { listOf } from './copy.js'
import { Header, useTheme } from './Header.jsx'
import { file, has, rich, site, t } from './site.jsx'

const LOGOS = [
  { file: 'futureproof.png', name: 'Futureproof Music School' },
  { file: 'tunepal.png', name: 'TunePal' },
  { file: '343-labs.png', name: '343 Labs' },
  { file: 'icon-collective.png', name: 'Icon Collective' },
  { file: 'point-blank.svg', name: 'Point Blank' },
  { file: 'native-instruments.svg', name: 'Native Instruments' },
]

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
  const [answer, setAnswer] = useState(String(ANSWERS[0]))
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
    track('answer_selected', { answer: t(`answer.${value}.label`).toLowerCase() })
  }

  // the results this version shows, by their ids in content/proof.md
  const lead = t('proof.lead')
  const more = has('proof.more') ? listOf(t('proof.more')) : []

  return (
    <>
      <a className="skip-link" href="#main">
        {t('page.skip')}
      </a>

      <Header theme={theme} setTheme={setTheme}>
        <span className="header-cta">
          <BookButton placement="header" size="md" />
        </span>
      </Header>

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
                options={ANSWERS.map((n) => ({ value: String(n), label: t(`answer.${n}.label`) }))}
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
            {has('hero.tools') && <p className="hero-tools">{t('hero.tools')}</p>}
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
              <div className="panel stat">
                <p className="stat-lead">
                  <strong className={t(`result.${lead}.stat`).length > 10 ? 'is-long' : undefined}>
                    {t(`result.${lead}.stat`)}
                  </strong>
                  <span>{t(`result.${lead}.body`)}</span>
                </p>
                {more.length > 0 && (
                  <ul className="stat-more">
                    {more.map((id) => (
                      <li key={id}>
                        <strong>{t(`result.${id}.stat`)}</strong>
                        <span>{t(`result.${id}.body`)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <ul className="panel people">
                <li>
                  <img src={file('assets/john-von-640.jpg')} alt="" width="56" height="56" />
                  <span>
                    <strong>{t('proof.john.name')}</strong>
                    <span>{t('proof.john.role')}</span>
                  </span>
                </li>
                <li>
                  <img src={file('assets/tsotne-photo-640.jpg')} alt="" width="56" height="56" />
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
                  <img src={file(`assets/logos/${logo.file}`)} alt={logo.name} loading="lazy" />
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
            <a href={file('versions/')}>{t('footer.versions')}</a>
            <a href={site('/')}>{t('footer.full_site')}</a>
          </p>
        </div>
      </footer>
    </>
  )
}
