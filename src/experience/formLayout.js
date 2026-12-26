/** How the simulation animates a form; matches the `kind` checks in the simulation shader. */
export const FORM_KIND = { disk: 1, cell: 2, colony: 2, organism: 3, city: 4, binary: 5, horizon: 6 }

/**
 * `exposure` balances forms that pack many particles together against ones that spread them out.
 * `twist` is how far a form turns, in radians, for each screen scrolled, so scrolling always has a visible effect.
 */
export const FORM_MOTION = {
    disk: { spin: 0, exposure: 0.3 },
    binary: { spin: 0, sway: 0.3, twist: 1, exposure: 0.5 },
    horizon: { spin: 0, twist: 0.7, exposure: 0.5 },
    galaxies: { spin: 0.16, twist: 1.6, exposure: 0.8 },
    helix: { spin: 0.32, twist: 2.4, exposure: 0.72 },
    cell: { spin: 0.13, twist: 1.6, exposure: 0.95 },
    colony: { spin: 0.15, twist: 1.6, exposure: 1 },
    organism: { spin: 0.12, twist: 1.4, exposure: 0.8 },
    city: { spin: 0, sway: 0.22, exposure: 2.3 },
}

/** Nebula colours behind each form. */
export const FORM_SKY = {
    disk: ['#1d0f14', '#2b1512'],
    binary: ['#2a1410', '#101a33'],
    horizon: ['#0b1128', '#17122a'],
    galaxies: ['#130f30', '#0c1c33'],
    helix: ['#0c1b2b', '#1d1624'],
    cell: ['#08201f', '#10202c'],
    colony: ['#121a31', '#24182b'],
    organism: ['#1b1130', '#2b1422'],
    city: ['#150f1d', '#2a180f'],
}

const single = (x, y, scale, tilt = [0, 0], z = 0) => ({ groups: [{ x, y, z, scale, tilt }] })

/** The name first, then the planet, whose highest point is at `edge`. */
const horizon = (y, edge, scale, radius) => ({
    groups: [{ x: 0, y, z: 0, scale, tilt: [0, 0] }, { x: 0, y: edge - radius, z: 0, scale: radius, tilt: [0, 0] }],
})

/** Matches the portrait layout in App.css. */
export const isPortrait = (aspect) => aspect < 0.95

/**
 * Places a form in world units so it sits beside its copy. The copy is pinned while a form holds,
 * so these positions line up with the stage layout in App.css.
 */
export function layoutForm(form, { width, height, aspect = 0.2, focus = 0 }) {
    const wordScale = (share, limit) => Math.min(width * share, limit, (height * 0.3) / aspect)

    if (isPortrait(width / height)) {
        switch (form) {
            case 'disk': return single(0, -height * 0.13, width * 0.4, [0.36, -0.12])
            case 'binary': return single(0, height * 0.12, width * 0.41, [0.35, -0.2])
            case 'horizon': return horizon(height * 0.14, height * 0.075, wordScale(0.76, 9), width * 1.05)
            case 'galaxies': return {
                groups: [0, 1, 2].map((group) => {
                    const distance = Math.abs(group - focus)
                    const scale = Math.min(width * 0.33, height * 0.17) * Math.max(0.42, 1 - distance * 0.5)
                    return { x: (group - focus) * width * 0.52, y: height * 0.06, z: -distance, scale, tilt: [[0.75, 0.2], [0.3, 0], [0.15, 0]][group] }
                }),
            }
            case 'helix': return single(0, height * 0.17, height * 0.115, [0.1, 0.55])
            case 'organism': return single(0, height * 0.21, Math.min(width * 0.32, height * 0.13), [0.16, 0.12])
            case 'city': return single(0, -height * 0.4, height * 0.74, [0.34, 0], -3)
            default: return single(0, height * 0.21, Math.min(width * 0.33, height * 0.15), [0.2, 0.1])
        }
    }

    const beside = Math.min(height * 0.3, width * 0.19)
    switch (form) {
        case 'disk': return single(0, -height * 0.15, Math.min(width * 0.23, height * 0.36), [0.3, -0.13])
        case 'binary': return single(0, height * 0.09, Math.min(width * 0.27, height * 0.46), [0.38, -0.14])
        case 'horizon': return horizon(height * 0.105, -height * 0.02, wordScale(0.47, 10), width * 0.92)
        case 'galaxies': return {
            groups: [0, 1, 2].map((group) => ({
                x: width * (0.07 + (0.84 * (group + 0.5)) / 3 - 0.5),
                y: height * 0.03,
                z: 0,
                scale: Math.min(width * 0.115, height * 0.175),
                tilt: [[0.72, 0.22], [0.3, -0.08], [0.15, 0]][group],
            })),
        }
        case 'helix': return single(width * 0.2, -height * 0.03, height * 0.28, [0.12, 0.42])
        case 'organism': return single(width * 0.21, height * 0.06, beside * 0.86, [0.18, 0.14])
        case 'city': return single(0, -height * 0.37, Math.min(width * 0.56, height * 1.05), [0.33, 0], -3)
        default: return single(width * 0.21, 0, beside, [0.22, 0.1])
    }
}
