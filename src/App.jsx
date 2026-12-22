import { lazy, Suspense, useState } from 'react'
import { portfolio } from './data/portfolio'
import StaticPortfolio from './components/StaticPortfolio'
import SocialLinks from './components/SocialLinks'
import './App.css'

const InteractiveExperience = lazy(() => import('./components/InteractiveExperience'))

function getInitialMode() {
  if (typeof window === 'undefined') return { mode: 'static', reason: '' }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const compact = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches
  const canvas = document.createElement('canvas')
  const webgl = Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  if (!webgl) return { mode: 'static', reason: 'WebGL is unavailable. Showing the accessible static portfolio.' }
  if (reduced) return { mode: 'static', reason: 'Reduced motion is enabled. Showing the accessible static portfolio.' }
  if (compact) return { mode: 'static', reason: 'A lightweight static view is active for this device.' }
  return { mode: 'interactive', reason: '' }
}

function App() {
  const [experience, setExperience] = useState(getInitialMode)
  const isStatic = experience.mode === 'static'

  function toggleMode() {
    setExperience({ mode: isStatic ? 'interactive' : 'static', reason: '' })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return (
    <div className={isStatic ? 'app app--static' : 'app app--interactive'}>
      <a className="skip-link" href="#main-content">Skip to portfolio content</a>
      <div className="grid-overlay" aria-hidden="true" />
      <header className="global-hud">
        <a className="brand" href={isStatic ? '#main-content' : '#origin'} aria-label={`${portfolio.name}, home`}>
          <span className="brand-mark">Y/N</span>
          <span>{portfolio.name}<small>Software engineer</small></span>
        </a>
        <div className="hud-actions">
          <span className="availability"><i /> Available for select projects</span>
          <SocialLinks socials={portfolio.socials} compact />
          <button type="button" className="mode-toggle" onClick={toggleMode} aria-pressed={isStatic}>
            <span aria-hidden="true">{isStatic ? '◉' : '▦'}</span>
            {isStatic ? 'Launch experience' : 'Static view'}
          </button>
        </div>
      </header>
      {!isStatic && <div className="coordinate coordinate--left" aria-hidden="true">{portfolio.coordinates}</div>}
      {!isStatic && <div className="coordinate coordinate--right" aria-hidden="true">SYS.TIME / SCROLL</div>}

      {isStatic ? (
        <StaticPortfolio reason={experience.reason} />
      ) : (
        <Suspense fallback={<div className="experience-loader" role="status"><span /> Compiling universe…</div>}>
          <InteractiveExperience />
        </Suspense>
      )}
    </div>
  )
}

export default App
