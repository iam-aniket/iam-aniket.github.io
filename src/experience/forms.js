import { shapeText } from './letterShape'

const TAU = Math.PI * 2

function createRandom(seed) {
    let state = seed
    return () => {
        state += 0x6d2b79f5
        let value = state
        value = Math.imul(value ^ (value >>> 15), value | 1)
        value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
        return ((value ^ (value >>> 14)) >>> 0) / 4294967296
    }
}

function gaussian(random) {
    return Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(TAU * random())
}

function onSphere(random, radius = 1) {
    const theta = random() * TAU
    const y = random() * 2 - 1
    const ring = Math.sqrt(1 - y * y)
    return [Math.cos(theta) * ring * radius, y * radius, Math.sin(theta) * ring * radius]
}

const inSphere = (random, radius = 1) => onSphere(random, radius * Math.cbrt(random()))
const rgb = (hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
const blend = (a, b, amount) => a.map((channel, index) => channel + (b[index] - channel) * amount)

function ramp(stops, amount) {
    const position = Math.min(Math.max(amount, 0), 0.9999) * (stops.length - 1)
    const index = Math.floor(position)
    return blend(stops[index], stops[index + 1], position - index)
}

/**
 * Fills one form. Positions are local units plus `group + role` in w: group picks the transform,
 * role marks particles the simulation moves differently. Colour alpha holds the point size.
 */
function buildForm(count, place) {
    const position = new Float32Array(count * 4)
    const color = new Uint8Array(count * 4)

    for (let index = 0; index < count; index += 1) {
        const { at, tint, size = 0.5, group = 0, role = 0 } = place(index)
        const offset = index * 4
        position.set(at, offset)
        position[offset + 3] = group + role
        for (let channel = 0; channel < 3; channel += 1) color[offset + channel] = Math.round(tint[channel] * 255)
        color[offset + 3] = Math.round(size * 255)
    }

    return { position, color }
}

function createDisk(count) {
    const random = createRandom(11)
    const heat = ['#fff6e6', '#ffc37a', '#dd6c38', '#6a2c3e'].map(rgb)

    return buildForm(count, () => {
        const pick = random()
        const angle = random() * TAU
        if (pick < 0.08) {
            return { at: [gaussian(random) * 0.014, gaussian(random) * 0.014, gaussian(random) * 0.014], tint: heat[0], size: 0.6 }
        }
        if (pick < 0.9) {
            const spread = random() ** 0.85
            const radius = 0.24 + spread * 0.76
            return {
                at: [Math.cos(angle) * radius, gaussian(random) * 0.016 * (0.4 + radius * 1.6), Math.sin(angle) * radius],
                tint: ramp(heat, spread),
                size: 0.3 + 0.3 * (1 - spread),
            }
        }
        const radius = 1 + random() ** 2 * 1.1
        return {
            at: [Math.cos(angle) * radius, gaussian(random) * 0.09, Math.sin(angle) * radius],
            tint: heat[3],
            size: 0.26,
        }
    })
}

/** Two young suns with matter circling both along an endless figure-eight. */
function createBinary(count) {
    const random = createRandom(17)
    const [ivory, amber, ember, blue, white] = ['#fff1d6', '#ffbd78', '#d9663a', '#a9c8ff', '#ffffff'].map(rgb)
    const suns = [
        { x: -0.66, radius: 0.17, core: ivory, edge: amber },
        { x: 0.66, radius: 0.115, core: white, edge: blue },
    ]

    return buildForm(count, () => {
        const pick = random()
        if (pick < 0.3) {
            const { x, radius, core, edge } = suns[pick < 0.19 ? 0 : 1]
            const isCorona = random() < 0.22
            const depth = isCorona ? 1 + random() ** 3 * 1.3 : Math.sqrt(random())
            const point = onSphere(random, radius * depth)
            return { at: [point[0] + x, point[1], point[2]], tint: blend(core, edge, Math.min(1, depth ** 3)), size: isCorona ? 0.24 : 0.46 }
        }
        if (pick < 0.86) {
            const isTight = random() < 0.6
            const spread = isTight ? 0.022 : 0.085
            const warmth = random()
            return {
                at: [random() * TAU, gaussian(random) * spread, gaussian(random) * spread],
                tint: blend(warmth < 0.55 ? amber : warmth < 0.78 ? ember : blue, white, random() ** 4),
                size: isTight ? 0.32 : 0.24,
                role: 0.5,
            }
        }
        const angle = random() * TAU
        const distance = 0.5 + random() ** 1.5 * 1.2
        return { at: [Math.cos(angle) * distance, gaussian(random) * 0.05, Math.sin(angle) * distance], tint: blend(ember, blue, random()), size: 0.2 }
    })
}

/** The infinity ribbon opened out into a long, thin loop along a planet's edge. The shader draws the name, so no dust roughens its letters. */
function createHorizon(count) {
    const random = createRandom(23)
    const [ivory, amber, ember, blue] = ['#fff1d8', '#ffbd78', '#d9663a', '#8fa9e8'].map(rgb)

    return buildForm(count, () => {
        if (random() < 0.68) {
            const isTight = random() < 0.65
            return {
                at: [random() * TAU, Math.abs(gaussian(random)) * (isTight ? 0.0016 : 0.007), gaussian(random) * 0.004],
                tint: blend(random() < 0.7 ? amber : ember, ivory, random() ** 2),
                size: isTight ? 0.24 : 0.18,
                group: 1,
                role: 0.5,
            }
        }
        const angle = (random() - 0.5) * 1.5
        const radius = 1.004 - Math.log(1 - random()) * 0.045
        return {
            at: [Math.sin(angle) * radius, Math.cos(angle) * radius, gaussian(random) * 0.03],
            tint: blend(blue, ivory, random() ** 3),
            size: 0.16 + random() ** 5 * 0.24,
            group: 1,
        }
    })
}

function createNetwork(random) {
    const nodes = []
    while (nodes.length < 30) {
        const candidate = inSphere(random, 0.95)
        if (nodes.every((node) => Math.hypot(...node.map((value, axis) => value - candidate[axis])) > 0.28)) nodes.push(candidate)
    }
    const edges = nodes.flatMap((node, index) => nodes
        .map((other, otherIndex) => ({ otherIndex, distance: Math.hypot(...node.map((value, axis) => value - other[axis])) }))
        .filter(({ otherIndex }) => otherIndex !== index)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 3)
        .map(({ otherIndex }) => [node, nodes[otherIndex]]))
    return { nodes, edges }
}

