import { useEffect, useMemo, useState } from 'react'
import { GlassCard } from '@/components/liquid-glass'
import { setupAnalytics, track } from './analytics.js'
import { ANSWERS, TWIN_JOBS, TWIN_PARTS, TWIN_STEPS } from './content-keys.js'
import { listOf } from './copy.js'
import { Header, useTheme } from './Header.jsx'
import { Book, BookButton, Faq, Logos, Proof, SiteFooter, Steps, useTabSize } from './sections.jsx'
import { has, rich, t, version } from './site.jsx'
import { Swap } from './Swap.jsx'
import { ThingSwitch } from './ThingSwitch.jsx'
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

/** The words of a model that explains itself in steps, read from the page's copy under
 *  `prefix` (twin, ask or work): one sentence per step, and the words each step writes on
 *  the model itself. A model with no steps has none. */
function stepsOf(prefix) {
  if (!has(`${prefix}.step_1`)) return { texts: [], words: [] }
  return {
    texts: TWIN_STEPS.map((n) => t(`${prefix}.step_${n}`)),
    words: TWIN_STEPS.map((n) => (has(`${prefix}.step_${n}.words`) ? listOf(t(`${prefix}.step_${n}.words`)) : [])),
  }
}

/** The sentence for the step in sight, with its place among the steps. It sits right under
 *  its model. Each sentence is on the page at once (Swap), so a longer one never moves what
 *  is under it. */
function StepText({ texts, view, className }) {
  if (!texts.length) return null
  return (
    <Swap keys={texts.map((_, i) => String(i))} current={String(view)} className={className} moved>
      {(i) => (
        <p>
          <span className="step-count">
            {Number(i) + 1}/{texts.length}
          </span>
          {texts[Number(i)]}
        </p>
      )}
    </Swap>
  )
}

/** What the twin does: "ask it" and "let it work", each with its own model. Right under a
 *  model is the sentence for the step it shows (a click on the model goes to the next), then
 *  its own switch: a card shows the thing picked on that card and no other. */
function Jobs({ theme, picks, pick, steps, turn, turned }) {
  const labels = ANSWERS.map((n) => t(`answer.${n}.label`))
  return (
    <>
      <div className="jobs">
        {TWIN_JOBS.map((job) => (
          <article className="panel job" key={job}>
            <TwinStage
              kind={t(`${job}.scene`)}
              name={`${version.slug}-${job}`}
              theme={theme}
              focus={Number(picks[job]) - 1}
              labels={labels}
              notes={has(`${job}.sides`) ? listOf(t(`${job}.sides`)) : []}
              notesUnder
              view={steps[job].view}
              words={steps[job].words}
              turn={t('twin.turn')}
              hint={!turned[job]}
              onTurn={() => turn(job)}
              onPick={(index) => pick(job, String(index + 1), 'model')}
              description={t(`${job}.picture`)}
            />
            <div aria-live="polite">
              <StepText texts={steps[job].texts} view={steps[job].view} className="job-line" />
            </div>
            <ThingSwitch marks label={`${t(`${job}.title`)}: ${t('jobs.pick')}`} size="sm" value={picks[job]} onChange={(value) => pick(job, value)} />
            <p className="eyebrow">{t(`${job}.title`)}</p>
            <Swap keys={ANSWERS.map(String)} current={picks[job]} itemClass="job-copy" moved>
              {(n) => (
                <>
                  <h3>{t(`${job}.${n}.heading`)}</h3>
                  <p>{t(`${job}.${n}.body`)}</p>
                </>
              )}
            </Swap>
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
  // each model shows the thing picked on its own switch: the one on the first screen (which
  // the answer card follows), "ask it" and "let it work"
  const [picks, setPicks] = useState({ twin: String(ANSWERS[0]), ask: String(ANSWERS[0]), work: String(ANSWERS[0]) })
  const answer = picks.twin
  const [picked, setPicked] = useState(false)
  const tabSize = useTabSize()

  // Each model that explains itself in steps: its words, and the step it is on. A click on
  // the model goes to its next step, and round again.
  const models = useMemo(() => ({ twin: stepsOf('twin'), ask: stepsOf('ask'), work: stepsOf('work') }), [])
  const [views, setViews] = useState({ twin: 0, ask: 0, work: 0 })
  const [turned, setTurned] = useState({ twin: false, ask: false, work: false }) // which models have been tapped
  const turn = (model) => {
    const to = (views[model] + 1) % models[model].texts.length
    setViews({ ...views, [model]: to })
    setTurned({ ...turned, [model]: true })
    track('twin_step_changed', { model, step: to + 1 })
  }
  const steps = Object.fromEntries(Object.entries(models).map(([model, words]) => [model, { ...words, view: views[model] }]))
  const canTurn = models.twin.texts.length > 0

  useEffect(() => {
    setupAnalytics()
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (id) document.getElementById(id)?.scrollIntoView()
  }, [])

  const pick = (model, value, from = 'switch') => {
    if (!value || value === picks[model]) return
    setPicks({ ...picks, [model]: value })
    if (model === 'twin') setPicked(true)
    track('answer_selected', { answer: t(`answer.${value}.label`).toLowerCase(), from, model })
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

            <div className="twin-figure">
              <TwinStage
                kind={t('twin.scene')}
                name={version.slug}
                first
                theme={theme}
                focus={Number(answer) - 1}
                labels={ANSWERS.map((n) => t(`answer.${n}.label`))}
                notes={has('twin.layers') ? listOf(t('twin.layers')) : []}
                view={steps.twin.view}
                words={steps.twin.words}
                turn={canTurn ? t('twin.turn') : ''}
                hint={!turned.twin}
                onTurn={canTurn ? () => turn('twin') : undefined}
                onPick={(index) => pick('twin', String(index + 1), 'model')}
                description={t('twin.picture')}
              />
              {/* what the model shows now, right under it: the two read as one thing */}
              <div aria-live="polite">
                <StepText texts={steps.twin.texts} view={steps.twin.view} className="twin-caption" />
              </div>
              <p className="hero-question" id="hero-question">
                {t('hero.question')}
              </p>
              <ThingSwitch className="hero-tabs" marks={has('jobs.pick')} label={t('hero.question')} size={tabSize} value={answer} onChange={(value) => pick('twin', value)} />
            </div>

            <div className="twin-ask">
              <GlassCard className="answer-card">
                <Swap keys={ANSWERS.map(String)} current={answer} itemClass="answer-copy" moved={picked}>
                  {(n) => (
                    <>
                      <h2>{rich(`answer.${n}.heading`)}</h2>
                      <p>{rich(`answer.${n}.body`)}</p>
                    </>
                  )}
                </Swap>
                {/* a screen reader hears the new answer; the four above are one visible and three hidden */}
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

        <Logos />

        <section className="section twin-parts" aria-labelledby="twin-title">
          <div className="shell">
            <p className="eyebrow is-centered">{t('twin.label')}</p>
            <h2 className="section-title" id="twin-title">
              {rich('twin.heading')}
            </h2>
            <p className="twin-definition">{t('twin.definition')}</p>
            {has('jobs.pick') ? <Jobs theme={theme} picks={picks} pick={pick} steps={steps} turn={turn} turned={turned} /> : <Parts />}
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
