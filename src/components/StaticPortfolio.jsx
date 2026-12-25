import { useState } from 'react'
import { FEATURED_PROJECT_COUNT, portfolio } from '../data/portfolio'
import ContactPanel from './ContactPanel'
import ExperienceTimeline from './ExperienceTimeline'

const hasResumeFile = !portfolio.resumeUrl.startsWith('#')

export default function StaticPortfolio({ reason }) {
    const [showAllProjects, setShowAllProjects] = useState(false)
    const hasMoreProjects = portfolio.projects.length > FEATURED_PROJECT_COUNT
    const visibleProjects = showAllProjects
        ? portfolio.projects
        : portfolio.projects.slice(0, FEATURED_PROJECT_COUNT)

    return (
        <main className="static-portfolio" id="main-content">
            {reason && <p className="mode-notice" role="status">{reason}</p>}
            <section className="static-hero" aria-labelledby="static-title">
                <h1 id="static-title">{portfolio.name} <em>{portfolio.role}</em></h1>
                <p className="lede">{portfolio.intro}</p>
                <div className="action-row">
                    <a className="primary-action" href={`mailto:${portfolio.email}`}>Start a conversation</a>
                    <a className="secondary-action" href={portfolio.resumeUrl}>{hasResumeFile ? 'Résumé' : 'See experience'}</a>
                </div>
            </section>

            <section className="static-section" aria-labelledby="static-projects">
                <h2 id="static-projects">Projects</h2>
                <div id="static-project-list">
                    {visibleProjects.map((project) => (
                        <article className="static-project" key={project.id}>
                            <div>
                                <h3>{project.title}</h3>
                                <p className="lede">{project.summary}</p>
                                <p className="metric">{project.standout}</p>
                                <div className="action-row">
                                    {project.liveUrl && <a className="primary-action" href={project.liveUrl} target="_blank" rel="noreferrer" aria-label={`${project.liveLabel}: ${project.title}, opens in a new tab`}>{project.liveLabel} <span aria-hidden="true">↗</span></a>}
                                    <a className="secondary-action" href={project.repo} target="_blank" rel="noreferrer" aria-label={`View ${project.title} on GitHub, opens in a new tab`}>View on GitHub <span aria-hidden="true">↗</span></a>
                                </div>
                            </div>
                            <div>
                                <dl className="project-facts">
                                    <div><dt>Role</dt><dd>{project.role}</dd></div>
                                    <div><dt>Architecture</dt><dd>{project.architecture}</dd></div>
                                </dl>
                                <ul className="tag-list" aria-label="Technologies">{project.stack.map((tool) => <li key={tool}>{tool}</li>)}</ul>
                            </div>
                        </article>
                    ))}
                </div>
                {hasMoreProjects && (
                    <button
                        className="secondary-action"
                        type="button"
                        aria-expanded={showAllProjects}
                        aria-controls="static-project-list"
                        onClick={() => setShowAllProjects((current) => !current)}
                    >
                        {showAllProjects ? 'Show fewer projects' : `Show all ${portfolio.projects.length} projects`}
                    </button>
                )}
            </section>

            <section className="static-section" aria-labelledby="static-skills">
                <h2 id="static-skills">Systems I work in</h2>
                <div className="static-skills">
                    {portfolio.skills.map((skill) => (
                        <article className="skill" key={skill.id} style={{ '--tint': skill.color }}>
                            <h3>{skill.title}</h3>
                            <p>{skill.description}</p>
                            <ul className="tag-list">{skill.tools.map((tool) => <li key={tool}>{tool}</li>)}</ul>
                        </article>
                    ))}
                </div>
            </section>

            <section className="static-section" id="resume" aria-labelledby="static-experience">
                <h2 id="static-experience">Experience</h2>
                <ExperienceTimeline experience={portfolio.experience} idPrefix="static-experience" />
            </section>

            <section className="static-section static-contact" aria-labelledby="static-contact">
                <div>
                    <h2 id="static-contact">Let’s build <em>what’s next.</em></h2>
                    <p className="lede">{portfolio.location}</p>
                </div>
                <ContactPanel email={portfolio.email} socials={portfolio.socials} />
            </section>
        </main>
    )
}
