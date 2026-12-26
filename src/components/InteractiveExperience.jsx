import { useCallback, useEffect, useRef, useState } from 'react'
import CosmicCanvas from '../experience/CosmicCanvas'
import { createSignals, HIGHLIGHT_ALL, HIGHLIGHT_NONE } from '../experience/signals'
import { useCosmicTimeline } from '../hooks/useCosmicTimeline'
import { chapters, FEATURED_PROJECT_COUNT, portfolio } from '../data/portfolio'
import ContactPanel from './ContactPanel'
import ExperienceTimeline from './ExperienceTimeline'
import ProjectDialog from './ProjectDialog'
import Singularity from './Singularity'
import Terminal from './Terminal'

const ORGANISMS = ['cell', 'colony', 'organism']
const COLLAPSE_DURATION = 2600

// Evolution runs from the simplest project to the most complex; the data lists the strongest first.
const evolution = portfolio.projects.slice(0, FEATURED_PROJECT_COUNT).reverse()
const furtherProjects = portfolio.projects.slice(FEATURED_PROJECT_COUNT)
const roleWords = portfolio.role.split(' ')
const roleStart = roleWords.slice(0, -1).join(' ')
const roleEnd = roleWords.at(-1)
const organismFor = (index) => ORGANISMS[Math.max(0, ORGANISMS.length - evolution.length) + index] ?? ORGANISMS.at(-1)

function ProjectActions({ project, onInspect }) {
    const link = project.liveUrl
        ? { href: project.liveUrl, text: project.liveLabel }
        : { href: project.repo, text: 'View on GitHub' }

    return (
        <div className="action-row">
            <button className="primary-action" type="button" onClick={() => onInspect(project)} aria-label={`Read more about ${project.title}`}>Read more</button>
            <a className="secondary-action" href={link.href} target="_blank" rel="noreferrer" aria-label={`${link.text}: ${project.title}, opens in a new tab`}>{link.text} <span aria-hidden="true">↗</span></a>
        </div>
    )
}

