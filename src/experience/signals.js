export const HIGHLIGHT_NONE = -1
export const HIGHLIGHT_ALL = 3

/** Mutable state shared by the UI and the render loop, kept outside React to avoid re-rendering every frame. */
export function createSignals() {
    return {
        from: 'disk',
        to: 'disk',
        mix: 0,
        // Screens scrolled past the point where each form is complete; negative before it.
        fromTravel: 0,
        toTravel: 0,
        scrollSpeed: 0,
        highlight: HIGHLIGHT_NONE,
        focus: 0,
        charging: false,
        ignitedAt: -Infinity,
        shock: null,
        collapse: false,
        paused: false,
    }
}
