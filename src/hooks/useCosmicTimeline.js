import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function useCosmicTimeline(rootRef, onChapterChange) {
    const timelineRef = useRef(0)
    const activeRef = useRef(-1)

    useLayoutEffect(() => {
        if (!rootRef.current) return undefined

        const context = gsap.context(() => {
            const chapters = gsap.utils.toArray('[data-era]', rootRef.current)
            const origin = rootRef.current.querySelector('#origin')
            const singularity = rootRef.current.querySelector('.singularity')
            const trigger = ScrollTrigger.create({
                trigger: rootRef.current,
                start: 'top top',
                end: 'bottom bottom',
                scrub: 0.65,
                onUpdate: (self) => {
                    timelineRef.current = self.progress * 4
                    const nextChapter = Math.min(4, Math.round(timelineRef.current))
                    if (nextChapter !== activeRef.current) {
                        activeRef.current = nextChapter
                        onChapterChange(nextChapter)
                    }
                },
            })

            if (origin && singularity) {
                gsap.fromTo(
                    singularity,
                    { autoAlpha: 1 },
                    {
                        autoAlpha: 0,
                        ease: 'none',
                        scrollTrigger: {
                            trigger: origin,
                            start: () => `top+=${window.innerHeight * 0.04} top`,
                            end: () => `top+=${window.innerHeight * 0.18} top`,
                            scrub: true,
                            invalidateOnRefresh: true,
                        },
                    },
                )
            }

            chapters.forEach((chapter) => {
                gsap.fromTo(
                    chapter.querySelectorAll('[data-reveal]'),
                    { opacity: 0.25, y: 32 },
                    {
                        opacity: 1,
                        y: 0,
                        stagger: 0.08,
                        ease: 'power2.out',
                        scrollTrigger: {
                            trigger: chapter,
                            start: 'top 68%',
                            end: 'top 30%',
                            scrub: true,
                        },
                    },
                )
            })

            requestAnimationFrame(() => ScrollTrigger.refresh())
            return () => trigger.kill()
        }, rootRef)

        return () => context.revert()
    }, [rootRef, onChapterChange])

    return timelineRef
}
