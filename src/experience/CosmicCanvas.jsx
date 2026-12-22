import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { createParticleTargets } from './particleTargets'
import { fragmentShader, vertexShader } from './shaders'

function ParticleUniverse({ timelineRef, highlight, singularityTargetRef }) {
    const pointsRef = useRef(null)
    const { size, viewport } = useThree()
    const count = size.width < 900 ? 18000 : 50000
    const targets = useMemo(() => createParticleTargets(count, size.width), [count, size.width])
    const pointerTarget = useMemo(() => new THREE.Vector2(), [])

    const geometry = useMemo(() => {
        const next = new THREE.BufferGeometry()
        next.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
        next.setAttribute('aWord', new THREE.BufferAttribute(targets.word, 3))
        next.setAttribute('aCluster', new THREE.BufferAttribute(targets.clusters, 3))
        next.setAttribute('aCell', new THREE.BufferAttribute(targets.cells, 3))
        next.setAttribute('aGrid', new THREE.BufferAttribute(targets.grid, 3))
        next.setAttribute('aSeed', new THREE.BufferAttribute(targets.seed, 4))
        next.computeBoundingSphere()
        return next
    }, [count, targets])

    const uniforms = useMemo(
        () => ({
            uTime: { value: 0 },
            uTimeline: { value: 0 },
            uPixelRatio: { value: Math.min(window.devicePixelRatio, 1.75) },
            uHighlight: { value: -1 },
            uPointer: { value: new THREE.Vector2(99, 99) },
            uOriginOffset: { value: new THREE.Vector2() },
        }),
        [],
    )

    useEffect(() => () => geometry.dispose(), [geometry])

    useFrame(({ clock, pointer }) => {
        const material = pointsRef.current?.material
        if (!material) return
        material.uniforms.uTime.value = clock.elapsedTime
        material.uniforms.uTimeline.value = timelineRef.current
        material.uniforms.uHighlight.value = highlight
        pointerTarget.set(pointer.x * viewport.width * 0.5, pointer.y * viewport.height * 0.5)
        material.uniforms.uPointer.value.lerp(pointerTarget, 0.08)
        const targetX = singularityTargetRef.current.x
        const targetY = singularityTargetRef.current.y
        const normalizedX = targetX === null ? 0 : (targetX / size.width) * 2 - 1
        const normalizedY = targetY === null ? 0 : 1 - (targetY / size.height) * 2
        material.uniforms.uOriginOffset.value.set(
            normalizedX * viewport.width * 0.5,
            normalizedY * viewport.height * 0.5,
        )
    })

    return (
        <points ref={pointsRef} geometry={geometry} frustumCulled={false}>
            <shaderMaterial
                uniforms={uniforms}
                vertexShader={vertexShader}
                fragmentShader={fragmentShader}
                transparent
                depthWrite={false}
                blending={THREE.AdditiveBlending}
            />
        </points>
    )
}

export default function CosmicCanvas({ timelineRef, highlight, singularityTargetRef }) {
    return (
        <div className="cosmic-canvas" aria-hidden="true">
            <Canvas
                camera={{ position: [0, 0, 10], fov: 54, near: 0.1, far: 50 }}
                dpr={[1, 1.75]}
                gl={{ alpha: true, antialias: false, powerPreference: 'high-performance' }}
                onCreated={({ gl }) => gl.setClearColor('#020207', 0)}
            >
                <ParticleUniverse timelineRef={timelineRef} highlight={highlight} singularityTargetRef={singularityTargetRef} />
            </Canvas>
        </div>
    )
}
