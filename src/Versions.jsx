import { useEffect } from 'react'
import { setupAnalytics, track } from './analytics.js'
import { Header, useTheme } from './Header.jsx'
import { file, pageOf, site, t, VERSIONS } from './site.jsx'

/** /versions/: the control and every version side by side, each with a picture of its first
 *  screen (made by `npm run shots`), its headline, its buyer and its product. */
export default function Versions() {
  const [theme, setTheme] = useTheme()

  useEffect(() => {
    setupAnalytics()
  }, [])

  return (
    <>
      <a className="skip-link" href="#main">
        {t('page.skip')}
      </a>
      <Header theme={theme} setTheme={setTheme} />

      <main id="main" className="compare">
        <div className="shell">
          <h1>{t('versions.heading')}</h1>
          <p className="compare-sub">{t('versions.sub')}</p>

          <ol className="version-grid">
            {VERSIONS.map((v) => (
              <li key={v.slug}>
                <a
                  className="panel version-card"
                  href={pageOf(v)}
                  onClick={() => track('version_opened', { opened: v.slug })}
                >
                  <span className="version-shot">
                    {/* both pictures are lazy: only the one for the theme in use is fetched */}
                    <img className="shot-light" src={file(`shots/${v.slug}-light.jpg`)} alt="" width="390" height="640" loading="lazy" />
                    <img className="shot-dark" src={file(`shots/${v.slug}-dark.jpg`)} alt="" width="390" height="640" loading="lazy" />
                  </span>
                  <span className="version-text">
                    <span className="version-name">
                      <span className="version-number">{v.number}</span>
                      {v.copy['meta.name']}
                    </span>
                    <strong className="version-headline">{v.copy['hero.heading']}</strong>
                    <span className="version-meta">
                      <b>{t('versions.for')}</b> {v.copy['meta.buyer']}
                    </span>
                    <span className="version-meta">{v.copy['meta.product']}</span>
                    <span className="sr-only">{t('versions.open')}</span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </main>

      <footer className="site-footer">
        <div className="shell footer-row">
          <p>
            {t('footer.copyright')} {t('footer.preview_note')}
          </p>
          <p className="footer-links">
            <a href={site('/')}>{t('footer.full_site')}</a>
          </p>
        </div>
      </footer>
    </>
  )
}
