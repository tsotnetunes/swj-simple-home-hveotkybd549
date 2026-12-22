// The second half of a digital twin page that has it (Twin 4, the live /digital-twin/): what
// a twin does that a chatbot does not, one day of ours, what is inside, and the limits it
// works within.
import { useEffect, useRef, useState } from 'react'
import { track } from './analytics.js'
import { DAY_JOBS, HOLDS, HONEST, LIMITS, RULES, WORKS } from './content-keys.js'
import { listOf } from './copy.js'
import { Cross, OwnerMark, Tick } from './marks.jsx'
import { sentences, t, version } from './site.jsx'
import { TwinStage } from './twin/TwinStage.jsx'

/** Four things a twin does, each under what a chatbot does instead, each with ours as proof. */
export function Works() {
  return (
    <section className="section" aria-labelledby="works-title">
      <div className="shell">
        <h2 className="section-title is-wide" id="works-title">
          {sentences('works.heading')}
        </h2>
        <p className="section-sub">{t('works.sub')}</p>
        <ul className="works">
          {WORKS.map((n) => (
            <li className="panel work" key={n}>
              <p className="work-chat">
                <Cross />
                {t(`works.${n}.chat`)}
              </p>
              <h3>{t(`works.${n}.heading`)}</h3>
              <p>{t(`works.${n}.body`)}</p>
              <p className="work-proof">
                <b>{t('works.proof_label')}</b> {t(`works.${n}.proof`)}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** "6:33am" as hours since midnight: 6.55. */
function hourOf(time) {
  const [, hour, minutes, half] = /^(\d{1,2}):(\d{2})(am|pm)$/.exec(time)
  return (Number(hour) % 12) + (half === 'pm' ? 12 : 0) + Number(minutes) / 60
}

/** One real day of the twin we run: a clock face in 3D and the jobs of the day beside it.
 *  The day runs by itself while it is on the screen, until the visitor picks a job or
 *  pauses it (and not at all where they asked their device for less motion). */
export function Day({ theme }) {
  const [job, setJob] = useState(0)
  const [running, setRunning] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [seen, setSeen] = useState(false)
  const [turned, setTurned] = useState(false)
  const box = useRef(null)
  const [data] = useState(() => ({
    times: DAY_JOBS.map((n) => hourOf(t(`day.${n}.time`))),
    total: Number(t('day.total')),
    early: Number(t('day.early')),
  }))

  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.3 })
    watch.observe(box.current)
    return () => watch.disconnect()
  }, [])
  useEffect(() => {
    if (!running || !seen) return undefined
    const timer = window.setTimeout(() => setJob((job + 1) % DAY_JOBS.length), 3600)
    return () => window.clearTimeout(timer)
  }, [running, seen, job])

  const pick = (index, from) => {
    setJob(index)
    setRunning(false)
    track('day_job_selected', { time: t(`day.${index + 1}.time`), from })
  }

  return (
    <section className="section" aria-labelledby="day-title">
      <div className="shell">
        <h2 className="section-title is-wide" id="day-title">
          {sentences('day.heading')}
        </h2>
        <p className="section-sub">{t('day.sub')}</p>
        <div className="panel day" ref={box}>
          <div className="day-model">
            <TwinStage
              kind={t('day.scene')}
              name={`${version.slug}-day`}
              theme={theme}
              focus={job}
              labels={DAY_JOBS.map((n) => t(`day.${n}.time`))}
              notes={listOf(t('day.quarters'))}
              words={[listOf(t('day.words'))]}
              data={data}
              turn={t('day.turn')}
              hint={!turned}
              onTurn={() => {
                setTurned(true)
                pick((job + 1) % DAY_JOBS.length, 'model')
              }}
              onPick={(index) => pick(index, 'model')}
              description={t('day.picture')}
            />
            <button type="button" className="day-play" onClick={() => setRunning(!running)}>
              <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
                {running ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M4.5 2.8v10.4L13 8Z" />}
              </svg>
              {t(running ? 'day.pause' : 'day.play')}
            </button>
          </div>
          <ol className="day-list">
            {DAY_JOBS.map((n, index) => (
              <li key={n}>
                <button
                  type="button"
                  className={`day-job${index === job ? ' is-on' : ''}${index < job ? ' is-done' : ''}`}
                  aria-current={index === job ? 'step' : undefined}
                  onClick={() => pick(index, 'list')}
                >
                  <span className="day-mark">
                    <Tick />
                  </span>
                  <b>{t(`day.${n}.time`)}</b>
                  <span>{t(`day.${n}.job`)}</span>
                </button>
              </li>
            ))}
          </ol>
          <p className="day-week">{t('day.week')}</p>
        </div>
      </div>
    </section>
  )
}

/** What the twin is made of: what it reads, what it holds, what it hands back, and the way
 *  back that makes it better every night. */
export function Inside() {
  const column = (name) => (
    <div className={`panel inside-${name}`}>
      <h3>{t(`inside.${name}.title`)}</h3>
      <ul>
        {listOf(t(`inside.${name}.items`)).map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
  return (
    <section className="section" aria-labelledby="inside-title">
      <div className="shell">
        <h2 className="section-title" id="inside-title">
          {t('inside.heading')}
        </h2>
        <p className="section-sub">{t('inside.sub')}</p>
        <div className="inside">
          {column('reads')}
          <div className="panel inside-holds">
            <h3>{t('inside.holds.title')}</h3>
            <dl>
              {HOLDS.map((n) => (
                <div key={n}>
                  <dt>{t(`inside.holds.${n}.name`)}</dt>
                  <dd>{t(`inside.holds.${n}.body`)}</dd>
                </div>
              ))}
            </dl>
          </div>
          {column('gives')}
          <p className="inside-loop">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 11a8 8 0 0 0-14.5-3.5L4 9M4 4.5V9h4.5M4 13a8 8 0 0 0 14.5 3.5L20 15M20 19.5V15h-4.5" />
            </svg>
            {t('inside.loop')}
          </p>
        </div>
      </div>
    </section>
  )
}

/** The three lists the twin works from, how it behaves, and what it cannot do. */
export function Limits() {
  const marks = [Tick, OwnerMark, Cross]
  const plain = (title, keys) => (
    <div className="panel limits-plain">
      <h3>{t(title)}</h3>
      <ul>
        {keys.map((key) => (
          <li key={key}>{t(key)}</li>
        ))}
      </ul>
    </div>
  )
  return (
    <section className="section" aria-labelledby="limits-title">
      <div className="shell">
        <h2 className="section-title" id="limits-title">
          {sentences('limits.heading')}
        </h2>
        <p className="section-sub">{t('limits.sub')}</p>
        <ul className="limits">
          {LIMITS.map((n, index) => {
            const Mark = marks[index]
            return (
              <li className={`panel limit is-${n}`} key={n}>
                <span className="limit-mark">
                  <Mark />
                </span>
                <h3>{t(`limits.${n}.title`)}</h3>
                <ul>
                  {listOf(t(`limits.${n}.items`)).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </li>
            )
          })}
        </ul>
        <p className="limits-grow">{t('limits.grow')}</p>
        <div className="limits-more">
          {plain('limits.rules', RULES.map((n) => `limits.rule_${n}`))}
          {plain('limits.honest', HONEST.map((n) => `limits.honest_${n}`))}
        </div>
        <figure className="limits-quote">
          <blockquote>{t('limits.quote')}</blockquote>
          <figcaption>{t('limits.quote_by')}</figcaption>
        </figure>
      </div>
    </section>
  )
}