function createGalaxies(count, skillColors) {
    const random = createRandom(29)
    const white = rgb('#fff7ea')
    const warm = rgb('#ffd3a1')
    const tints = [0, 1, 2].map((group) => rgb(skillColors[group % skillColors.length]))
    const network = createNetwork(random)
    const filaments = Array.from({ length: 8 }, () => Array.from({ length: 6 }, () => 0.8 + random() * 2.4))

    const spiral = () => {
        if (random() < 0.2) {
            const [x, y, z] = [gaussian(random) * 0.12, gaussian(random) * 0.07, gaussian(random) * 0.12]
            return { at: [x, y, z], tint: blend(warm, white, random()), size: 0.42 }
        }
        const radius = 0.1 + random() ** 0.7 * 0.95
        const arm = Math.floor(random() * 2) * Math.PI
        const scatter = gaussian(random) * (random() < 0.7 ? 0.16 : 0.55)
        const angle = arm + radius * 4.4 + scatter
        return {
            at: [Math.cos(angle) * radius, gaussian(random) * 0.025, Math.sin(angle) * radius],
            tint: blend(blend(warm, tints[0], Math.min(1, radius * 1.7)), white, random() ** 4),
            size: 0.24 + random() ** 3 * 0.45,
        }
    }

    const nebula = () => {
        const [a, b, c, d, e, f] = filaments[Math.floor(random() * filaments.length)]
        const t = random() * TAU
        const loose = random() < 0.35 ? 0.15 : 0.035
        return {
            at: [
                Math.sin(a * t + d) * 0.86 + gaussian(random) * loose,
                Math.sin(b * t + e) * 0.5 + gaussian(random) * loose,
                Math.cos(c * t + f) * 0.66 + gaussian(random) * loose,
            ],
            tint: blend(blend(tints[1], warm, loose < 0.1 ? 0.18 : 0), white, random() ** 4),
            size: loose < 0.1 ? 0.28 : 0.22,
        }
    }

    const cluster = () => {
        if (random() < 0.42) {
            const node = network.nodes[Math.floor(random() * network.nodes.length)]
            return { at: node.map((value) => value + gaussian(random) * 0.032), tint: blend(tints[2], white, 0.55 * random() + 0.2), size: 0.4 }
        }
        const [start, end] = network.edges[Math.floor(random() * network.edges.length)]
        const along = random()
        return { at: start.map((value, axis) => value + (end[axis] - value) * along + gaussian(random) * 0.005), tint: tints[2], size: 0.22 }
    }

    const shapes = [spiral, nebula, cluster]
    return buildForm(count, (index) => ({ ...shapes[index % 3](), group: index % 3 }))
}

