/**
 * Resolves the theme preference (light / dark / system) and applies it to
 * <html data-theme> synchronously, before React re-renders — so components
 * that read CSS tokens at render time (the 3D palette) always see the
 * current theme.
 */
import { useSyncExternalStore } from 'react'
import { useAppStore } from '../store/appStore'

export type ResolvedTheme = 'light' | 'dark'

const media = window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()
let resolved: ResolvedTheme = 'light'

function apply() {
  const preference = useAppStore.getState().theme
  const next: ResolvedTheme = preference === 'system' ? (media.matches ? 'dark' : 'light') : preference
  document.documentElement.dataset.theme = next
  if (next !== resolved) {
    resolved = next
    listeners.forEach((l) => l())
  }
}

apply()
useAppStore.subscribe((state, prev) => {
  if (state.theme !== prev.theme) apply()
})
media.addEventListener('change', apply)

export function useResolvedTheme(): ResolvedTheme {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => resolved,
  )
}

/** Live `prefers-reduced-motion` value. */
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (listener) => {
      motionQuery.addEventListener('change', listener)
      return () => motionQuery.removeEventListener('change', listener)
    },
    () => motionQuery.matches,
  )
}
