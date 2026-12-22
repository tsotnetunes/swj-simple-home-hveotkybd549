import { useEffect } from 'react'
import { setupAnalytics, track } from './analytics.js'
import { Header, useTheme } from './Header.jsx'
import { HOMEPAGES, INDUSTRIES, TWINS, VERSIONS } from './all-pages.js'
import { file, pageOf, site, t } from './site.jsx'

/** One page's card: a picture of its first screen, its name, headline, buyer and product. */
function Card({ v }) {
  return (
    <li>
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
          <strong className="version-headline">{v.copy['hero.heading'].replace(/\*/g, '')}</strong>
          <span className="version-meta">
            <b>{t('versions.for')}</b> {v.copy['meta.buyer']}
          </span>
          <span className="version-meta">{v.copy['meta.product']}</span>
          <span className="sr-only">{t('versions.open')}</span>
        </span>
      </a>
    </li>
  )
}

function Group({ title, pages }) {
  return (
    <section className="compare-group">
      <h2>{title}</h2>
      <ol className="version-grid">
        {pages.map((v) => (
          <Card v={v} key={v.slug} />
        ))}
      </ol>
    </section>
  )
}

/** /versions/: the homepage, the control, every product version, industry page and twin page side by side. The
 *  pictures are made by `npm run shots`. */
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

          <Group title={t('versions.group_home')} pages={HOMEPAGES} />
          <Group title={t('versions.group_product')} pages={VERSIONS} />
          <Group title={t('versions.group_industry')} pages={INDUSTRIES} />
          <Group title={t('versions.group_twin')} pages={TWINS} />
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