function createHelix(count) {
    const random = createRandom(37)
    const strands = ['#ffd9a3', '#a9ccff'].map(rgb)
    const white = rgb('#fff7ea')
    const rungs = 32
    const twist = 4.9
    const radius = 0.42
    const strandAt = (y, strand) => {
        const angle = y * twist + strand * Math.PI
        return [Math.cos(angle) * radius, y, Math.sin(angle) * radius]
    }

    return buildForm(count, () => {
        const pick = random()
        if (pick < 0.54) {
            const strand = random() < 0.5 ? 0 : 1
            const point = strandAt((random() - 0.5) * 2.7, strand)
            return { at: point.map((value) => value + gaussian(random) * 0.022), tint: blend(strands[strand], white, random() ** 3), size: 0.36 }
        }
        if (pick < 0.86) {
            const y = ((Math.floor(random() * rungs) + 0.5) / rungs - 0.5) * 2.7
            const along = random()
            const [start, end] = [strandAt(y, 0), strandAt(y, 1)]
            return {
                at: start.map((value, axis) => value + (end[axis] - value) * along + gaussian(random) * 0.007),
                tint: strands[along < 0.5 ? 0 : 1],
                size: 0.27,
            }
        }
        const angle = random() * TAU
        const distance = 0.5 + random() ** 2 * 0.8
        return { at: [Math.cos(angle) * distance, (random() - 0.5) * 3, Math.sin(angle) * distance], tint: strands[1], size: 0.2 }
    })
}

function createCell(count) {
    const random = createRandom(43)
    const [membrane, fluid, nucleus, white] = ['#9fd8d2', '#4f8f9c', '#ffbe7d', '#fff7ea'].map(rgb)
    const organelles = Array.from({ length: 7 }, () => ({ center: onSphere(random, 0.62), radius: 0.07 + random() * 0.07 }))

    return buildForm(count, () => {
        const pick = random()
        if (pick < 0.5) {
            const [x, y, z] = onSphere(random)
            const ripple = 1 + 0.035 * Math.sin(x * 7 + y * 4) + 0.03 * Math.sin(z * 6 - y * 5) + gaussian(random) * 0.008
            return { at: [x * ripple, y * ripple, z * ripple], tint: blend(membrane, white, random() ** 4), size: 0.27 }
        }
        if (pick < 0.75) {
            const core = random() < 0.55 ? onSphere(random, 0.3) : inSphere(random, 0.28)
            return { at: [core[0] + 0.14, core[1] - 0.08, core[2]], tint: blend(nucleus, white, random() ** 2), size: 0.36 }
        }
        if (pick < 0.9) {
            const { center, radius } = organelles[Math.floor(random() * organelles.length)]
            const point = onSphere(random, radius)
            return { at: point.map((value, axis) => value + center[axis]), tint: blend(membrane, nucleus, 0.35), size: 0.3 }
        }
        return { at: inSphere(random, 0.95), tint: fluid, size: 0.2 }
    })
}

