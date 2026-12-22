const TAU = Math.PI * 2

function mulberry32(seed) {
    return () => {
        let value = (seed += 0x6d2b79f5)
        value = Math.imul(value ^ (value >>> 15), value | 1)
        value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
        return ((value ^ (value >>> 14)) >>> 0) / 4294967296
    }
}

function randomSphere(random, radius = 1) {
    const theta = random() * TAU
    const z = random() * 2 - 1
    const length = Math.sqrt(1 - z * z)
    const r = radius * Math.cbrt(random())
    return [Math.cos(theta) * length * r, Math.sin(theta) * length * r, z * r]
}

function makeTextPoints(text, width, random) {
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 300
    const context = canvas.getContext('2d', { willReadFrequently: true })
    context.fillStyle = '#fff'
    context.textAlign = 'left'
    context.textBaseline = 'middle'
    const baseSize = width < 700 ? 105 : 132
    const normalizedText = text.toUpperCase()
    const infinityIndex = normalizedText.indexOf('∞')

    if (infinityIndex === -1) {
        context.font = `800 ${baseSize}px ui-monospace, monospace`
        const textWidth = context.measureText(normalizedText).width
        context.fillText(normalizedText, (canvas.width - textWidth) / 2, canvas.height / 2)
    } else {
        const mainText = normalizedText.slice(0, infinityIndex).trimEnd()
        const infinitySize = baseSize * 1.55
        const gap = baseSize * 0.5

        context.font = `800 ${baseSize}px ui-monospace, monospace`
        const mainWidth = context.measureText(mainText).width
        context.font = `800 ${infinitySize}px ui-monospace, monospace`
        const infinityWidth = context.measureText('∞').width

        const startX = (canvas.width - mainWidth - gap - infinityWidth) / 2
        context.font = `800 ${baseSize}px ui-monospace, monospace`
        context.fillText(mainText, startX, canvas.height / 2)
        context.font = `800 ${infinitySize}px ui-monospace, monospace`
        context.fillText('∞', startX + mainWidth + gap, canvas.height / 2 - baseSize * 0.025)
    }
    const image = context.getImageData(0, 0, canvas.width, canvas.height).data
    const points = []

    for (let y = 0; y < canvas.height; y += 3) {
        for (let x = 0; x < canvas.width; x += 3) {
            if (image[(y * canvas.width + x) * 4 + 3] > 100) {
                points.push([(x / canvas.width - 0.5) * 15, (0.5 - y / canvas.height) * 3.75])
            }
        }
    }

    return () => {
        const point = points[Math.floor(random() * points.length)] || [0, 0]
        return [point[0] + (random() - 0.5) * 0.035, point[1] + (random() - 0.5) * 0.035, (random() - 0.5) * 0.22]
    }
}

export function createParticleTargets(count, width = 1440) {
    const random = mulberry32(421337)
    const word = new Float32Array(count * 3)
    const clusters = new Float32Array(count * 3)
    const cells = new Float32Array(count * 3)
    const grid = new Float32Array(count * 3)
    const seed = new Float32Array(count * 4)
    const sampleText = makeTextPoints('CREATE ∞', width, random)
    const clusterCenters = [[-4.6, 1.2, 0], [0, -1, 0.2], [4.6, 1, -0.2]]
    const cellCenters = [[-4.1, 0.8, 0], [0, -0.7, 0.3], [4.1, 0.65, -0.2]]
    const gridColumns = Math.ceil(Math.sqrt(count * 1.75))

    for (let i = 0; i < count; i += 1) {
        const offset = i * 3
        const textPoint = sampleText()
        word.set(textPoint, offset)

        const domain = i % 3
        const star = randomSphere(random, 1.25 + random() * 0.8)
        clusters[offset] = clusterCenters[domain][0] + star[0]
        clusters[offset + 1] = clusterCenters[domain][1] + star[1]
        clusters[offset + 2] = clusterCenters[domain][2] + star[2]

        const membrane = randomSphere(random, 1)
        const organicRadius = 1.25 + random() * 0.35
        cells[offset] = cellCenters[domain][0] + membrane[0] * organicRadius
        cells[offset + 1] = cellCenters[domain][1] + membrane[1] * organicRadius
        cells[offset + 2] = cellCenters[domain][2] + membrane[2] * organicRadius * 0.7

        const column = i % gridColumns
        const row = Math.floor(i / gridColumns)
        grid[offset] = (column / (gridColumns - 1) - 0.5) * 17
        grid[offset + 1] = (row / Math.ceil(count / gridColumns) - 0.5) * 9
        grid[offset + 2] = ((column * 17 + row * 11) % 13 === 0 ? random() * 1.5 : 0) - 0.75

        seed[i * 4] = random()
        seed[i * 4 + 1] = random()
        seed[i * 4 + 2] = random()
        seed[i * 4 + 3] = domain
    }

    return { word, clusters, cells, grid, seed }
}
