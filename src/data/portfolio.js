export const FEATURED_PROJECT_COUNT = 3

export const portfolio = {
    name: 'Aniket',
    role: 'Software Engineer',
    // Shown in search results and link previews.
    description:
        'Portfolio of Aniket, a Software Engineer 2 at Microsoft in Bengaluru. See his Android, Mac and blockchain projects, experience and contact details.',
    intro:
        'I’m a Software Engineer 2 at Microsoft in Bengaluru. In my own time I build apps that keep your data on your own device.',
    email: 'aniketgray@gmail.com',
    location: 'Bengaluru, India',
    // Point this at a PDF in /public to turn the "See experience" button into a résumé link.
    resumeUrl: '#resume',
    socials: [
        { id: 'github', label: 'GitHub', href: 'https://github.com/iam-aniket' },
        { id: 'linkedin', label: 'LinkedIn', href: 'https://in.linkedin.com/in/aniketaniket' },
    ],
    skills: [
        {
            id: 'android',
            title: 'Android',
            description: 'Apps in Kotlin and Jetpack Compose that work offline and stay easy to test.',
            tools: ['Kotlin', 'Jetpack Compose', 'Coroutines', 'Room', 'Hilt'],
            color: '#9d7bff',
        },
        {
            id: 'web',
            title: 'Web',
            description: 'Responsive React interfaces and interactive 3D, including this site.',
            tools: ['React', 'JavaScript', 'TypeScript', 'Three.js', 'Tailwind CSS'],
            color: '#6d5dfc',
        },
        {
            id: 'cloud',
            title: 'Cloud and Python',
            description: 'Google Cloud certified, with Python tools for exploring logs and data.',
            tools: ['Google Cloud', 'Python', 'Flask', 'Docker', 'Splunk'],
            color: '#41d9ff',
        },
    ],
    projectsIntro: 'From one smart contract in 2021 to apps with many working parts.',
    // Strongest first. The interactive view shows the featured ones in reverse, from simplest to most complex.
    projects: [
        {
            id: 'coinforge',
            stage: 'Complex organism · 2026',
            title: 'CoinForge',
            summary: 'An Android app for tracking a crypto portfolio with live prices, clear analytics and full offline use.',
            role: 'Solo project',
            stack: ['Kotlin', 'Jetpack Compose', 'Room', 'SQLCipher', 'Hilt'],
            standout: 'No account and no cloud: holdings stay encrypted on the phone',
            architecture: 'CoinGecko prices → repositories → encrypted database → use cases → Compose interface, split into 12 modules',
            repo: 'https://github.com/iam-aniket/CoinForge',
        },
        {
            id: 'shotnamer',
            stage: 'Colony of cells · 2026',
            title: 'ShotNamer',
            summary: 'A Mac menu-bar app that reads each new screenshot and gives it a meaningful name, entirely on the device.',
            role: 'Solo project',
            stack: ['Swift', 'Vision OCR', 'Foundation Models', 'XPC'],
            standout: 'Idles at about 17 MB of memory, with no polling',
            architecture: 'Folder watcher → on-demand helper that reads the text → naming rules or Apple’s on-device model → safe, undoable rename',
            repo: 'https://github.com/iam-aniket/ShotNamer',
            liveUrl: 'https://github.com/iam-aniket/ShotNamer/releases/latest',
            liveLabel: 'Download for Mac',
        },
        {
            id: 'ico',
            stage: 'First cell · 2021',
            title: 'ICO Blockchain App',
            summary: 'An Ethereum token and the smart contract that sells it during a one-week launch.',
            role: 'Learning project',
            stack: ['Solidity', 'Ethereum', 'JavaScript'],
            standout: 'Investment limits, a funding cap and an emergency stop, all enforced by the contract',
            architecture: 'Token contract → sale contract that checks time and limits → deposit wallet',
            repo: 'https://github.com/iam-aniket/Initial-Coin-Offering-Blockchain-dApp',
        },
    ],
    // A role without highlights is shown as a plain row.
    experience: [
        {
            id: 'microsoft',
            period: 'May 2026 – Present',
            title: 'Software Engineer 2',
            company: 'Microsoft',
            highlights: [
                'Own crashes and freezes (ANRs) in Microsoft Teams for Android, from triage to root cause to fix.',
                'Defined and built the App Responsiveness Index, one shared score for how smooth the app feels.',
                'Brought automated memory leak detection and fixes into the CI/CD pipeline, so leaks are caught before release.',
            ],
        },
        {
            id: 'wells-fargo',
            period: 'Jul 2022 – May 2026',
            title: 'Software Engineer',
            company: 'Wells Fargo',
            highlights: [
                'Built the Vantage Android app from scratch in Kotlin and Jetpack Compose.',
                'Connected it to backend services with Retrofit and Moshi, using coroutines to keep it responsive.',
                'Structured the code with MVVM and Hilt so it stayed modular and easy to test.',
                'Added local caching with Room and push notifications with Firebase.',
            ],
        },
        {
            id: 'wells-fargo-intern',
            period: 'Jan 2022 – Jul 2022',
            title: 'Intern Analyst',
            company: 'Wells Fargo',
            highlights: [
                'Built a Python and Flask web app for managing and visualising Splunk logs.',
                'Pulled the data through the Splunk REST API and charted it with Matplotlib, Plotly and Seaborn.',
            ],
        },
    ],
}

export const chapters = [
    { id: 'origin', label: 'Singularity' },
    { id: 'bang', label: 'Big Bang' },
    { id: 'skills', label: 'Cosmic Dust' },
    { id: 'projects', label: 'Evolution' },
    { id: 'contact', label: 'Civilization' },
]
