import { useEffect, useState } from 'react'
import { GlassCard, GlassTabs } from '@/components/liquid-glass'
import { setupAnalytics, track } from './analytics.js'
import { ANSWERS, TWIN_JOBS, TWIN_PARTS } from './content-keys.js'
import { listOf } from './copy.js'
import { Header, useTheme } from './Header.jsx'
import { Book, BookButton, Faq, Logos, Proof, SiteFooter, Steps, useTabSize } from './sections.jsx'
import { has, rich, t, version } from './site.jsx'
import { TwinStage } from './twin/TwinStage.jsx'

/** A small isometric mark for each part of the twin: one thing, two linked, one acted on. */
function PartMark({ index }) {
  const cube = (x, y, s = 1) => {
    const w = 14 * s
    const h = 8 * s
    const d = 14 * s
    return (
      <g transform={`translate(${x} ${y})`}>
        <path d={`M0 ${-h} L${w} 0 L0 ${h} L${-w} 0 Z`} />
        <path d={`M${-w} 0 V${d} L0 ${h + d} V${h}`} />
        <path d={`M${w} 0 V${d} L0 ${h + d}`} />
      </g>
    )
  }
  return (
    <svg className="part-mark" viewBox="0 0 88 56" width="88" height="56" aria-hidden="true">
      {index === 0 && cube(30, 16, 1.4)}
      {index === 1 && (
        <>
          {cube(16, 12, 0.9)}
          {cube(60, 26, 0.9)}
          <path className="part-mark-accent" d="M30 19 L46 29" />
        </>
      )}
      {index === 2 && (
        <>
          {cube(24, 16, 1.2)}
          <path className="part-mark-accent" d="M52 24 H76 M68 16 L76 24 L68 32" />
        </>
      )}
    </svg>
  )
}

/** What the twin is made of, in three parts. */
function Parts() {
  return (
    <ol className="steps">
      {TWIN_PARTS.map((n, index) => (
        <li className="panel step twin-part" key={n}>
          <PartMark index={index} />
          <h3>{t(`twin.part_${n}.heading`)}</h3>
          <p>{t(`twin.part_${n}.body`)}</p>
        </li>
      ))}
    </ol>
  )
}

/** What the twin does: "ask it" and "let it work", each with its own model. Both follow the
 *  answer picked on the page, so the same thing is in view in all three models. */
function Jobs({ theme, answer, pick, tabSize }) {
  const labels = ANSWERS.map((n) => t(`answer.${n}.label`))
  return (
    <>
      <div className="jobs-tabs">
        <GlassTabs
          aria-label={t('jobs.pick')}
          size={tabSize}
          value={answer}
          onValueChange={(value) => pick(value, 'jobs')}
          options={ANSWERS.map((n) => ({ value: String(n), label: t(`answer.${n}.label`) }))}
        />
      </div>
      <div className="jobs">
        {TWIN_JOBS.map((job) => (
          <article className="panel job" key={job}>
            <TwinStage
              kind={t(`${job}.scene`)}
              name={`${version.slug}-${job}`}
              theme={theme}
              focus={Number(answer) - 1}
              labels={labels}
              views={listOf(t(`${job}.views`))}
              turn={t('twin.turn')}
              onPick={(index) => pick(String(index + 1), job)}
              description={t(`${job}.picture`)}
            />
            <p className="eyebrow">{t(`${job}.title`)}</p>
            <div className="job-copy" key={answer}>
              <h3>{t(`${job}.${answer}.heading`)}</h3>
              <p>{t(`${job}.${answer}.body`)}</p>
            </div>
            <p className="job-line">{t(`${job}.line`)}</p>
          </article>
        ))}
      </div>
    </>
  )
}

/** A digital twin page (/t/<slug>/): the model in 3D beside the one question, then what the
 *  twin is made of or what it does, then the same steps, proof, questions and calendar as
 *  every page. */
export default function TwinPage() {
  const [theme, setTheme] = useTheme()
  const [answer, setAnswer] = useState(String(ANSWERS[0]))
  const [picked, setPicked] = useState(false)
  const tabSize = useTabSize()

  useEffect(() => {
    setupAnalytics()
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (id) document.getElementById(id)?.scrollIntoView()
  }, [])

  const pick = (value, from = 'tabs') => {
    if (!value || value === answer) return
    setAnswer(value)
    setPicked(true)
    track('answer_selected', { answer: t(`answer.${value}.label`).toLowerCase(), from })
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
        <section className={`hero twin-hero layout-${t('twin.layout')}`} aria-labelledby="hero-title">
          <div className="shell twin-hero-inner">
            <div className="twin-intro">
              <p className="eyebrow">{t('twin.eyebrow')}</p>
              <h1 id="hero-title">{rich('hero.heading')}</h1>
              <p className="hero-sub">{rich('hero.sub')}</p>
            </div>

            <TwinStage
              kind={t('twin.scene')}
              name={version.slug}
              theme={theme}
              focus={Number(answer) - 1}
              labels={ANSWERS.map((n) => t(`answer.${n}.label`))}
              notes={has('twin.layers') ? listOf(t('twin.layers')) : []}
              views={has('twin.views') ? listOf(t('twin.views')) : []}
              turn={has('twin.turn') ? t('twin.turn') : ''}
              onPick={(index) => pick(String(index + 1), 'model')}
              description={t('twin.picture')}
            />

            <div className="twin-ask">
              <p className="hero-question" id="hero-question">
                {t('hero.question')}
              </p>
              <div className="hero-tabs">
                <GlassTabs
                  aria-label={t('hero.question')}
                  size={tabSize}
                  value={answer}
                  onValueChange={(value) => pick(value)}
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
            </div>
          </div>
        </section>

        <Logos />

        <section className="section twin-parts" aria-labelledby="twin-title">
          <div className="shell">
            <p className="eyebrow is-centered">{t('twin.label')}</p>
            <h2 className="section-title" id="twin-title">
              {rich('twin.heading')}
            </h2>
            <p className="twin-definition">{t('twin.definition')}</p>
            {has('jobs.pick') ? <Jobs theme={theme} answer={answer} pick={pick} tabSize={tabSize} /> : <Parts />}
          </div>
        </section>

        <Steps />

        <Proof />

        <Faq />

        <Book theme={theme} />
      </main>

      <SiteFooter />
    </>
  )
}
