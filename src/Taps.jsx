import { useEffect, useRef, useState } from 'react'
import { track } from './analytics.js'
import { JobMark, Tick } from './marks.jsx'
import { BookButton } from './sections.jsx'
import { sentences, t } from './site.jsx'
import { Swap } from './Swap.jsx'

const MOMENTS = ['1', '2', '3', '4']
const END = 'end' // the card once all four are sent
// which of the four everyday jobs each moment is about (its small drawing)
const JOB = { 1: 3, 2: 2, 3: 1, 4: 0 }

/** An ordinary day in four small businesses. For each moment: what came in, what the AI
 *  wrote, and the one tap that sends it. The visitor is the owner: they send it, or change
 *  the words first; after the fourth the card closes the day. The examples are made up, and
 *  the card says so. Every state of the card is on the page at once (Swap), so it never
 *  changes height. */
export function Taps() {
  const [now, setNow] = useState('1')
  const [sent, setSent] = useState({})
  const [words, setWords] = useState({ 1: '1', 2: '1', 3: '1', 4: '1' }) // which of the two drafts
  const [moved, setMoved] = useState(false)
  const done = MOMENTS.filter((n) => sent[n]).length
  const all = done === MOMENTS.length

  // A tap takes its own button away: the keyboard goes on from the next one in the card.
  const card = useRef(null)
  const follow = useRef(false)
  useEffect(() => {
    if (!follow.current) return
    follow.current = false
    const next = [...card.current.querySelectorAll('.pill, [data-book]')].find((button) => !button.closest('[inert]'))
    next?.focus({ preventScroll: true })
  }, [now, sent])

  const open = (n) => {
    setNow(n)
    setMoved(true)
  }
  const ok = () => {
    follow.current = true
    setSent({ ...sent, [now]: true })
    setMoved(true)
    track('example_approved', { example: t(`taps.${now}.who`).toLowerCase(), approved: done + 1 })
  }
  const change = () => {
    setWords({ ...words, [now]: words[now] === '1' ? '2' : '1' })
    setMoved(true)
    track('example_changed', { example: t(`taps.${now}.who`).toLowerCase() })
  }
  const next = () => {
    const at = MOMENTS.indexOf(now)
    const rest = [...MOMENTS.slice(at + 1), ...MOMENTS.slice(0, at)].find((n) => !sent[n])
    follow.current = true
    open(rest || END)
  }
  const again = () => {
    follow.current = true
    setSent({})
    setWords({ 1: '1', 2: '1', 3: '1', 4: '1' })
    open('1')
  }

  return (
    <section className="section taps" aria-labelledby="taps-title">
      <div className="shell">
        <h2 className="section-title" id="taps-title">
          {sentences('taps.heading')}
        </h2>
        <p className="section-sub">{t('taps.sub')}</p>

        <div className="taps-grid">
          <ol className="moments">
            {MOMENTS.map((n) => (
              <li key={n}>
                <button type="button" className={n === now ? 'moment is-on' : 'moment'} aria-current={n === now ? 'step' : undefined} onClick={() => open(n)}>
                  <span className={sent[n] ? 'moment-dot is-sent' : 'moment-dot'}>{sent[n] ? <Tick /> : <JobMark index={JOB[n]} />}</span>
                  <span className="moment-words">
                    <b>{t(`taps.${n}.time`)}</b>
                    <span>{t(`taps.${n}.who`)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>

          <div className="panel tap-card" ref={card}>
            <Swap keys={[...MOMENTS, END]} current={now} itemClass="tap-moment" moved={moved}>
              {(n) => n === END ? (
                <div className="taps-close">
                  <span className="moment-dot is-sent">
                    <Tick />
                  </span>
                  <p>{t('taps.end')}</p>
                  <BookButton placement="example_day" />
                  <button type="button" className="again" onClick={again}>
                    {t('taps.again')}
                  </button>
                </div>
              ) : (
                <>
                  <p className="tap-app">
                    <b>{t(`taps.${n}.app`)}</b>
                    <span className="tap-example">{t('taps.label')}</span>
                  </p>
                  <p className="tap-label">{t('taps.came')}</p>
                  <p className="bubble is-in">{t(`taps.${n}.in`)}</p>
                  <p className="tap-label">{t('taps.wrote')}</p>
                  <div className={sent[n] ? 'bubble is-out is-sent' : 'bubble is-out'}>
                    <Swap keys={['1', '2']} current={words[n]} moved={moved}>
                      {(which) => <p>{t(which === '1' ? `taps.${n}.draft` : `taps.${n}.draft_2`)}</p>}
                    </Swap>
                  </div>
                  <Swap keys={['draft', 'sent']} current={sent[n] ? 'sent' : 'draft'} className="tap-foot" moved={moved}>
                    {(state) =>
                      state === 'draft' ? (
                        <div className="tap-row">
                          <button type="button" className="pill is-ok" onClick={ok}>
                            {t(`taps.${n}.ok`)}
                          </button>
                          <button type="button" className="pill" onClick={change}>
                            {t('taps.change')}
                          </button>
                        </div>
                      ) : (
                        <div className="tap-row">
                          <p className="tap-done">
                            <Tick />
                            {t(`taps.${n}.done`)}
                          </p>
                          <button type="button" className="pill" onClick={next}>
                            {/* both names lie in the same place, so the button never changes size */}
                            <Swap keys={['next', 'finish']} current={all ? 'finish' : 'next'}>
                              {(name) => t(name === 'finish' ? 'taps.finish' : 'taps.next')}
                            </Swap>
                          </button>
                        </div>
                      )
                    }
                  </Swap>
                </>
              )}
            </Swap>
          </div>
        </div>

        <p className="sr-only" role="status">
          {now === END ? t('taps.end') : sent[now] ? t(`taps.${now}.done`) : ''}
        </p>
      </div>
    </section>
  )
}
