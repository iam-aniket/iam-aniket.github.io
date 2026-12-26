import { useLayoutEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(ScrollTrigger, SplitText)

const SCROLL_KEY = 'portfolio:scroll'
const MORPH_DISTANCE = 0.85
const ARRIVAL_LEAD = 0.04
const SHOCK_COOLDOWN = 2600

const lastIndexBefore = (offset, entries) => Math.max(0, entries.findLastIndex(({ top }) => top <= offset))

/** The page is lazy-loaded, so the browser cannot restore the position or hash by itself. */
function restoreScroll() {
    const saved = Number(sessionStorage.getItem(SCROLL_KEY))
    sessionStorage.removeItem(SCROLL_KEY)
    const [navigation] = performance.getEntriesByType('navigation')
    if (navigation?.type === 'reload' && saved > 0) {
        window.scrollTo({ top: saved, behavior: 'instant' })
        return
    }
    const linked = window.location.hash.length > 1 && document.getElementById(window.location.hash.slice(1))
    if (linked) linked.scrollIntoView({ behavior: 'instant' })
}

/**
 * Drives the particle forms and the page reveals from scroll.
 * Elements with `data-form` mark where a form is complete. It then turns with the scroll until the next one starts to gather.
 */
export function useCosmicTimeline(rootRef, signalsRef, onChapterChange) {
    useLayoutEffect(() => {
        const root = rootRef.current
        if (!root) return undefined

        let forms = []
        let chapters = []
        let activeChapter = -1
        let previousMix = 0

        const measure = () => {
            const read = (selector, describe) => [...root.querySelectorAll(selector)]
                .map((element) => ({ ...describe(element), top: element.getBoundingClientRect().top + window.scrollY }))
            forms = read('[data-form]', (element) => ({ form: element.dataset.form }))
            chapters = read('[data-era]', (element) => ({ height: element.offsetHeight }))
        }

        const update = (scroll, scrollSpeed = 0) => {
            const signals = signalsRef.current
            const viewport = window.innerHeight
            const index = lastIndexBefore(scroll + viewport * ARRIVAL_LEAD, forms)
            const current = forms[index]
            const next = forms[index + 1] ?? current

            let mix = 0
            if (next !== current) {
                const end = next.top - viewport * ARRIVAL_LEAD
                const start = Math.max(current.top + (next.top - current.top) * 0.12, end - viewport * MORPH_DISTANCE)
                mix = gsap.utils.clamp(0, 1, (scroll - start) / (end - start))
            }

            const now = performance.now()
            const isIgniting = current.form === 'disk' && mix > 0.05 && previousMix <= 0.05
            if (isIgniting && signals.from === 'disk' && now - signals.ignitedAt > SHOCK_COOLDOWN) {
                signals.shock = { form: 'disk', power: 0.8 }
                signals.ignitedAt = now
            }
            previousMix = current.form === 'disk' ? mix : 1

            signals.from = current.form
            signals.to = next.form
            signals.mix = mix
            signals.fromTravel = (scroll - current.top) / viewport
            signals.toTravel = (scroll - next.top) / viewport
            signals.scrollSpeed = scrollSpeed / 4000

            const chapter = lastIndexBefore(scroll + viewport / 2, chapters)
            const { top, height } = chapters[chapter]
            const travelled = (scroll + viewport / 2 - top) / height
            root.style.setProperty('--era-progress', gsap.utils.clamp(0, 1, travelled).toFixed(3))
            if (chapter !== activeChapter) {
                activeChapter = chapter
                onChapterChange(chapter)
            }
        }

        const refresh = () => {
            measure()
            update(window.scrollY)
        }

        // ScrollTrigger can report an update as soon as it is created, so positions must be known first.
        measure()
        restoreScroll()

        const context = gsap.context(() => {
            ScrollTrigger.create({
                trigger: root,
                start: 'top top',
                end: 'bottom bottom',
                onRefresh: refresh,
                onUpdate: (self) => update(self.scroll(), self.getVelocity()),
            })

            gsap.fromTo('[data-origin-copy]', { autoAlpha: 1, y: 0 }, {
                autoAlpha: 0,
                y: -48,
                ease: 'none',
                scrollTrigger: {
                    trigger: '#origin',
                    start: () => `top+=${window.innerHeight * 0.06} top`,
                    end: () => `top+=${window.innerHeight * 0.4} top`,
                    scrub: true,
                    invalidateOnRefresh: true,
                },
            })

            // Letters light up one by one, like stars coming out.
            gsap.utils.toArray('[data-ignite]').forEach((heading) => {
                const { chars } = SplitText.create(heading, { type: 'words,chars' })
                const visible = chars.filter((character) => !character.closest('.sr-only'))
                gsap.fromTo(visible, { opacity: 0, filter: 'blur(14px)' }, {
                    opacity: 1,
                    filter: 'blur(0px)',
                    ease: 'power1.out',
                    stagger: { each: 0.09, from: 'random' },
                    scrollTrigger: { trigger: heading.closest('[data-scene]'), start: 'top 55%', end: 'top 4%', scrub: 0.25 },
                })
            })

            gsap.utils.toArray('[data-scene]').forEach((scene) => {
                gsap.fromTo(scene.querySelectorAll('[data-reveal]'), { opacity: 0, y: 44 }, {
                    opacity: 1,
                    y: 0,
                    stagger: 0.1,
                    ease: 'power2.out',
                    scrollTrigger: { trigger: scene, start: 'top 60%', end: 'top 6%', scrub: 0.25 },
                })

                const stage = scene.querySelector('.stage')
                if (!stage) return
                gsap.fromTo(stage, { opacity: 1 }, {
                    opacity: 0,
                    ease: 'none',
                    immediateRender: false,
                    scrollTrigger: { trigger: scene, start: 'bottom 97%', end: 'bottom 68%', scrub: true },
                })
            })
        }, root)

        update(window.scrollY)
        const frame = requestAnimationFrame(() => ScrollTrigger.refresh())

        // Opening a panel changes section heights without resizing the window.
        const resizeObserver = new ResizeObserver(refresh)
        resizeObserver.observe(root)
        const rememberScroll = () => sessionStorage.setItem(SCROLL_KEY, String(Math.round(window.scrollY)))
        window.addEventListener('pagehide', rememberScroll)

        // Tabbing into a scene that is still fading in would focus something the visitor cannot see yet.
        const showFocusedScene = ({ target }) => {
            const scene = target.closest('[data-scene]')
            if (!scene?.querySelector('.stage') || !target.matches(':focus-visible')) return
            const { top, bottom } = scene.getBoundingClientRect()
            if (top > 1 || bottom < window.innerHeight * 0.9) scene.scrollIntoView()
        }
        root.addEventListener('focusin', showFocusedScene)

        return () => {
            cancelAnimationFrame(frame)
            resizeObserver.disconnect()
            window.removeEventListener('pagehide', rememberScroll)
            root.removeEventListener('focusin', showFocusedScene)
            context.revert()
        }
    }, [rootRef, signalsRef, onChapterChange])
}
