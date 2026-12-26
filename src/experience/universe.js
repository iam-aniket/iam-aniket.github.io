import {
    ACESFilmicToneMapping,
    AdditiveBlending,
    BufferAttribute,
    BufferGeometry,
    Color,
    DataTexture,
    Euler,
    FloatType,
    HalfFloatType,
    LinearFilter,
    MathUtils,
    Matrix3,
    Matrix4,
    Mesh,
    PerspectiveCamera,
    PlaneGeometry,
    Points,
    RedFormat,
    RGBAFormat,
    Scene,
    ShaderMaterial,
    SRGBColorSpace,
    UnsignedByteType,
    Vector2,
    Vector3,
    WebGLRenderer,
} from 'three'
import { GPUComputationRenderer } from 'three/addons/misc/GPUComputationRenderer.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { FORM_KIND, FORM_MOTION, FORM_SKY, isPortrait, layoutForm } from './formLayout'
import { createFormLibrary } from './forms'
import { horizonFragmentShader, horizonVertexShader } from './horizonShaders'
import { particleFragmentShader, particleVertexShader, skyFragmentShader, skyVertexShader } from './renderShaders'
import { HIGHLIGHT_ALL } from './signals'
import { positionShader, velocityShader } from './simulationShaders'

const CAMERA_DISTANCE = 10
const FIELD_OF_VIEW = 54
const GROUPS = [0, 1, 2]
const SLOW_FRAME = 1 / 42
const PROBE_FRAMES = 12
const FRAMES_PER_SAMPLE = 75

const damp = (current, target, rate, delta) => MathUtils.damp(current, target, rate, delta)
const { clamp, lerp, smoothstep } = MathUtils
const triple = (create) => GROUPS.map(create)

function createDataTexture(data, size, type) {
    const texture = new DataTexture(data, size, size, RGBAFormat, type)
    if (type === UnsignedByteType) texture.colorSpace = SRGBColorSpace
    texture.needsUpdate = true
    return texture
}

function createShapeTexture({ texels, width, height }) {
    const texture = new DataTexture(texels, width, height, RedFormat, HalfFloatType)
    texture.minFilter = LinearFilter
    texture.magFilter = LinearFilter
    texture.needsUpdate = true
    return texture
}

/**
 * Runs the particle universe inside `container` until disposed.
 * `signals` is read every frame; `onFailure` is called if the GPU context is lost.
 */