export default function InteractiveExperience({ quality, paused, onFailure }) {
    const rootRef = useRef(null)
    const bangRef = useRef(null)
    const signalsRef = useRef(null)
    if (signalsRef.current === null) signalsRef.current = createSignals()

    const [activeChapter, setActiveChapter] = useState(0)
    const [selectedProject, setSelectedProject] = useState(null)
    const [showFurther, setShowFurther] = useState(false)
    const [collapsing, setCollapsing] = useState(false)
    const closeProject = useCallback(() => setSelectedProject(null), [])
    useCosmicTimeline(rootRef, signalsRef, setActiveChapter)

    useEffect(() => {
        signalsRef.current.paused = paused
    }, [paused])

    function highlight(group) {
        signalsRef.current.highlight = group
    }

    function ignite(charge) {
        signalsRef.current.shock = { form: 'disk', power: 0.7 + charge * 0.9 }
        signalsRef.current.ignitedAt = performance.now()
        bangRef.current.scrollIntoView()
    }

    function collapse() {
        signalsRef.current.collapse = true
        setCollapsing(true)
        window.setTimeout(() => {
            signalsRef.current.collapse = false
            setCollapsing(false)
        }, COLLAPSE_DURATION)
    }

    function runEffect(effect) {
        if (effect === 'collapse') collapse()
        else signalsRef.current.shock = { form: 'city', power: 0.7 }
    }

    // On narrow screens the skills are a swipeable row and the galaxies follow it.
    function followSkills(event) {
        const { scrollLeft, scrollWidth, clientWidth } = event.currentTarget
        const range = scrollWidth - clientWidth
        const position = range > 0 ? (scrollLeft / range) * (portfolio.skills.length - 1) : 0
        signalsRef.current.focus = position
        highlight(Math.round(position))
    }

    return (
        <main ref={rootRef} id="main-content" className="journey">
            <CosmicCanvas quality={quality} signalsRef={signalsRef} onFailure={onFailure} />

            <nav className="rail" aria-label="Sections">
                <ol>
                    {chapters.map((chapter, index) => (
                        <li key={chapter.id} className={index === activeChapter ? 'is-active' : index < activeChapter ? 'is-past' : ''}>
                            <a href={`#${chapter.id}`} aria-current={index === activeChapter ? 'step' : undefined}>
                                <span className="rail-label">{chapter.label}</span>
                                <span className="rail-track" aria-hidden="true" />
                            </a>
                        </li>
                    ))}
                </ol>
            </nav>

            <section id="origin" data-era="0" data-form="disk" className="era era--origin" aria-labelledby="origin-title">
                <div className="stage">
                    <div className="origin-copy" data-origin-copy>
                        <h1 id="origin-title">Everything begins with a <em>single point.</em></h1>
                        <p>Scroll is time. Curiosity is the catalyst.</p>
                    </div>
                    <div className="origin-control" data-origin-copy>
                        <Singularity signalsRef={signalsRef} onIgnite={ignite} />
                    </div>
                </div>
            </section>

            <section ref={bangRef} id="bang" data-era="1" className="era" aria-labelledby="bang-title">
                <div className="scene" data-form="binary" data-scene>
                    <div className="stage">
                        <div className="bang-copy">
                            <h2 id="bang-title" data-ignite>Hello, <em>world.</em></h2>
                            <p data-reveal>The first light of any universe, and the first line of any engineer.</p>
                        </div>
                    </div>
                </div>
                <div className="scene" data-form="horizon" data-scene>
                    <div className="stage">
                        <div className="bang-copy">
                            <h2 data-ignite><span className="sr-only">{portfolio.name}, </span>{roleStart} <em>{roleEnd}</em></h2>
                            <p data-reveal>{portfolio.intro}</p>
                        </div>
                    </div>
                </div>
            </section>

            <section id="skills" data-era="2" data-form="galaxies" data-scene className="era era--skills" aria-labelledby="skills-title">
                <div className="stage">
                    <div data-reveal>
                        <p className="section-label">My expertise</p>
                        <h2 id="skills-title">Cosmic dust becomes <em>capability.</em></h2>
                    </div>
                    <div className="skill-row" onScroll={followSkills}>
                        {portfolio.skills.map((skill, index) => (
                            <article
                                key={skill.id}
                                className="skill"
                                style={{ '--tint': skill.color }}
                                onPointerEnter={() => highlight(index)}
                                onPointerLeave={() => highlight(HIGHLIGHT_NONE)}
                                data-reveal
                            >
                                <h3>{skill.title}</h3>
                                <p>{skill.description}</p>
                                <ul className="tag-list">{skill.tools.map((tool) => <li key={tool}>{tool}</li>)}</ul>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            <section id="projects" data-era="3" className="era" aria-labelledby="projects-title">
                <div className="scene" data-form="helix" data-scene>
                    <div className="stage">
                        <div className="scene-copy">
                            <div data-reveal>
                                <p className="section-label">My projects</p>
                                <h2 id="projects-title">Ideas evolve into <em>systems.</em></h2>
                            </div>
                            <p className="lede" data-reveal>{portfolio.projectsIntro}</p>
                        </div>
                    </div>
                </div>

                {evolution.map((project, index) => (
                    <article key={project.id} className="scene" data-form={organismFor(index)} data-scene aria-labelledby={`project-${project.id}`}>
                        <div className="stage">
                            <div
                                className="scene-copy"
                                onPointerEnter={() => highlight(HIGHLIGHT_ALL)}
                                onPointerLeave={() => highlight(HIGHLIGHT_NONE)}
                                onFocus={() => highlight(HIGHLIGHT_ALL)}
                                onBlur={() => highlight(HIGHLIGHT_NONE)}
                            >
                                <p className="label" data-reveal>{project.stage}</p>
                                <h3 id={`project-${project.id}`} data-reveal>{project.title}</h3>
                                <p className="lede" data-reveal>{project.summary}</p>
                                <p className="metric" data-reveal>{project.standout}</p>
                                <div data-reveal><ProjectActions project={project} onInspect={setSelectedProject} /></div>
                            </div>
                        </div>
                    </article>
                ))}

                {furtherProjects.length > 0 && (
                    <div className="further">
                        <button
                            className="secondary-action"
                            type="button"
                            aria-expanded={showFurther}
                            aria-controls="further-projects"
                            onClick={() => setShowFurther((current) => !current)}
                        >
                            {showFurther ? 'Show fewer projects' : `Show ${furtherProjects.length} more`}
                        </button>
                        <div id="further-projects" hidden={!showFurther}>
                            {furtherProjects.map((project) => (
                                <article key={project.id} className="further-project">
                                    <div><h3>{project.title}</h3><p>{project.summary}</p></div>
                                    <ProjectActions project={project} onInspect={setSelectedProject} />
                                </article>
                            ))}
                        </div>
                    </div>
                )}
            </section>

            <section id="contact" data-era="4" data-form="city" className={`era era--contact${collapsing ? ' is-collapsing' : ''}`} aria-labelledby="contact-title">
                <div className="skyline-copy" data-scene>
                    <div data-reveal>
                        <p className="section-label">My experience</p>
                        <h2 id="contact-title">Experience becomes <em>perspective.</em></h2>
                    </div>
                    <p className="lede" data-reveal>Every light is a decision someone made. These are the places I made mine.</p>
                </div>
                <div className="panel" data-scene>
                    <div data-reveal><ExperienceTimeline experience={portfolio.experience} idPrefix="interactive-experience" /></div>
                </div>
                <div className="panel panel--contact" data-scene>
                    <div className="panel-heading" data-reveal>
                        <div>
                            <p className="section-label">Contact me</p>
                            <h2>Build the <em>next one.</em></h2>
                        </div>
                        <p className="lede">Send a message and the city folds back into a single point, ready to begin again.</p>
                    </div>
                    <div className="contact-grid" data-reveal>
                        <ContactPanel email={portfolio.email} socials={portfolio.socials} onSend={collapse} />
                        <Terminal onEffect={runEffect} />
                    </div>
                </div>
            </section>

            <ProjectDialog project={selectedProject} onClose={closeProject} />
        </main>
    )
}
