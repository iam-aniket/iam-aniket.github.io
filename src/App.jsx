import { lazy, Suspense, useCallback, useState } from 'react'
import { portfolio } from './data/portfolio'
import ExperienceBoundary from './components/ExperienceBoundary'
import SocialLinks from './components/SocialLinks'
import StaticPortfolio from './components/StaticPortfolio'
import { detectQuality } from './experience/quality'
import './App.css'

const InteractiveExperience = lazy(() => import('./components/InteractiveExperience'))

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function chooseInitialView(quality) {
  if (!quality) return { mode: 'static', reason: 'This device can’t run the particle experience, so here is the static portfolio.' }
  if (prefersReducedMotion()) return { mode: 'static', reason: 'Reduced motion is on, so here is the static portfolio.' }
  if (navigator.connection?.saveData) return { mode: 'static', reason: 'Data saver is on, so here is the lighter static portfolio.' }
  return { mode: 'interactive', reason: '' }
}

function App() {
  const [quality] = useState(detectQuality)
  const [view, setView] = useState(() => chooseInitialView(quality))
  const [paused, setPaused] = useState(prefersReducedMotion)
  const isStatic = view.mode === 'static'

  const handleFailure = useCallback(() => {
    setView({ mode: 'static', reason: 'The particle experience stopped working, so here is the static portfolio.' })
  }, [])

  function toggleMode() {
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    setView({ mode: isStatic ? 'interactive' : 'static', reason: '' })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return (
    <div className={`app app--${view.mode}`}>
      <a className="skip-link" href="#main-content">Skip to portfolio content</a>
      <header className="site-header">
        <a className="brand" href={isStatic ? '#main-content' : '#origin'} aria-label={`${portfolio.name}, home`}>
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">{portfolio.name}</span>
          <span className="brand-role">{portfolio.role}</span>
        </a>
        <div className="header-actions">
          <SocialLinks socials={portfolio.socials} compact />
          {!isStatic && (
            <button type="button" className="header-button" onClick={() => setPaused((current) => !current)} aria-pressed={paused} aria-label="Pause motion">
              <span className={paused ? 'icon-play' : 'icon-pause'} aria-hidden="true" />
            </button>
          )}
          {quality && (
            <button type="button" className="header-button header-button--text" onClick={toggleMode}>
              {isStatic ? 'Launch experience' : 'Static view'}
            </button>
          )}
        </div>
      </header>

      {isStatic ? (
        <StaticPortfolio reason={view.reason} />
      ) : (
        <ExperienceBoundary onFailure={handleFailure}>
          <Suspense fallback={<div className="experience-loader" role="status"><span className="loader-point" aria-hidden="true" />Gathering matter…</div>}>
            <InteractiveExperience quality={quality} paused={paused} onFailure={handleFailure} />
          </Suspense>
        </ExperienceBoundary>
      )}
    </div>
  )
}

export default App
