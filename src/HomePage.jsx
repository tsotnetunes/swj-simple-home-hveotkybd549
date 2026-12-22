import { useEffect, useMemo, useRef, useState } from 'react'
import { GlassCard } from '@/components/liquid-glass'
import { setupAnalytics, track } from './analytics.js'
import { ANSWERS } from './content-keys.js'
import { listOf } from './copy.js'
import { Header, useTheme } from './Header.jsx'
import { JobMark, OwnerMark, AiMark, Tick } from './marks.jsx'
import { Book, BookButton, Faq, Logos, Proof, SiteFooter, Steps } from './sections.jsx'
import { base, file, rich, sentences, site, t, version } from './site.jsx'
import { StepText, stepsOf } from './steps.jsx'
import { Swap } from './Swap.jsx'
import { Taps } from './Taps.jsx'
import { ThingSwitch } from './ThingSwitch.jsx'
import { TwinStage } from './twin/TwinStage.jsx'

const STORY = [6500, 7500] // how long the model stays on its first and its second step, in ms

/** The apps an owner already has, by name. No logos: they belong to their owners. */
function Apps() {
  return (
    <section className="apps-band" aria-labelledby="apps-title">
      <div className="shell">
        <h2 className="apps-title" id="apps-title">
          {t('apps.heading')}
        </h2>
        <ul className="apps">
          {listOf(t('apps.list')).map((app) => (
            <li key={app}>{app}</li>
          ))}
        </ul>
        <p className="apps-more">{t('apps.more')}</p>
      </div>
    </section>
  )
}

/** What AI takes on, and what stays with the owner: the two who stand on the model. */
function Keep() {
  const lines = (who) => [1, 2, 3, 4, 5].map((n) => t(`keep.${who}.${n}`))
  return (
    <section className="section" aria-labelledby="keep-title">
      <div className="shell">
        <h2 className="section-title" id="keep-title">
          {sentences('keep.heading')}
        </h2>
        <div className="keep">
          {[
            ['ai', AiMark],
            ['you', OwnerMark],
          ].map(([who, Mark]) => (
            <div className={`panel keep-side is-${who}`} key={who}>
              <Mark />
              <h3>{t(`keep.${who}.title`)}</h3>
              <ul>
                {lines(who).map((line) => (
                  <li key={line}>
                    <Tick />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="keep-note">{t('keep.note')}</p>
      </div>
    </section>
  )
}

/** The way on to the digital twin page, for an owner who wants more than one job done. */
function NextStep({ theme }) {
  const page = __LIVE__ ? site('/digital-twin/') : `${base}t/twin-all/`
  const picture = `twins/twin-all-${theme}.webp`
  return (
    <section className="section" aria-labelledby="next-title">
      <div className="shell">
        <a className="panel next-step" href={page} onClick={() => track('twin_page_opened', { placement: 'next_step' })}>
          <div className="next-copy">
            <h2 id="next-title">{t('next.heading')}</h2>
            <p>{t('next.body')}</p>
            <span className="next-link">
              {t('next.link')}
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" />
              </svg>
            </span>
          </div>
          <img src={__LIVE__ ? site(`/digital-twin/${picture}`) : file(picture)} alt="" width="725" height="520" loading="lazy" decoding="async" />
        </a>
      </div>
    </section>
  )
}

/** The homepage (/h/<slug>/, and / on the live site): the everyday jobs of a small business,
 *  a model of them in 3D, four examples to try, and the same steps, proof, questions and
 *  calendar as every page. */
export default function HomePage() {
  const [theme, setTheme] = useTheme()
  const [answer, setAnswer] = useState(String(ANSWERS[0]))
  const [picked, setPicked] = useState(false)
  const steps = useMemo(() => stepsOf('model'), [])
  const [view, setView] = useState(0)
  const [turned, setTurned] = useState(false)
  // The model tells its story once by itself, a step at a time, and rests on the last one.
  // A tap on it takes over at once. It waits while the model is not on the screen, and it
  // never starts where the visitor asked their device for less motion.
  const [telling, setTelling] = useState(false)
  const [seen, setSeen] = useState(true)
  const figure = useRef(null)

  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.4 })
    watch.observe(figure.current)
    return () => watch.disconnect()
  }, [])
  useEffect(() => {
    if (!telling || !seen) return undefined
    const timer = window.setTimeout(() => {
      setView(view + 1)
      if (view + 1 === steps.texts.length - 1) setTelling(false)
    }, STORY[view])
    return () => window.clearTimeout(timer)
  }, [telling, seen, view, steps])

  useEffect(() => {
    setupAnalytics()
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (id) document.getElementById(id)?.scrollIntoView()
  }, [])

  const pick = (value, from = 'switch') => {
    if (!value || value === answer) return
    setAnswer(value)
    setPicked(true)
    track('answer_selected', { answer: t(`answer.${value}.label`).toLowerCase(), from, model: 'home' })
  }
  const turn = () => {
    const to = (view + 1) % steps.texts.length
    setView(to)
    setTurned(true)
    setTelling(false)
    track('twin_step_changed', { model: 'home', step: to + 1 })
  }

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
        <section className="hero twin-hero home-hero layout-split" aria-labelledby="hero-title">
          <div className="shell twin-hero-inner">
            <div className="twin-intro">
              <h1 id="hero-title">{sentences('hero.heading')}</h1>
              <p className="hero-sub">{rich('hero.sub')}</p>
            </div>

            <div className="twin-figure" ref={figure}>
              <TwinStage
                kind={t('model.scene')}
                name={version.slug}
                first
                theme={theme}
                focus={Number(answer) - 1}
                labels={ANSWERS.map((n) => t(`answer.${n}.label`))}
                numbers
                notes={listOf(t('model.names'))}
                notesUnder
                view={view}
                words={steps.words}
                turn={t('model.turn')}
                hint={!turned}
                onLive={() => setTelling(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)}
                onTurn={turn}
                onPick={(index) => pick(String(index + 1), 'model')}
                description={t('model.picture')}
              />
              <div aria-live={telling ? 'off' : 'polite'}>
                <StepText texts={steps.texts} view={view} className="twin-caption" />
              </div>
              <p className="hero-question" id="hero-question">
                {t('hero.question')}
              </p>
              <ThingSwitch className="hero-tabs is-stacked" Mark={JobMark} label={t('hero.question')} value={answer} onChange={(value) => pick(value)} />
            </div>

            <div className="twin-ask">
              <GlassCard className="answer-card">
                <Swap keys={ANSWERS.map(String)} current={answer} itemClass="answer-copy" moved={picked}>
                  {(n) => (
                    <>
                      <h2>{rich(`answer.${n}.heading`)}</h2>
                      <p>{rich(`answer.${n}.body`)}</p>
                      <p className="answer-apps">
                        <span>{t('answer.apps_label')}</span>
                        {listOf(t(`answer.${n}.apps`)).map((app) => (
                          <b key={app}>{app}</b>
                        ))}
                      </p>
                    </>
                  )}
                </Swap>
                <p className="sr-only" role="status">
                  {picked ? t(`answer.${answer}.heading`) : ''}
                </p>
                <div className="answer-action">
                  <BookButton placement="answer" />
                </div>
                <p className="note">{t('answer.note')}</p>
              </GlassCard>
            </div>
          </div>
        </section>

        <Apps />

        <Taps />

        <Keep />

        <Steps cta />

        <Proof />

        <Logos low />

        <NextStep theme={theme} />

        <Faq />

        <Book theme={theme} />
      </main>

      <SiteFooter />
    </>
  )
}
