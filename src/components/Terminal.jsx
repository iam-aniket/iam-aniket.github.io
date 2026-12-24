import { useEffect, useRef, useState } from 'react'
import { portfolio } from '../data/portfolio'

const list = (items) => items.join(' · ')

const answers = {
    help: list(['about', 'skills', 'projects', 'experience', 'contact', 'ignite', 'collapse', 'clear']),
    about: portfolio.intro,
    skills: list(portfolio.skills.map((skill) => skill.title)),
    projects: list(portfolio.projects.map((project) => project.title)),
    experience: portfolio.experience.map((role) => `${role.period}  ${role.title}, ${role.company}`).join('\n'),
    contact: `${portfolio.email} (${portfolio.location})`,
    ignite: 'Shockwave released.',
    collapse: 'Returning to a single point.',
}
const effects = ['ignite', 'collapse']

export default function Terminal({ onEffect }) {
    const outputRef = useRef(null)
    const [input, setInput] = useState('')
    const [history, setHistory] = useState([{ command: '', output: 'Type “help” to see what this city knows.' }])

    useEffect(() => {
        outputRef.current.scrollTop = outputRef.current.scrollHeight
    }, [history])

    function runCommand(event) {
        event.preventDefault()
        const command = input.trim().toLowerCase()
        if (!command) return
        if (effects.includes(command)) onEffect?.(command)
        const output = Object.hasOwn(answers, command) ? answers[command] : `Unknown command: ${command}`
        setHistory((current) => command === 'clear' ? [] : [...current, { command, output }])
        setInput('')
    }

    return (
        <section className="terminal" aria-label="Interactive portfolio terminal">
            <div ref={outputRef} className="terminal-output" aria-live="polite">
                {history.map((item, index) => (
                    <p key={`${item.command}-${index}`}>
                        {item.command && <span className="terminal-command">{item.command}</span>}
                        {item.output}
                    </p>
                ))}
            </div>
            <form onSubmit={runCommand}>
                <label htmlFor="terminal-command"><span className="sr-only">Command</span><span aria-hidden="true">›</span></label>
                <input id="terminal-command" value={input} onChange={(event) => setInput(event.target.value)} autoComplete="off" autoCapitalize="none" spellCheck="false" />
            </form>
        </section>
    )
}
