import { DataUtils } from 'three'

const FAR = 1e20
const TRACKING = 0.26

/** One pass of the Felzenszwalb and Huttenlocher distance transform over a row or column. */
function transformLine(grid, offset, stride, length, values, hull, bounds) {
    hull[0] = 0
    bounds[0] = -FAR
    bounds[1] = FAR
    values[0] = grid[offset]
    for (let q = 1, k = 0; q < length; q += 1) {
        values[q] = grid[offset + q * stride]
        let crossing
        do {
            const r = hull[k]
            crossing = (values[q] - values[r] + q * q - r * r) / (q - r) / 2
        } while (crossing <= bounds[k] && (k -= 1) > -1)
        k += 1
        hull[k] = q
        bounds[k] = crossing
        bounds[k + 1] = FAR
    }
    for (let q = 0, k = 0; q < length; q += 1) {
        while (bounds[k + 1] < q) k += 1
        const r = hull[k]
        grid[offset + q * stride] = values[r] + (q - r) ** 2
    }
}

function transform(grid, width, height) {
    const longest = Math.max(width, height)
    const values = new Float64Array(longest)
    const hull = new Uint16Array(longest)
    const bounds = new Float64Array(longest + 1)
    for (let x = 0; x < width; x += 1) transformLine(grid, x, width, height, values, hull, bounds)
    for (let y = 0; y < height; y += 1) transformLine(grid, y * width, 1, width, values, hull, bounds)
}

function drawText(text, width, padding) {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { willReadFrequently: true })
    const fontAt = (size) => `400 ${size}px Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
    const characters = [...text.toUpperCase()]
    const advances = (size) => {
        context.font = fontAt(size)
        return characters.map((character) => context.measureText(character).width + size * TRACKING)
    }
    const total = (size) => advances(size).reduce((sum, advance) => sum + advance, 0) - size * TRACKING

    const size = Math.min(width * 0.5, ((width - padding * 2) * 100) / Math.max(1, total(100)))
    context.font = fontAt(size)
    const { actualBoundingBoxAscent: ascent, actualBoundingBoxDescent: descent } = context.measureText(text.toUpperCase())
    const wordWidth = Math.max(1, total(size))
    const wordHeight = Math.max(1, ascent + descent)

    canvas.width = width
    canvas.height = Math.ceil(wordHeight + padding * 2)
    context.font = fontAt(size)
    context.fillStyle = '#fff'
    let cursor = (width - wordWidth) / 2
    advances(size).forEach((advance, index) => {
        context.fillText(characters[index], cursor, padding + ascent)
        cursor += advance
    })
    return { pixels: context.getImageData(0, 0, width, canvas.height).data, height: canvas.height, wordWidth, wordHeight }
}

/**
 * Turns text into a signed distance field: negative inside the letters, positive outside.
 * All distances and coordinates are in word widths, with the origin at the centre of the word.
 */
export function shapeText(text, width) {
    const padding = Math.round(width * 0.05)
    const { pixels, height, wordWidth, wordHeight } = drawText(text, width, padding)
    const outside = new Float64Array(width * height)
    const inside = new Float64Array(width * height)
    for (let index = 0; index < outside.length; index += 1) {
        const coverage = pixels[index * 4 + 3] / 255
        outside[index] = coverage === 0 ? FAR : Math.max(0, 0.5 - coverage) ** 2
        inside[index] = coverage === 1 ? FAR : Math.max(0, coverage - 0.5) ** 2
    }
    transform(outside, width, height)
    transform(inside, width, height)

    const texels = new Uint16Array(width * height)
    for (let index = 0; index < texels.length; index += 1) {
        const pixels = Math.sqrt(outside[index]) - Math.sqrt(inside[index])
        // A blank word leaves the field at FAR, so keep it within what a half float can hold.
        texels[index] = DataUtils.toHalfFloat(Math.min(1, pixels / wordWidth))
    }

    return {
        texels,
        width,
        height,
        extent: [width / wordWidth, height / wordWidth],
        aspect: wordHeight / wordWidth,
    }
}
