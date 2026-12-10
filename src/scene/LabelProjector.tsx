import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useAppStore } from '../store/appStore'
import { labelRegistry } from './labelRegistry'

interface Rect {
  l: number
  r: number
  t: number
  b: number
}

const GAP_PX = 3

/**
 * Projects room labels to screen space and hides labels that would overlap a
 * higher-priority one (selected > hovered > rooms with more equipment).
 * Runs only on rendered frames (the canvas renders on demand).
 */
export function LabelProjector() {
  const invalidate = useThree((s) => s.invalidate)
  const v = useMemo(() => new THREE.Vector3(), [])

  useEffect(() => labelRegistry.subscribe(() => invalidate()), [invalidate])
  useEffect(
    () =>
      useAppStore.subscribe((s, prev) => {
        if (s.selectedRoomId !== prev.selectedRoomId || s.hover !== prev.hover || s.showLabels !== prev.showLabels) invalidate()
      }),
    [invalidate],
  )

  useFrame(({ camera, size }) => {
    const { selectedRoomId, hover } = useAppStore.getState()
    const items: { id: string; el: HTMLElement; priority: number }[] = []
    labelRegistry.elements.forEach((el, id) => {
      const anchor = labelRegistry.anchors.get(id)
      if (!anchor) {
        el.dataset.culled = 'true'
        return
      }
      const boost = id === selectedRoomId ? 1e6 : hover?.kind === 'room' && hover.id === id ? 1e5 : 0
      items.push({ id, el, priority: anchor.priority + boost })
    })
    items.sort((a, b) => b.priority - a.priority)

    const placed: Rect[] = []
    for (const { id, el } of items) {
      const anchor = labelRegistry.anchors.get(id)!
      v.set(anchor.x, 0.1, anchor.z).project(camera)
      const sx = ((v.x + 1) / 2) * size.width
      const sy = ((1 - v.y) / 2) * size.height
      const w = el.offsetWidth
      const h = el.offsetHeight
      const rect = { l: sx - w / 2 - GAP_PX, r: sx + w / 2 + GAP_PX, t: sy - h / 2 - GAP_PX, b: sy + h / 2 + GAP_PX }
      const onScreen = v.z < 1 && rect.r > 0 && rect.l < size.width && rect.b > 0 && rect.t < size.height
      const free = placed.every((p) => rect.r < p.l || rect.l > p.r || rect.b < p.t || rect.t > p.b)
      el.style.transform = `translate3d(${Math.round(sx - w / 2)}px, ${Math.round(sy - h / 2)}px, 0)`
      if (onScreen && free) {
        placed.push(rect)
        delete el.dataset.culled
      } else {
        el.dataset.culled = 'true'
      }
    }
  })

  return null
}
