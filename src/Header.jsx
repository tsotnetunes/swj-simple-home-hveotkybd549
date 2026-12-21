import { useEffect, useState } from 'react'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import { track } from './analytics.js'
import { site, t } from './site.jsx'

function savedTheme() {
  try {
    return localStorage.getItem('swj-theme')
  } catch (error) {
    return null
  }
}

/** Light or dark: the visitor's own choice, else the device's, kept on <html data-theme>. */
export function useTheme() {
  const [theme, setTheme] = useState(() =>
    document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light',
  )
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const follow = (event) => {
      if (!savedTheme()) setTheme(event.matches ? 'dark' : 'light')
    }
    media.addEventListener('change', follow)
    return () => media.removeEventListener('change', follow)
  }, [])
  const choose = (next) => {
    setTheme(next)
    try {
      localStorage.setItem('swj-theme', next)
    } catch (error) {
      // the choice lasts for this visit only
    }
    track('theme_changed', { theme: next })
  }
  return [theme, choose]
}

/** Whether this browser draws WebGL2, the kit's glass. Its buttons, tabs, card and questions
 *  keep a plain CSS look without it, but its Switch is drawn only in WebGL2 (commit 476bd84),
 *  so the page shows a plain switch there instead of an empty space. */
const canDrawGlass = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return Boolean(gl)
  } catch (error) {
    return false
  }
})()

/** Light or dark, on the kit's Switch; a plain switch where WebGL2 is missing. */
function ThemeSwitch({ checked, onChange, label }) {
  if (canDrawGlass) {
    return <Switch label={label} labelSide="left" checked={checked} onChange={onChange} color="#FF5A48" />
  }
  return (
    <label className="plain-switch">
      <span>{label}</span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}>
        <span aria-hidden="true" />
      </button>
    </label>
  )
}

/** The header of every page: the name, the Preview label (not on the live site), the theme
 *  switch, and on a version's page the booking button. */
export function Header({ theme, setTheme, children }) {
  return (
    <header className="site-header">
      <div className="shell header-row">
        <a className="brand" href={site('/')}>
          <span className="wordmark">{t('header.brand')}</span>
        </a>
        {!__LIVE__ && <span className="preview-pill">{t('header.preview')}</span>}
        <div className="header-actions">
          <ThemeSwitch
            label={t('header.theme')}
            checked={theme === 'dark'}
            onChange={(on) => setTheme(on ? 'dark' : 'light')}
          />
          {children}
        </div>
      </div>
    </header>
  )
}
