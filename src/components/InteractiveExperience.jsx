import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import CosmicCanvas from '../experience/CosmicCanvas'
import { useCosmicTimeline } from '../hooks/useCosmicTimeline'
import { chapters, FEATURED_PROJECT_COUNT, portfolio } from '../data/portfolio'
import ContactPanel from './ContactPanel'
import ExperienceTimeline from './ExperienceTimeline'
import ProjectDialog from './ProjectDialog'
import Terminal from './Terminal'

export default function InteractiveExperience() {
    const rootRef = useRef(null)
    const singularityRef = useRef(null)
    const singularityTargetRef = useRef({ x: null, y: null })
    const [activeChapter, setActiveChapter] = useState(0)
    const [highlight, setHighlight] = useState(-1)
    const [selectedProject, setSelectedProject] = useState(null)
    const [showAllProjects, setShowAllProjects] = useState(false)
    const handleChapterChange = useCallback((chapter) => setActiveChapter(chapter), [])
    const timelineRef = useCosmicTimeline(rootRef, handleChapterChange)
    const closeProject = useCallback(() => setSelectedProject(null), [])
    const hasMoreProjects = portfolio.projects.length > FEATURED_PROJECT_COUNT
    const visibleProjects = showAllProjects
        ? portfolio.projects
        : portfolio.projects.slice(0, FEATURED_PROJECT_COUNT)

    useLayoutEffect(() => {
        const singularity = singularityRef.current
        if (!singularity) return undefined

        let frameId
        const measureSingularity = () => {
            cancelAnimationFrame(frameId)
            frameId = requestAnimationFrame(() => {
                const bounds = singularity.getBoundingClientRect()
                singularityTargetRef.current.x = bounds.left + bounds.width / 2
                singularityTargetRef.current.y = bounds.top + bounds.height / 2
            })
        }

        const resizeObserver = new ResizeObserver(measureSingularity)
        resizeObserver.observe(singularity)
        window.addEventListener('resize', measureSingularity)
        window.addEventListener('orientationchange', measureSingularity)
        window.addEventListener('scroll', measureSingularity, { passive: true })
        measureSingularity()

        return () => {
            cancelAnimationFrame(frameId)
            resizeObserver.disconnect()
            window.removeEventListener('resize', measureSingularity)
            window.removeEventListener('orientationchange', measureSingularity)
            window.removeEventListener('scroll', measureSingularity)
        }
    }, [])

    function ignite() {
        document.querySelector('#bang')?.scrollIntoView({ behavior: 'smooth' })
    }

    return (
        <main ref={rootRef} id="main-content" className="interactive-experience">
            <CosmicCanvas timelineRef={timelineRef} highlight={highlight} singularityTargetRef={singularityTargetRef} />

            <nav className="era-nav" aria-label="Cosmic timeline">
                <ol>
                    {chapters.map((chapter, index) => (
                        <li key={chapter.id} className={activeChapter === index ? 'is-active' : ''}>
                            <a href={`#${chapter.id}`}><span>{chapter.number}</span>{chapter.label}</a>
                        </li>
                    ))}
                </ol>
            </nav>

            <section id="origin" data-era="0" className="era era-origin" aria-labelledby="origin-title">
                <button ref={singularityRef} className="singularity" type="button" onClick={ignite} onKeyDown={(event) => event.key === ' ' && ignite()}>
                    <span className="singularity-core" aria-hidden="true" />
                    <span className="singularity-label">Click or press Space to ignite</span>
                </button>
                <div className="origin-copy" data-reveal>
                    <p className="section-kicker">T−00 · Before the first commit</p>
                    <h1 id="origin-title">Everything begins<br />with a <em>single point.</em></h1>
                    <p>Scroll is time. Curiosity is the catalyst.</p>
                </div>
            </section>

            <section id="bang" data-era="1" className="era era-bang" aria-labelledby="bang-title">
                <div className="chapter-copy chapter-copy--left" data-reveal>
                    <p className="section-kicker">Era 01 · The Big Bang</p>
                    <h2 id="bang-title">{portfolio.name}<br /><em>// {portfolio.role}</em></h2>
                    <p>{portfolio.intro}</p>
                    <div className="chapter-meta"><span>Origin: Hello World</span><span>Status: Expanding</span></div>
                </div>
            </section>

            <section id="skills" data-era="2" className="era era-skills" aria-labelledby="skills-title">
                <div className="chapter-heading" data-reveal>
                    <p className="section-kicker">Era 02 · Matter learns to organize</p>
                    <h2 id="skills-title">Cosmic dust becomes <em>capability.</em></h2>
                </div>
                <div className="skill-orbits">
                    {portfolio.skills.map((skill, index) => (
                        <button
                            key={skill.id}
                            className="skill-orbit"
                            type="button"
                            onPointerEnter={() => setHighlight(index)}
                            onPointerLeave={() => setHighlight(-1)}
                            onFocus={() => setHighlight(index)}
                            onBlur={() => setHighlight(-1)}
                            data-reveal
                        >
                            <span className="orbit-index">{skill.index}</span>
                            <strong>{skill.title}</strong>
                            <small>{skill.subtitle}</small>
                            <span className="orbit-detail">{skill.description}</span>
                            <span className="tag-list">{skill.tools.map((tool) => <span key={tool}>{tool}</span>)}</span>
                        </button>
                    ))}
                </div>
            </section>

            <section id="projects" data-era="3" className="era era-projects" aria-labelledby="projects-title">
                <div className="chapter-heading" data-reveal>
                    <p className="section-kicker">Era 03 · From simple code to complex systems</p>
                    <h2 id="projects-title">Ideas evolve into <em>systems.</em></h2>
                    <p>Select an organism to inspect its architecture.</p>
                </div>
                <div className="organism-list" id="interactive-project-list">
                    {visibleProjects.map((project, index) => (
                        <article
                            key={project.id}
                            className={`organism-card${index >= FEATURED_PROJECT_COUNT ? ' project-reveal' : ''}`}
                            data-reveal
                        >
                            <div className="organism-summary">
                                <span className="organism-number">{String(index + 1).padStart(2, '0')}</span>
                                <span><small>{project.stage}</small><strong>{project.title}</strong><em>{project.metric}</em></span>
                            </div>
                            <div className="organism-actions">
                                {project.liveUrl ? (
                                    <>
                                        <a className="project-action project-action--primary" href={project.liveUrl} target="_blank" rel="noreferrer" aria-label={`Open ${project.title} live demo in a new tab`}>Live demo <span aria-hidden="true">↗</span></a>
                                        <button className="project-action project-action--secondary" type="button" onClick={() => setSelectedProject(project)} aria-label={`Read ${project.title} case study`}>Case study <span aria-hidden="true">＋</span></button>
                                    </>
                                ) : (
                                    <>
                                        <button className="project-action project-action--primary" type="button" onClick={() => setSelectedProject(project)} aria-label={`Read ${project.title} case study`}>Case study <span aria-hidden="true">＋</span></button>
                                        <a className="project-action project-action--secondary" href={project.repo} target="_blank" rel="noreferrer" aria-label={`Open ${project.title} repository in a new tab`}>Repository <span aria-hidden="true">↗</span></a>
                                    </>
                                )}
                            </div>
                        </article>
                    ))}
                    {hasMoreProjects && (
                        <button
                            className="projects-toggle"
                            type="button"
                            aria-expanded={showAllProjects}
                            aria-controls="interactive-project-list"
                            onClick={() => setShowAllProjects((current) => !current)}
                        >
                            <span>{showAllProjects ? 'Show less' : `View all ${portfolio.projects.length} projects`}</span>
                            <span aria-hidden="true">{showAllProjects ? '−' : '+'}</span>
                        </button>
                    )}
                </div>
            </section>

            <section id="contact" data-era="4" className="era era-contact" aria-labelledby="contact-title">
                <div className="civilization-content">
                    <div className="civilization-experience" data-reveal>
                        <p className="section-kicker">Era 04 · Present day</p>
                        <div className="chapter-heading">
                            <h2 id="contact-title">Experience becomes <em>perspective.</em></h2>
                            <p>Professional evolution across products, platforms, and teams.</p>
                        </div>
                        <ExperienceTimeline experience={portfolio.experience} idPrefix="interactive-experience" />
                    </div>
                    <div className="civilization-panel" data-reveal>
                        <div className="chapter-heading">
                            <p className="section-kicker">Open channel · The next epoch</p>
                            <h2>Build the <em>next future.</em></h2>
                            <p>The universe is still expanding. Let’s make the next system worth inhabiting.</p>
                        </div>
                        <div className="civilization-grid">
                            <Terminal />
                            <ContactPanel email={portfolio.email} socials={portfolio.socials} compact />
                        </div>
                    </div>
                </div>
            </section>

            <ProjectDialog project={selectedProject} onClose={closeProject} />
        </main>
    )
}
