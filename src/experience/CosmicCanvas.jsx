import { useEffect, useRef } from 'react'
import { portfolio } from '../data/portfolio'
import { createUniverse } from './universe'

export default function CosmicCanvas({ quality, signalsRef, onFailure }) {
    const containerRef = useRef(null)

    useEffect(() => {
        try {
            const universe = createUniverse({
                container: containerRef.current,
                quality,
                signals: signalsRef.current,
                name: portfolio.name,
                skillColors: portfolio.skills.map((skill) => skill.color),
                onFailure,
            })
            return () => universe.dispose()
        } catch (error) {
            console.error('The particle experience could not start.', error)
            onFailure()
            return undefined
        }
    }, [quality, signalsRef, onFailure])

    return <div ref={containerRef} className="cosmic-canvas" aria-hidden="true" />
}
