import { useRef, useState } from 'react'

const FULL_CHARGE = 1300

/** Hold to charge and release to ignite. A plain click, Space, Enter or assistive-tech activation also works. */
export default function Singularity({ signalsRef, onIgnite }) {
    const [charging, setCharging] = useState(false)
    const startedAt = useRef(0)
    const handledAt = useRef(-Infinity)

    function begin() {
        if (startedAt.current) return
        startedAt.current = performance.now()
        signalsRef.current.charging = true
        setCharging(true)
    }

    function cancel() {
        startedAt.current = 0
        signalsRef.current.charging = false
        setCharging(false)
    }

    function release() {
        const held = startedAt.current ? performance.now() - startedAt.current : 0
        cancel()
        handledAt.current = performance.now()
        onIgnite(Math.min(1, held / FULL_CHARGE))
    }

    // Touch browsers skip the click after a long press, so pointer release ignites and the click that may follow is ignored.
    function handleClick() {
        if (performance.now() - handledAt.current > 400) release()
    }

    return (
        <button
            type="button"
            className={`singularity${charging ? ' is-charging' : ''}`}
            onPointerDown={(event) => event.button === 0 && begin()}
            onPointerUp={() => startedAt.current && release()}
            onPointerLeave={cancel}
            onPointerCancel={cancel}
            onBlur={cancel}
            onKeyDown={(event) => event.key === ' ' && begin()}
            onContextMenu={(event) => event.preventDefault()}
            onClick={handleClick}
        >
            <span className="singularity-ring" aria-hidden="true" />
            <span className="singularity-label">{charging ? 'Release to ignite' : 'Hold to ignite'}</span>
        </button>
    )
}
