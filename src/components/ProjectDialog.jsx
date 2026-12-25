import { useEffect, useRef } from 'react'

export default function ProjectDialog({ project, onClose }) {
    const dialogRef = useRef(null)

    useEffect(() => {
        if (!project) return undefined
        const dialog = dialogRef.current
        dialog.showModal()
        const handleCancel = () => onClose()
        dialog.addEventListener('cancel', handleCancel)
        return () => dialog.removeEventListener('cancel', handleCancel)
    }, [project, onClose])

    if (!project) return null

    return (
        <dialog ref={dialogRef} className="project-dialog" onClose={onClose}>
            <div className="dialog-topline">
                <span>{project.stage}</span>
                <button type="button" className="dialog-close" onClick={() => dialogRef.current.close()} aria-label="Close project details"><span aria-hidden="true">×</span></button>
            </div>
            <h2>{project.title}</h2>
            <p className="dialog-lede">{project.summary}</p>
            <div className="action-row">
                {project.liveUrl && <a className="primary-action" href={project.liveUrl} target="_blank" rel="noreferrer" aria-label={`${project.liveLabel}: ${project.title}, opens in a new tab`}>{project.liveLabel} <span aria-hidden="true">↗</span></a>}
                <a className={project.liveUrl ? 'secondary-action' : 'primary-action'} href={project.repo} target="_blank" rel="noreferrer" aria-label={`View ${project.title} on GitHub, opens in a new tab`}>View on GitHub <span aria-hidden="true">↗</span></a>
            </div>
            <dl className="project-facts">
                <div><dt>Role</dt><dd>{project.role}</dd></div>
                <div><dt>Stands out</dt><dd>{project.standout}</dd></div>
                <div><dt>Architecture</dt><dd>{project.architecture}</dd></div>
            </dl>
            <ul className="tag-list" aria-label="Technologies">
                {project.stack.map((item) => <li key={item}>{item}</li>)}
            </ul>
        </dialog>
    )
}