function createColony(count) {
    const random = createRandom(47)
    const [shell, blush, nucleus, white] = ['#a9c9ee', '#d5a9c9', '#ffc48a', '#fff7ea'].map(rgb)
    const outer = 17
    const centers = Array.from({ length: outer }, (_, index) => {
        const y = 1 - ((index + 0.5) / outer) * 2
        const ring = Math.sqrt(1 - y * y)
        const angle = index * Math.PI * (3 - Math.sqrt(5))
        return [Math.cos(angle) * ring * 0.7, y * 0.7, Math.sin(angle) * ring * 0.7]
    }).concat([[0.16, 0.1, 0], [-0.18, -0.08, 0.1]])
    const radii = centers.map(() => 0.25 + random() * 0.06)

    return buildForm(count, () => {
        const cell = Math.floor(random() * centers.length)
        const center = centers[cell]
        if (random() < 0.7) {
            const point = onSphere(random, radii[cell] * (1 + gaussian(random) * 0.012))
            const tint = blend(blend(shell, blush, (center[1] + 0.7) / 1.4), white, random() ** 4)
            return { at: point.map((value, axis) => value + center[axis]), tint, size: 0.26 }
        }
        return { at: center.map((value) => value + gaussian(random) * 0.045), tint: blend(nucleus, white, random() ** 2), size: 0.36 }
    })
}

function createOrganism(count) {
    const random = createRandom(53)
    const [bell, rim, arm, glow, white] = ['#b9a5e8', '#f0b3c4', '#ffc8a0', '#ffe2bd', '#fff7ea'].map(rgb)
    const tentacles = Array.from({ length: 22 }, (_, index) => ({ angle: (index / 22) * TAU + random() * 0.12, length: 1.05 + random() * 0.7, phase: random() * TAU }))
    const lift = 0.38

    return buildForm(count, () => {
        const pick = random()
        const angle = random() * TAU
        if (pick < 0.44) {
            const onRib = random() < 0.4
            const around = onRib ? (Math.floor(random() * 16) / 16) * TAU + gaussian(random) * 0.012 : angle
            const polar = Math.acos(1 - random()) * 0.98
            const margin = (polar / (Math.PI / 2)) ** 4
            const radius = 0.82 * Math.sin(polar) * (1 + 0.05 * margin * Math.cos(around * 16))
            return {
                at: [Math.cos(around) * radius, lift + 0.64 * Math.cos(polar) + gaussian(random) * 0.006, Math.sin(around) * radius],
                tint: blend(blend(bell, rim, margin), white, onRib ? 0.35 : random() ** 4),
                size: onRib ? 0.32 : 0.24,
            }
        }
        if (pick < 0.53) {
            const radius = 0.3 + 0.12 * Math.cos(angle * 4) + gaussian(random) * 0.018
            return { at: [Math.cos(angle) * radius, lift + 0.24 + gaussian(random) * 0.03, Math.sin(angle) * radius], tint: glow, size: 0.42 }
        }
        const along = random()
        if (pick < 0.7) {
            const index = Math.floor(random() * 4)
            const around = (index / 4) * TAU + 0.4 + Math.sin(along * 7 + index) * 0.35
            const radius = 0.13 + 0.07 * Math.sin(along * 10 + index * 2)
            const ruffle = 0.045 * (1 - along * 0.6)
            return {
                at: [Math.cos(around) * radius + gaussian(random) * ruffle, lift + 0.08 - along * 1.2, Math.sin(around) * radius + gaussian(random) * ruffle],
                tint: blend(arm, white, random() ** 3),
                size: 0.3,
            }
        }
        const { angle: around, length, phase } = tentacles[Math.floor(random() * tentacles.length)]
        const radius = 0.78 - along * 0.2 + Math.sin(along * 6 + phase) * 0.06 * along
        return {
            at: [Math.cos(around) * radius + gaussian(random) * 0.006, lift - along * length, Math.sin(around) * radius + gaussian(random) * 0.006],
            tint: blend(rim, bell, along),
            size: 0.3 - along * 0.1,
        }
    })
}

