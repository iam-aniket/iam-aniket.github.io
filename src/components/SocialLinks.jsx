function SocialIcon({ id }) {
    if (id === 'github') {
        return (
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M12 .7a11.5 11.5 0 0 0-3.64 22.4c.58.1.79-.25.79-.56v-2.24c-3.22.7-3.9-1.37-3.9-1.37-.52-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.71.08-.71 1.17.08 1.78 1.2 1.78 1.2 1.04 1.77 2.72 1.26 3.38.96.1-.75.4-1.26.74-1.55-2.57-.29-5.27-1.29-5.27-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.47.11-3.05 0 0 .97-.31 3.16 1.18a10.98 10.98 0 0 1 5.76 0c2.2-1.5 3.16-1.18 3.16-1.18.63 1.58.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.4-2.7 5.38-5.28 5.67.42.36.79 1.07.79 2.16v3.2c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .7Z" />
            </svg>
        )
    }

    return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M5.37 7.97H1.62V22h3.75V7.97ZM3.5 2A2.18 2.18 0 1 0 3.5 6.36 2.18 2.18 0 0 0 3.5 2Zm9.27 5.97H9.18V22h3.75v-6.94c0-1.83.35-3.61 2.63-3.61 2.24 0 2.27 2.1 2.27 3.73V22h3.75v-7.69c0-3.78-.82-6.69-5.24-6.69-2.12 0-3.54 1.16-4.12 2.26h-.05V7.97h-3.59" />
        </svg>
    )
}

export default function SocialLinks({ socials, compact = false }) {
    return (
        <nav className={`social-links${compact ? ' social-links--compact' : ''}`} aria-label="Professional profiles">
            {socials.map((social) => (
                <a
                    key={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${social.label} profile in a new tab`}
                >
                    <SocialIcon id={social.id} />
                    <span>{social.label}</span>
                    <span className="social-external" aria-hidden="true">↗</span>
                </a>
            ))}
        </nav>
    )
}
