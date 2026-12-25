const DESKTOP_STEPS = [{ pixelRatio: 1.2 }, { bloom: false }, { pixelRatio: 1, share: 0.55 }]

/**
 * `steps` are applied one at a time when a device cannot keep up; `share` is the part of the particles still drawn.
 * `maxPixels` keeps tablets, which share the phone tier, from drawing far more than a phone does.
 */
const TIERS = {
    phone: { size: 256, pixelRatio: 3, maxPixels: 4e6, glow: 0.22, skyOctaves: 3, letterDetail: 1152, steps: [{ pixelRatio: 2 }, { bloom: false }, { pixelRatio: 1.5, share: 0.6 }] },
    modest: { size: 224, pixelRatio: 1.5, glow: 0.42, skyOctaves: 5, letterDetail: 1280, steps: DESKTOP_STEPS },
    full: { size: 320, pixelRatio: 1.75, glow: 0.42, skyOctaves: 5, letterDetail: 1536, steps: DESKTOP_STEPS },
}

const SOFTWARE_RENDERER = /swiftshader|llvmpipe|software|basic render/i

function probeWebGL() {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) return null

    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : ''
    const float = Boolean(gl.getExtension('EXT_color_buffer_float'))
    const half = Boolean(gl.getExtension('EXT_color_buffer_half_float'))
    const vertexTextures = gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)
    gl.getExtension('WEBGL_lose_context')?.loseContext()

    if (SOFTWARE_RENDERER.test(renderer) || vertexTextures < 4 || !(float || half)) return null
    return { precision: float ? 'float' : 'half' }
}

/** Returns the settings for this device, or null when it cannot run the simulation. */
export function detectQuality() {
    const support = probeWebGL()
    if (!support) return null

    const phone = window.matchMedia('(pointer: coarse), (max-width: 760px)').matches
    const modest = (navigator.hardwareConcurrency ?? 8) <= 4
    const tier = phone ? TIERS.phone : modest ? TIERS.modest : TIERS.full
    return { ...tier, ...support }
}