export function createUniverse({ container, quality, signals, name, skillColors, onFailure }) {
    const { size } = quality
    const count = size * size
    const library = createFormLibrary({ count, name, skillColors, letterDetail: quality.letterDetail })

    const renderer = new WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' })
    renderer.toneMapping = ACESFilmicToneMapping
    container.append(renderer.domElement)

    const scene = new Scene()
    const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 60)
    camera.position.z = CAMERA_DISTANCE

    const shared = {
        uMix: { value: 0 },
        uTime: { value: 0 },
        uCharge: { value: 0 },
    }
    const simulationUniforms = {
        ...shared,
        uDelta: { value: 0 },
        uSnap: { value: 1 },
        uOrbit: { value: 0 },
        uCollapse: { value: 0 },
        uCollapsePoint: { value: new Vector3() },
        uTargetA: { value: null },
        uTargetB: { value: null },
        uKindA: { value: 0 },
        uKindB: { value: 0 },
        uMatrixA: { value: triple(() => new Matrix3()) },
        uMatrixB: { value: triple(() => new Matrix3()) },
        uCenterA: { value: triple(() => new Vector3()) },
        uCenterB: { value: triple(() => new Vector3()) },
        uTurbulence: { value: 1 },
        uScrollSpeed: { value: 0 },
        uPointer: { value: new Vector2() },
        uPointerVelocity: { value: new Vector2() },
        uPointerForce: { value: 0 },
        uShockCenter: { value: new Vector3() },
        uShockAge: { value: 99 },
        uShockPower: { value: 0 },
    }

    const simulation = new GPUComputationRenderer(size, size, renderer)
    simulation.setDataType(quality.precision === 'float' ? FloatType : HalfFloatType)
    const velocity = simulation.addVariable('textureVelocity', velocityShader, simulation.createTexture())
    const position = simulation.addVariable('texturePosition', positionShader, simulation.createTexture())
    for (const variable of [velocity, position]) {
        simulation.setVariableDependencies(variable, [velocity, position])
        Object.assign(variable.material.uniforms, simulationUniforms)
    }
    const simulationError = simulation.init()
    if (simulationError) {
        renderer.dispose()
        renderer.domElement.remove()
        throw new Error(simulationError)
    }

    const texels = new Float32Array(count * 3)
    for (let index = 0; index < count; index += 1) {
        texels[index * 3] = ((index % size) + 0.5) / size
        texels[index * 3 + 1] = (Math.floor(index / size) + 0.5) / size
        texels[index * 3 + 2] = index % 3
    }
    const particleGeometry = new BufferGeometry()
    particleGeometry.setAttribute('position', new BufferAttribute(texels, 3))
    const particleUniforms = {
        ...shared,
        uPosition: { value: null },
        uVelocity: { value: null },
        uColorA: { value: null },
        uColorB: { value: null },
        uSize: { value: size },
        uPointScale: { value: 1 },
        uBrightness: { value: 1 },
        uEnergy: { value: new Vector3() },
    }
    const particleMaterial = new ShaderMaterial({
        uniforms: particleUniforms,
        vertexShader: particleVertexShader,
        fragmentShader: particleFragmentShader,
        blending: AdditiveBlending,
        depthTest: false,
        depthWrite: false,
        transparent: true,
    })
    const particles = new Points(particleGeometry, particleMaterial)
    particles.frustumCulled = false

    const skyUniforms = {
        ...shared,
        uSkyA: { value: [new Color(), new Color()] },
        uSkyB: { value: [new Color(), new Color()] },
        uAspect: { value: 1 },
        uDrift: { value: 0 },
        uParallax: { value: new Vector2() },
        uFlashCenter: { value: new Vector2() },
        uFlashAge: simulationUniforms.uShockAge,
        uFlashPower: { value: 0 },
    }
    const skyMaterial = new ShaderMaterial({
        defines: { SKY_OCTAVES: quality.skyOctaves },
        uniforms: skyUniforms,
        vertexShader: skyVertexShader,
        fragmentShader: skyFragmentShader,
        depthTest: false,
        depthWrite: false,
    })
    const skyGeometry = new PlaneGeometry(2, 2)
    const sky = new Mesh(skyGeometry, skyMaterial)
    sky.frustumCulled = false
    sky.renderOrder = -1

    const horizonUniforms = {
        uShape: { value: null },
        uExtent: { value: new Vector2(1, 1) },
        uAspect: { value: 1 },
        uCenter: { value: new Vector2() },
        uScale: { value: 1 },
        uFocus: { value: 0 },
        uPlanet: { value: new Vector2() },
        uRadius: { value: 1 },
        uSun: { value: 0 },
        uDawn: { value: 0 },
    }
    const horizonMaterial = new ShaderMaterial({
        uniforms: horizonUniforms,
        vertexShader: horizonVertexShader,
        fragmentShader: horizonFragmentShader,
        depthTest: false,
        depthWrite: false,
        premultipliedAlpha: true,
        transparent: true,
    })
    const horizon = new Mesh(skyGeometry, horizonMaterial)
    horizon.frustumCulled = false
    horizon.renderOrder = -0.5
    scene.add(sky, horizon, particles)

    const composer = new EffectComposer(renderer)
    const bloom = new UnrealBloomPass(new Vector2(1, 1), quality.glow, 0.72, 0.22)
    const passes = [new RenderPass(scene, camera), bloom, new OutputPass()]
    passes.forEach((pass) => composer.addPass(pass))

    const textures = new Map()
    function texturesFor(form) {
        if (!textures.has(form)) {
            const { position: positions, color, aspect, shape } = library.get(form)
            textures.set(form, {
                aspect,
                position: createDataTexture(positions, size, FloatType),
                color: createDataTexture(color, size, UnsignedByteType),
                shape: shape && createShapeTexture(shape),
                extent: shape?.extent,
                spin: triple(() => 0),
            })
        }
        return textures.get(form)
    }

    const world = { width: 1, height: 2 * CAMERA_DISTANCE * Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2)) }
    let maxPixelRatio = quality.pixelRatio
    let stepsTaken = 0

    function resize() {
        const { clientWidth, clientHeight } = container
        if (!clientWidth || !clientHeight) return
        const pixelRatio = Math.min(window.devicePixelRatio, maxPixelRatio, Math.sqrt((quality.maxPixels ?? Infinity) / (clientWidth * clientHeight)))
        renderer.setPixelRatio(pixelRatio)
        renderer.setSize(clientWidth, clientHeight)
        composer.setPixelRatio(pixelRatio)
        composer.setSize(clientWidth, clientHeight)
        camera.aspect = clientWidth / clientHeight
        camera.updateProjectionMatrix()
        world.width = world.height * camera.aspect
        skyUniforms.uAspect.value = camera.aspect
        // Slightly larger than the view, so pointer parallax never shows its edge.
        horizon.scale.set(world.width * 0.6, world.height * 0.6, 1)
        // Fewer particles need larger points to cover the same shape, and the smaller portrait shapes need finer ones.
        const coverage = Math.min(Math.sqrt(102400 / count), 1.45) * (isPortrait(camera.aspect) ? 0.68 : 1)
        particleUniforms.uPointScale.value = (clientHeight / 900) * pixelRatio * 7.2 * coverage
    }

    const pointer = { active: false, x: 0, y: 0, lastX: 0, lastY: 0 }
    function handlePointerMove(event) {
        if (event.pointerType === 'touch') return
        pointer.x = (event.clientX / window.innerWidth) * 2 - 1
        pointer.y = 1 - (event.clientY / window.innerHeight) * 2
        if (!pointer.active) {
            pointer.lastX = pointer.x
            pointer.lastY = pointer.y
            pointer.active = true
        }
    }

    const euler = new Euler()
    const rotation = new Matrix4()
    const focus = { value: 0 }
    let sunAngle = 0
    const turnWithScroll = (form, travel) => (FORM_MOTION[form].twist ?? 0) * clamp(travel, -1, 1)

    function applyForm(form, slot, delta, energy, travel) {
        const data = texturesFor(form)
        const motion = FORM_MOTION[form]
        const { groups } = layoutForm(form, { ...world, aspect: data.aspect, focus: focus.value })
        simulationUniforms[`uTarget${slot}`].value = data.position
        simulationUniforms[`uKind${slot}`].value = FORM_KIND[form] ?? 0
        particleUniforms[`uColor${slot}`].value = data.color
        FORM_SKY[form].forEach((hex, index) => skyUniforms[`uSky${slot}`].value[index].set(hex))

        GROUPS.forEach((group) => {
            const placement = groups[group] ?? groups[0]
            data.spin[group] = (data.spin[group] + motion.spin * (1 + energy[group] * 2.2) * delta) % (Math.PI * 2)
            const angle = data.spin[group] + (motion.sway ?? 0) * Math.sin(shared.uTime.value * 0.35) + (form === 'horizon' ? 0 : turnWithScroll(form, travel))
            euler.set(placement.tilt[0], angle, placement.tilt[1], 'ZXY')
            rotation.makeRotationFromEuler(euler)
            simulationUniforms[`uMatrix${slot}`].value[group].setFromMatrix4(rotation).multiplyScalar(placement.scale)
            simulationUniforms[`uCenter${slot}`].value[group].set(placement.x, placement.y, placement.z)
        })
    }

    function updatePointer(delta) {
        const [halfWidth, halfHeight] = [world.width / 2, world.height / 2]
        const velocityX = ((pointer.x - pointer.lastX) * halfWidth) / delta
        const velocityY = ((pointer.y - pointer.lastY) * halfHeight) / delta
        pointer.lastX = pointer.x
        pointer.lastY = pointer.y

        const smoothed = simulationUniforms.uPointerVelocity.value
        smoothed.set(damp(smoothed.x, clamp(velocityX, -20, 20), 12, delta), damp(smoothed.y, clamp(velocityY, -20, 20), 12, delta))
        // Force follows pointer speed, so a resting pointer never leaves a hole in a form.
        const force = simulationUniforms.uPointerForce
        const wanted = pointer.active ? Math.min(1, smoothed.length() * 0.14) : 0
        force.value = damp(force.value, wanted, wanted > force.value ? 14 : 3.5, delta)
        simulationUniforms.uPointer.value.set(pointer.x * halfWidth, pointer.y * halfHeight)

        const parallax = skyUniforms.uParallax.value
        const still = signals.paused || !pointer.active
        parallax.set(damp(parallax.x, still ? 0 : pointer.x, 2.2, delta), damp(parallax.y, still ? 0 : pointer.y, 2.2, delta))
        camera.position.set(parallax.x * 0.45, parallax.y * 0.28, CAMERA_DISTANCE)
        camera.lookAt(0, 0, 0)
    }

    /** Dawn breaks as the name comes into focus, follows the pointer while it holds, then fades. */
    function updateHorizon(delta, isFirstFrame) {
        const { from, to, mix } = signals
        const isLeaving = from === 'horizon'
        const isPresent = isLeaving || to === 'horizon'
        // Drawn once at the start so its shader is compiled before it is needed.
        horizon.visible = isPresent || isFirstFrame
        if (!isPresent) {
            bloom.strength = quality.glow
            return
        }

        const data = texturesFor('horizon')
        const [title, planet] = layoutForm('horizon', { ...world, aspect: data.aspect }).groups
        const dawn = isLeaving ? 1 - smoothstep(mix, 0, 0.55) : smoothstep(mix, 0.3, 1)
        horizonUniforms.uShape.value = data.shape
        horizonUniforms.uExtent.value.fromArray(data.extent)
        horizonUniforms.uAspect.value = data.aspect
        horizonUniforms.uCenter.value.set(title.x, title.y)
        horizonUniforms.uScale.value = title.scale
        horizonUniforms.uFocus.value = isLeaving ? 1 - smoothstep(mix, 0, 0.4) : smoothstep(mix, 0.5, 1)
        horizonUniforms.uPlanet.value.set(planet.x, planet.y - (1 - dawn) * 0.8)
        horizonUniforms.uRadius.value = planet.scale
        horizonUniforms.uDawn.value = dawn
        // Full bloom turns the fine letters into a neon sign and fogs the dark side of the planet.
        bloom.strength = lerp(quality.glow, 0.05, dawn)

        const wanted = pointer.active ? clamp(pointer.x, -1, 1) * 0.34 : 0.26 * Math.sin(shared.uTime.value * 0.2)
        if (!signals.paused) sunAngle = damp(sunAngle, wanted, 1.5, delta)
        // The planet cannot turn without tilting the name, so the sun moves along its edge instead.
        horizonUniforms.uSun.value = sunAngle + turnWithScroll('horizon', isLeaving ? signals.fromTravel : signals.toTravel)
    }

    function updateEvents(delta) {
        shared.uCharge.value = damp(shared.uCharge.value, signals.charging ? 1 : 0, signals.charging ? 1.6 : 7, delta)
        simulationUniforms.uCollapse.value = damp(simulationUniforms.uCollapse.value, signals.collapse ? 1 : 0, signals.collapse ? 2.6 : 5, delta)
        simulationUniforms.uShockAge.value += delta

        if (signals.shock) {
            const { power, form } = signals.shock
            const { x, y, z } = layoutForm(form, { ...world, focus: focus.value }).groups[0]
            simulationUniforms.uShockCenter.value.set(x, y, z)
            simulationUniforms.uShockAge.value = 0
            simulationUniforms.uShockPower.value = power * 150
            skyUniforms.uFlashCenter.value.set(x / world.height, y / world.height)
            skyUniforms.uFlashPower.value = power * 0.45
            signals.shock = null
        }
    }

    function lowerQuality() {
        const { pixelRatio = maxPixelRatio, bloom: keepsBloom = true, share } = quality.steps[stepsTaken]
        stepsTaken += 1
        maxPixelRatio = pixelRatio
        if (!keepsBloom) bloom.enabled = false
        // Particles are stored in random order, so drawing fewer thins every form evenly.
        if (share) particleGeometry.setDrawRange(0, Math.floor(count * share))
        resize()
    }

    let isPreparing = true
    let sample = []
    let average = 0
    let slowFrame = SLOW_FRAME
    let probe = null

    /**
     * Returns true while drawing is paused. Slow frames may just be a battery saver capping the display,
     * so quality only drops if the display refreshes faster when nothing is drawn.
     */
    function watchFrameRate(delta) {
        // Building the later forms causes a few slow frames that say nothing about the graphics card.
        if (isPreparing) return false
        if (probe) {
            probe.push(delta)
            if (probe.length < PROBE_FRAMES) return true
            const settled = probe.slice(4).sort((a, b) => a - b)
            slowFrame = Math.max(SLOW_FRAME, settled[Math.floor(settled.length / 2)] * 1.35)
            probe = null
            if (average > slowFrame) lowerQuality()
            return false
        }

        sample.push(Math.min(delta, 0.25))
        if (sample.length < FRAMES_PER_SAMPLE) return false
        average = sample.reduce((sum, value) => sum + value, 0) / sample.length
        sample = []
        if (average < 1 / 50) slowFrame = SLOW_FRAME
        if (average > slowFrame && stepsTaken < quality.steps.length) probe = []
        return Boolean(probe)
    }

    const energy = [0, 0, 0]
    let previous = performance.now()
    let frame = 0

    function render(now) {
        frame = requestAnimationFrame(render)
        const elapsed = (now - previous) / 1000
        previous = now
        if (elapsed <= 0) return
        if (watchFrameRate(elapsed)) return
        const delta = Math.min(elapsed, 1 / 20)
        const ambient = signals.paused ? 0 : delta

        shared.uTime.value += ambient
        simulationUniforms.uOrbit.value += ambient * 0.42 * (1 + shared.uCharge.value * 3)
        simulationUniforms.uTurbulence.value = signals.paused ? 0 : 1
        simulationUniforms.uScrollSpeed.value = damp(simulationUniforms.uScrollSpeed.value, Math.min(1, Math.abs(signals.scrollSpeed)), 6, delta)
        signals.scrollSpeed = 0
        focus.value = damp(focus.value, signals.focus, 7, delta)
        shared.uMix.value = signals.mix
        const exposure = lerp(FORM_MOTION[signals.from].exposure, FORM_MOTION[signals.to].exposure, signals.mix)
        particleUniforms.uBrightness.value = exposure * (bloom.enabled ? 0.62 : 0.8)
        skyUniforms.uDrift.value = window.scrollY / window.innerHeight / 6

        GROUPS.forEach((group) => {
            const wanted = signals.highlight === group || signals.highlight === HIGHLIGHT_ALL ? 1 : 0
            energy[group] = damp(energy[group], wanted, 6, delta)
        })
        particleUniforms.uEnergy.value.fromArray(energy)

        updatePointer(delta)
        updateEvents(delta)
        updateHorizon(delta, simulationUniforms.uSnap.value === 1)
        applyForm(signals.from, 'A', ambient, energy, signals.fromTravel)
        applyForm(signals.to, 'B', signals.to === signals.from ? 0 : ambient, energy, signals.toTravel)

        const steps = delta > 1 / 45 ? 2 : 1
        simulationUniforms.uDelta.value = delta / steps
        for (let step = 0; step < steps; step += 1) simulation.compute()
        simulationUniforms.uSnap.value = 0

        particleUniforms.uPosition.value = simulation.getCurrentRenderTarget(position).texture
        particleUniforms.uVelocity.value = simulation.getCurrentRenderTarget(velocity).texture
        composer.render(delta)
    }

    function handleContextLost(event) {
        event.preventDefault()
        cancelAnimationFrame(frame)
        onFailure?.()
    }

    let idleTimer = 0
    function prepareNextForm() {
        const next = library.names.find((form) => !textures.has(form))
        if (!next) {
            isPreparing = false
            return
        }
        texturesFor(next)
        idleTimer = window.setTimeout(prepareNextForm, 60)
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(container)
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost)
    resize()
    focus.value = signals.focus
    frame = requestAnimationFrame(render)
    idleTimer = window.setTimeout(prepareNextForm, 400)

    return {
        dispose() {
            cancelAnimationFrame(frame)
            window.clearTimeout(idleTimer)
            resizeObserver.disconnect()
            window.removeEventListener('pointermove', handlePointerMove)
            renderer.domElement.removeEventListener('webglcontextlost', handleContextLost)
            textures.forEach((entry) => {
                entry.position.dispose()
                entry.color.dispose()
                entry.shape?.dispose()
            })
            simulation.dispose()
            passes.forEach((pass) => pass.dispose())
            composer.dispose()
            particleGeometry.dispose()
            particleMaterial.dispose()
            skyGeometry.dispose()
            skyMaterial.dispose()
            horizonMaterial.dispose()
            renderer.dispose()
            renderer.forceContextLoss()
            renderer.domElement.remove()
        },
    }
}
