import { useState } from 'react'

const hasDetails = (role) => role.highlights?.length > 0

export default function ExperienceTimeline({ experience, idPrefix = 'experience' }) {
    const [activeRoleId, setActiveRoleId] = useState(experience.find(hasDetails)?.id ?? null)

    if (!experience.length) return null

    return (
        <div className="experience-timeline">
            {experience.map((role) => {
                const summary = (
                    <>
                        <span className="experience-identity">
                            <strong>{role.company}</strong>
                            <span>{role.title}</span>
                        </span>
                        <time>{role.period}</time>
                    </>
                )

                if (!hasDetails(role)) {
                    return (
                        <article className="experience-role" key={role.id}>
                            <div className="experience-trigger">{summary}</div>
                        </article>
                    )
                }

                const isActive = role.id === activeRoleId
                const panelId = `${idPrefix}-${role.id}-panel`
                const buttonId = `${idPrefix}-${role.id}-button`

                return (
                    <article className={`experience-role${isActive ? ' is-active' : ''}`} key={role.id}>
                        <button
                            id={buttonId}
                            className="experience-trigger"
                            type="button"
                            aria-expanded={isActive}
                            aria-controls={panelId}
                            onClick={() => setActiveRoleId(role.id)}
                        >
                            {summary}
                            <span className="experience-symbol" aria-hidden="true">{isActive ? '−' : '+'}</span>
                        </button>
                        <div
                            id={panelId}
                            className="experience-panel"
                            role="region"
                            aria-labelledby={buttonId}
                            hidden={!isActive}
                        >
                            {isActive && (
                                <ul>
                                    {role.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                                </ul>
                            )}
                        </div>
                    </article>
                )
            })}
        </div>
    )
}
