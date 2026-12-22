import { useState } from 'react'

const commands = {
    help: 'Available: about · skills · projects · resume · contact · clear',
    about: 'Software engineer turning uncertain ideas into observable, humane systems.',
    skills: 'React / Systems · Cloud / DevOps · Python / AI',
    projects: 'Atlas Intelligence · Pulse Platform · Lumen Studio',
    resume: 'Use the Download résumé control beside this terminal.',
    contact: 'hello@example.com — channel open.',
}

export default function Terminal() {
    const [input, setInput] = useState('')
    const [history, setHistory] = useState([{ command: 'system', output: 'Civilization online. Type “help”.' }])

    function runCommand(event) {
        event.preventDefault()
        const command = input.trim().toLowerCase()
        if (!command) return
        setHistory((current) => command === 'clear' ? [] : [...current, { command, output: commands[command] || `Unknown command: ${command}` }])
        setInput('')
    }

    return (
        <div className="terminal" aria-label="Interactive portfolio terminal">
            <div className="terminal-bar"><span /><span /><span /><b>civilization://portfolio</b></div>
            <div className="terminal-output" aria-live="polite">
                {history.map((item, index) => (
                    <p key={`${item.command}-${index}`}><span>visitor@future:~$ {item.command}</span><br />{item.output}</p>
                ))}
            </div>
            <form onSubmit={runCommand}>
                <label htmlFor="terminal-command">visitor@future:~$</label>
                <input id="terminal-command" value={input} onChange={(event) => setInput(event.target.value)} autoComplete="off" spellCheck="false" />
            </form>
        </div>
    )
}
