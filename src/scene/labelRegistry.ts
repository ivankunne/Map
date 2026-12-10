/**
 * Bridge between the DOM label layer (rendered by the UI) and the label
 * projector inside the 3D scene. The UI registers label elements and their
 * world anchors; the projector positions them every rendered frame.
 */
export interface LabelAnchor {
  x: number
  z: number
  /** Higher priority labels win when labels would overlap. */
  priority: number
}

const elements = new Map<string, HTMLElement>()
const anchors = new Map<string, LabelAnchor>()
const listeners = new Set<() => void>()

const notify = () => listeners.forEach((l) => l())

export const labelRegistry = {
  elements,
  anchors,
  setElement(id: string, el: HTMLElement | null) {
    if (el) elements.set(id, el)
    else elements.delete(id)
    notify()
  },
  setAnchors(next: Map<string, LabelAnchor>) {
    anchors.clear()
    next.forEach((a, id) => anchors.set(id, a))
    notify()
  },
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}
