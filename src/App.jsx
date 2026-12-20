import { useEffect, useState } from 'react'
import { GlassCard, GlassTabs } from '@/components/liquid-glass'
import { setupAnalytics, track } from './analytics.js'
import { ANSWERS } from './content-keys.js'
import { Header, useTheme } from './Header.jsx'
import { Book, BookButton, Faq, Logos, Proof, SiteFooter, Steps, useTabSize } from './sections.jsx'
import { has, rich, t } from './site.jsx'
import { Swap } from './Swap.jsx'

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
            {has('hero.tools') && <p className="hero-tools">{t('hero.tools')}</p>}
          </div>
        </section>

        <Logos />

        <Steps />

        <Proof />

        <Faq />

        <Book theme={theme} />
      </main>

      <SiteFooter />
    </>
  )
}