function createCity(count) {
    const random = createRandom(61)
    const [amber, ivory, cool, beacon, road, headlight, taillight] = ['#ffb765', '#ffeccb', '#b8d2ff', '#ff5a4a', '#8a5a34', '#fff2dc', '#ff6a50'].map(rgb)
    const blocks = 15
    const pitch = 2 / blocks
    const depth = 0.66
    const floor = 0.017

    const buildings = []
    for (let row = 0; row < blocks; row += 1) {
        for (let column = 0; column < blocks; column += 1) {
            const x = (column + 0.5) * pitch - 1
            const z = (row + 0.5) * pitch - 1
            const downtown = Math.exp(-(x * x + z * z) * 2.6)
            const height = 0.03 + random() * 0.05 + downtown * (0.08 + 0.52 * random() ** 1.8)
            buildings.push({ x, z, height, half: pitch * (0.24 + random() * 0.12) })
        }
    }
    let total = 0
    const cumulative = buildings.map(({ height }) => (total += height + 0.03))
    const pickBuilding = () => {
        const target = random() * total
        return buildings[cumulative.findIndex((value) => value >= target)]
    }
    const lane = () => Math.floor(random() * (blocks + 1)) * pitch - 1

    return buildForm(count, () => {
        const pick = random()
        if (pick < 0.76) {
            const { x, z, height, half } = pickBuilding()
            const side = Math.floor(random() * 4)
            const across = ((Math.floor(random() * 7) + 0.5) / 7) * 2 - 1
            const y = Math.ceil((random() * height) / floor) * floor
            const [dx, dz] = side < 2 ? [across * half, (side ? 1 : -1) * half] : [(side === 2 ? 1 : -1) * half, across * half]
            const isBeacon = height > 0.34 && random() < 0.012
            const warmth = random()
            return {
                at: [x + (isBeacon ? 0 : dx), isBeacon ? height + 0.03 : y, (z + (isBeacon ? 0 : dz)) * depth],
                tint: isBeacon ? beacon : warmth < 0.6 ? amber : warmth < 0.86 ? ivory : cool,
                size: isBeacon ? 0.7 : 0.18 + random() ** 3 * 0.34,
            }
        }
        const alongX = random() < 0.5
        const street = lane()
        const travel = random() * 2 - 1
        const isTraffic = pick > 0.88
        const offset = isTraffic ? (random() < 0.5 ? 0.006 : -0.006) : gaussian(random) * 0.003
        const at = alongX ? [travel, 0.003, (street + offset) * depth] : [street + offset, 0.003, travel * depth]
        if (!isTraffic) return { at, tint: road, size: 0.2 }
        return { at, tint: offset > 0 ? headlight : taillight, size: 0.42, role: alongX ? 0.5 : 0.75 }
    })
}

/** Builds each form on first use so the opening frame is not held up by later eras. */
export function createFormLibrary({ count, name, skillColors, letterDetail }) {
    const builders = {
        disk: () => createDisk(count),
        binary: () => createBinary(count),
        horizon: () => {
            const shape = shapeText(name, letterDetail)
            return { ...createHorizon(count), aspect: shape.aspect, shape }
        },
        galaxies: () => createGalaxies(count, skillColors),
        helix: () => createHelix(count),
        cell: () => createCell(count),
        colony: () => createColony(count),
        organism: () => createOrganism(count),
        city: () => createCity(count),
    }
    const cache = new Map()

    return {
        names: Object.keys(builders),
        get(form) {
            if (!cache.has(form)) cache.set(form, builders[form]())
            return cache.get(form)
        },
    }
}
