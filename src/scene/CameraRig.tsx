import { CameraControls, CameraControlsImpl } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { getLayout, type FloorLayout } from '../data/layout/layouts'
import { repository } from '../data/repository'
import { usePrefersReducedMotion } from '../lib/theme'
import { useAppStore } from '../store/appStore'
import { deviceWorldPosition } from './positions'

const ISO = { azimuth: -0.32, polar: 0.82 }
const TOP = { azimuth: 0, polar: 0 }

/** Device picking switches on below this camera distance (with hysteresis). */
const DETAIL_ENTER = 22
const DETAIL_EXIT = 26

function tokenPx(name: string): number {
  const root = getComputedStyle(document.documentElement)
  const rem = parseFloat(root.fontSize) || 16
  return (parseFloat(root.getPropertyValue(name)) || 0) * rem
}

/** Side panels overlay the canvas on wide stages; on narrow stages they become bottom sheets. */
function isNarrow(canvasWidth: number): boolean {
  return canvasWidth < tokenPx('--inspector-width') * 1.8
}

export function CameraRig({ layout }: { layout: FloorLayout }) {
  const ref = useRef<CameraControls>(null)
  const reduced = usePrefersReducedMotion()
  const request = useAppStore((s) => s.cameraRequest)
  const inspectorOpen = useAppStore((s) => s.inspectorOpen)
  const navigatorOpen = useAppStore((s) => s.navigatorOpen)
  const size = useThree((s) => s.size)
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera

  const building = useMemo(() => {
    const { minX, maxX, minZ, maxZ } = layout.bounds
    const center = new THREE.Vector3((minX + maxX) / 2, 0.5, (minZ + maxZ) / 2)
    return { sphere: new THREE.Sphere(center, Math.hypot(maxX - minX, maxZ - minZ) / 2), box: new THREE.Box3(new THREE.Vector3(minX - 4, -1, minZ - 4), new THREE.Vector3(maxX + 4, 4, maxZ + 4)) }
  }, [layout])

  // Shift the framed subject left when the inspector covers the right side of the canvas.
  const updateFocalOffset = (distance: number, animate: boolean) => {
    const controls = ref.current
    if (!controls) return
    const { inspectorOpen, navigatorOpen } = useAppStore.getState()
    const visibleHeight = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const visibleWidth = visibleHeight * camera.aspect
    if (isNarrow(size.width)) {
      // The bottom sheet covers roughly the lower 45 %: move the view down so the subject sits above it.
      controls.setFocalOffset(0, inspectorOpen ? 0.22 * visibleHeight : 0, 0, animate)
      return
    }
    const right = inspectorOpen ? tokenPx('--inspector-width') : 0
    const left = navigatorOpen ? tokenPx('--navigator-width') : 0
    controls.setFocalOffset(((right - left) / 2 / size.width) * visibleWidth, 0, 0, animate)
  }

  // A flat floorplan seen from above needs less than its bounding sphere on wide screens; portrait needs more.
  const buildingSphere = () => {
    const factor = camera.aspect >= 1.3 ? 0.66 : camera.aspect >= 0.9 ? 0.8 : 1
    return new THREE.Sphere(building.sphere.center.clone(), building.sphere.radius * factor)
  }

  // Initial framing.
  useEffect(() => {
    const controls = ref.current
    if (!controls) return
    controls.setBoundary(building.box)
    const preset = useAppStore.getState().cameraPreset === 'top' ? TOP : ISO
    controls.rotateTo(preset.azimuth, preset.polar, false)
    controls.fitToSphere(buildingSphere(), false)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- frame once per layout
  }, [building])

  useEffect(() => {
    const controls = ref.current
    if (controls) controls.smoothTime = reduced ? 0 : 0.35
  }, [reduced])

  // Map-style gestures: one finger pans along the ground, two fingers pinch-zoom and rotate.
  useEffect(() => {
    const controls = ref.current
    if (!controls) return
    controls.touches.one = CameraControlsImpl.ACTION.TOUCH_TRUCK
    controls.touches.two = CameraControlsImpl.ACTION.TOUCH_DOLLY_ROTATE
    controls.touches.three = CameraControlsImpl.ACTION.TOUCH_TRUCK
  }, [])

  // Devices become pickable only when zoomed in enough to aim at them.
  useEffect(() => {
    const controls = ref.current
    if (!controls) return
    const setDetail = useAppStore.getState().setDeviceDetail
    const onUpdate = () => {
      const detail = useAppStore.getState().deviceDetail
      if (!detail && controls.distance < DETAIL_ENTER) setDetail(true)
      else if (detail && controls.distance > DETAIL_EXIT) setDetail(false)
    }
    onUpdate()
    controls.addEventListener('update', onUpdate)
    return () => controls.removeEventListener('update', onUpdate)
  }, [])

  useEffect(() => {
    const controls = ref.current
    if (controls) updateFocalOffset(controls.distance, !reduced)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- react to panel / size changes only
  }, [inspectorOpen, navigatorOpen, size.width])

  useEffect(() => {
    const controls = ref.current
    if (!controls || !request) return
    const animate = !reduced
    const r = request.request
    const focus = (center: THREE.Vector3, radius: number) => {
      const sphere = new THREE.Sphere(center, radius)
      controls.fitToSphere(sphere, animate)
      const fov = THREE.MathUtils.degToRad(camera.fov / 2)
      const distance = radius / Math.sin(Math.min(fov, Math.atan(Math.tan(fov) * camera.aspect)))
      updateFocalOffset(distance, animate)
    }
    switch (r.kind) {
      case 'reset': {
        controls.rotateTo(ISO.azimuth, ISO.polar, animate)
        const sphere = buildingSphere()
        focus(sphere.center, sphere.radius)
        useAppStore.setState({ cameraPreset: 'iso' })
        break
      }
      case 'preset': {
        const p = r.preset === 'top' ? TOP : ISO
        controls.rotateTo(p.azimuth, p.polar, animate)
        break
      }
      case 'zoom':
        controls.dolly(controls.distance * 0.3 * r.direction, animate)
        break
      case 'focus-room': {
        const room = repository.room(r.roomId)
        if (!room) break
        const floor = repository.floor(room.floorId)!
        const shape = getLayout(floor.layoutId).rooms[room.shapeId]
        const { minX, maxX, minZ, maxZ } = shape.bounds
        focus(new THREE.Vector3((minX + maxX) / 2, 0.6, (minZ + maxZ) / 2), Math.max(Math.hypot(maxX - minX, maxZ - minZ) / 2 + 1.6, 4.2))
        break
      }
      case 'focus-zone': {
        const floor = repository.floor(r.floorId)
        if (!floor) break
        const layout = getLayout(floor.layoutId)
        const shapes = repository
          .rooms(r.floorId)
          .map((room) => layout.rooms[room.shapeId])
          .filter((shape) => shape.unit === r.unit)
        if (!shapes.length) break
        const minX = Math.min(...shapes.map((sh) => sh.bounds.minX))
        const maxX = Math.max(...shapes.map((sh) => sh.bounds.maxX))
        const minZ = Math.min(...shapes.map((sh) => sh.bounds.minZ))
        const maxZ = Math.max(...shapes.map((sh) => sh.bounds.maxZ))
        focus(new THREE.Vector3((minX + maxX) / 2, 0.6, (minZ + maxZ) / 2), Math.hypot(maxX - minX, maxZ - minZ) / 2 + 1)
        break
      }
      case 'focus-device': {
        const pos = deviceWorldPosition(r.deviceId)
        if (pos) focus(new THREE.Vector3(pos[0], 0.8, pos[1]), 4.8)
        break
      }
    }
    // Consume the request so a remounted canvas doesn't replay it.
    useAppStore.setState({ cameraRequest: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- each request handled once, keyed by nonce
  }, [request?.nonce])

  return (
    <CameraControls
      ref={ref}
      makeDefault
      minDistance={3}
      maxDistance={110}
      maxPolarAngle={1.32}
      dollyToCursor
      smoothTime={0.35}
      draggingSmoothTime={0.1}
    />
  )
}
