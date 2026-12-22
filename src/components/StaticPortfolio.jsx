import { useState } from 'react'
import { FEATURED_PROJECT_COUNT, portfolio } from '../data/portfolio'
import ContactPanel from './ContactPanel'
import ExperienceTimeline from './ExperienceTimeline'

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
                <p className="section-kicker">{portfolio.eyebrow}</p>
                <h1 id="static-title">{portfolio.name}<br /><em>// {portfolio.role}</em></h1>
                <p className="static-lede">{portfolio.intro}</p>
                <div className="hero-actions">
                    <a className="primary-action" href={`mailto:${portfolio.email}`}>Start a conversation ↗</a>
                    <a className="secondary-action" href={portfolio.resumeUrl}>Résumé ↓</a>
                </div>
            </section>

            <section className="static-section" aria-labelledby="static-skills">
                <div className="static-section-heading"><p className="section-kicker">02 · Capabilities</p><h2 id="static-skills">Systems I work in</h2></div>
                <div className="static-card-grid">
                    {portfolio.skills.map((skill) => (
                        <article className="static-card" key={skill.id}>
                            <span>{skill.index}</span><h3>{skill.title}</h3><p>{skill.description}</p>
                            <ul className="tag-list">{skill.tools.map((tool) => <li key={tool}>{tool}</li>)}</ul>
                        </article>
                    ))}
                </div>
            </section>

            <section className="static-section" aria-labelledby="static-projects">
                <div className="static-section-heading"><p className="section-kicker">03 · Evolution</p><h2 id="static-projects">Evolved systems</h2></div>
                <div className="static-projects" id="static-project-list">
                    {visibleProjects.map((project, index) => (
                        <article className={`static-project${index >= FEATURED_PROJECT_COUNT ? ' project-reveal' : ''}`} key={project.id}>
                            <div><span>{String(index + 1).padStart(2, '0')} / {project.stage}</span><h3>{project.title}</h3><p>{project.summary}</p></div>
                            <dl><div><dt>Role</dt><dd>{project.role}</dd></div><div><dt>Outcome</dt><dd>{project.metric}</dd></div><div><dt>Architecture</dt><dd>{project.architecture}</dd></div></dl>
                            <ul className="tag-list">{project.stack.map((tool) => <li key={tool}>{tool}</li>)}</ul>
                            <div className="static-project-actions">
                                {project.liveUrl && <a className="primary-action" href={project.liveUrl} target="_blank" rel="noreferrer" aria-label={`Open ${project.title} live demo in a new tab`}>Live demo ↗</a>}
                                <a className={project.liveUrl ? 'secondary-action' : 'primary-action'} href={project.repo} target="_blank" rel="noreferrer" aria-label={`Open ${project.title} repository in a new tab`}>Inspect repository ↗</a>
                            </div>
                        </article>
                    ))}
                    {hasMoreProjects && (
                        <button
                            className="projects-toggle projects-toggle--static"
                            type="button"
                            aria-expanded={showAllProjects}
                            aria-controls="static-project-list"
                            onClick={() => setShowAllProjects((current) => !current)}
                        >
                            <span>{showAllProjects ? 'Show less' : `View all ${portfolio.projects.length} projects`}</span>
                            <span aria-hidden="true">{showAllProjects ? '−' : '+'}</span>
                        </button>
                    )}
                </div>
            </section>

            <section className="static-section" id="resume" aria-labelledby="static-experience">
                <div className="static-section-heading"><p className="section-kicker">04 · Civilization</p><h2 id="static-experience">Professional evolution</h2></div>
                <ExperienceTimeline experience={portfolio.experience} idPrefix="static-experience" />
            </section>

            <section className="static-section static-contact" aria-labelledby="static-contact">
                <div className="static-section-heading"><p className="section-kicker">05 · Open channel</p><h2 id="static-contact">Let’s build what’s next.</h2><p>{portfolio.location} · {portfolio.email}</p></div>
                <ContactPanel email={portfolio.email} socials={portfolio.socials} />
            </section>
        </main>
    )
}
