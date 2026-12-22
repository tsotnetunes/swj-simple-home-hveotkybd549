// The parts every page shares: the booking button, the three steps, the proof, the
// questions, the calendar and the footer. The control, a product version, an industry page
// and a digital twin page all end the same way; only their first screens differ.
import { useEffect, useState } from 'react'
import { GlassButton } from '@/components/liquid-glass'
import {
  GlassAccordion,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionTrigger,
} from '@/components/liquid-glass/glass-accordion'
import { track } from './analytics.js'
import { Booking } from './Booking.jsx'
import { STEPS } from './content-keys.js'
import { listOf } from './copy.js'
import { file, has, rich, site, t } from './site.jsx'

const LOGOS = [
  { file: 'futureproof.webp', name: 'Futureproof Music School' },
  { file: 'tunepal.webp', name: 'TunePal' },
  { file: '343-labs.webp', name: '343 Labs' },
  { file: 'icon-collective.webp', name: 'Icon Collective' },
  { file: 'point-blank.svg', name: 'Point Blank' },
  { file: 'native-instruments.svg', name: 'Native Instruments' },
]

/** A founder's photo. It is shown 96 px wide (80 on a small phone), so the browser is offered
 *  a 168 px file, a 320 px one for sharper screens, and the 640 px one only where it would show. */
const portrait = (name) => ({
  src: file(`assets/${name}-320.jpg`),
  srcSet: `${file(`assets/${name}-168.jpg`)} 168w, ${file(`assets/${name}-320.jpg`)} 320w, ${file(`assets/${name}-640.jpg`)} 640w`,
  sizes: '96px',
})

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

export function useTabSize() {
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
export function BookButton({ placement, size = 'lg' }) {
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

/** How it works: the session, the map, the pilot; and a fourth step where a page has one. With
 *  `cta` the booking button follows, for a long page. */
export function Steps({ cta = false }) {
  const steps = has('how.step_4.heading') ? [...STEPS, 'step_4'] : STEPS
  return (
    <section className="section" aria-labelledby="how-title">
      <div className="shell">
        <h2 className="section-title" id="how-title">
          {t('how.heading')}
        </h2>
        {has('how.sub') && <p className="section-sub">{t('how.sub')}</p>}
        <ol className={steps.length === 4 ? 'steps is-four' : 'steps'}>
          {steps.map((step, index) => (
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
        {cta && (
          <div className="section-cta">
            <BookButton placement="steps" />
          </div>
        )}
      </div>
    </section>
  )
}

/** The results this page shows, by their ids in content/proof.md, and the founders. */
export function Proof() {
  const lead = t('proof.lead')
  const more = has('proof.more') ? listOf(t('proof.more')) : []
  return (
    <section className="section" aria-labelledby="proof-title">
      <div className="shell">
        <h2 className="section-title" id="proof-title">
          {t('proof.heading')}
        </h2>
        {has('proof.sub') && <p className="section-sub">{t('proof.sub')}</p>}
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
              <img {...portrait('john-von')} alt="" width="96" height="96" loading="lazy" decoding="async" />
              <span>
                <strong>{t('proof.john.name')}</strong>
                <span>{t('proof.john.role')}</span>
              </span>
            </li>
            <li>
              <img {...portrait('tsotne-photo')} alt="" width="96" height="96" loading="lazy" decoding="async" />
              <span>
                <strong>{t('proof.tsotne.name')}</strong>
                <span>{t('proof.tsotne.role')}</span>
              </span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  )
}

/** Where the founders come from: one quiet line and the logos, straight under the first
 *  screen, so a visitor meets them before the details; or `low`, under the proof. */
export function Logos({ low = false }) {
  return (
    <section className={low ? 'logo-band is-low' : 'logo-band'} aria-label={t('proof.logos_label')}>
      <div className="shell">
        <p className="logos-label">{t('proof.logos_label')}</p>
        <ul className="logos">
          {LOGOS.map((logo) => (
            <li key={logo.file}>
              <img src={file(`assets/logos/${logo.file}`)} alt={logo.name} loading="lazy" decoding="async" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** Questions before a call: as many as the page's words hold (faq.question_1, _2, ...). */
export function Faq() {
  const numbers = []
  for (let n = 1; has(`faq.question_${n}`); n += 1) numbers.push(n)
  return (
    <section className="section faq" aria-labelledby="faq-title">
      <div className="shell narrow">
        <h2 className="section-title" id="faq-title">
          {t('faq.heading')}
        </h2>
        <GlassAccordion variant="tiles" keepMounted>
          {numbers.map((n) => (
            <GlassAccordionItem value={`question-${n}`} key={n}>
              <GlassAccordionTrigger>{t(`faq.question_${n}`)}</GlassAccordionTrigger>
              <GlassAccordionContent>{t(`faq.answer_${n}`)}</GlassAccordionContent>
            </GlassAccordionItem>
          ))}
        </GlassAccordion>
      </div>
    </section>
  )
}

/** The calendar every booking button leads to. */
export function Book({ theme }) {
  return (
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
  )
}

/** A link that leaves the site, as the live site's footer writes one. */
function Away({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr-only"> {t('footer.new_tab')}</span>
    </a>
  )
}

export function SiteFooter() {
  // On the live site the footer names the two founders. A preview says that it is one, and
  // links to the other pages under test.
  if (__LIVE__) {
    return (
      <footer className="site-footer">
        <div className="shell footer-row">
          <p>{t('footer.copyright')}</p>
          <p className="footer-links">
            <Away href="https://www.linkedin.com/in/johnvon/">{t('footer.john_link')}</Away>
            <Away href="https://www.linkedin.com/in/tsotnetunes/">{t('footer.tsotne_link')}</Away>
          </p>
        </div>
      </footer>
    )
  }
  return (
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
  )
}
