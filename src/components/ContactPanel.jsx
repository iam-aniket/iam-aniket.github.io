import { useState } from 'react'
import SocialLinks from './SocialLinks'

export default function ContactPanel({ email, socials = [], compact = false }) {
    const [copied, setCopied] = useState(false)

    function submitMessage(event) {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        const subject = encodeURIComponent(`Portfolio inquiry from ${form.get('name')}`)
        const body = encodeURIComponent(`${form.get('message')}\n\nFrom: ${form.get('name')} <${form.get('email')}>`)
        window.location.href = `mailto:${email}?subject=${subject}&body=${body}`
    }

    async function copyEmail() {
        await navigator.clipboard.writeText(email)
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1800)
    }

    return (
        <div className={`contact-panel ${compact ? 'contact-panel--compact' : ''}`}>
            <form onSubmit={submitMessage}>
                <label>
                    <span>Name</span>
                    <input name="name" autoComplete="name" required placeholder="Ada Lovelace" />
                </label>
                <label>
                    <span>Email</span>
                    <input name="email" type="email" autoComplete="email" required placeholder="ada@example.com" />
                </label>
                <label className="field-wide">
                    <span>Transmission</span>
                    <textarea name="message" required minLength="10" rows="4" placeholder="Tell me what you are building…" />
                </label>
                <button className="primary-action field-wide" type="submit">Send transmission <span aria-hidden="true">↗</span></button>
            </form>
            <button className="text-action" type="button" onClick={copyEmail}>
                {copied ? 'Email copied' : `Copy ${email}`}
            </button>
            {socials.length > 0 && (
                <div className="contact-socials">
                    <span>Connect elsewhere</span>
                    <SocialLinks socials={socials} />
                </div>
            )}
            <span className="sr-only" aria-live="polite">{copied ? 'Email address copied to clipboard.' : ''}</span>
        </div>
    )
}
