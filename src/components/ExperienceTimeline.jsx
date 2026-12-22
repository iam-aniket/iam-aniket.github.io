import { useState } from 'react'

export default function ExperienceTimeline({ experience, idPrefix = 'experience' }) {
    const [activeRoleId, setActiveRoleId] = useState(experience[0]?.id ?? null)

    if (!experience.length) return null

    return (
        <div className="experience-timeline">
            {experience.map((role, index) => {
                const isActive = role.id === activeRoleId
                const panelId = `${idPrefix}-${role.id}-panel`
                const buttonId = `${idPrefix}-${role.id}-button`

                return (
                    <article className={`experience-role${isActive ? ' is-active' : ''}`} key={role.id}>
                        <span className="experience-node" aria-hidden="true" />
                        <button
                            id={buttonId}
                            className="experience-trigger"
                            type="button"
                            aria-expanded={isActive}
                            aria-controls={panelId}
                            onClick={() => setActiveRoleId(role.id)}
                        >
                            <span className="experience-sequence">{String(index + 1).padStart(2, '0')}</span>
                            <span className="experience-identity">
                                <strong>{role.company}</strong>
                                <span>{role.title}</span>
                            </span>
                            <time>{role.period}</time>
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
