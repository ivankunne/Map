import type { Vec2 } from '../domain/types'
import { repository } from '../data/repository'

/** Approximate world position of a device: its fixture position (devices sit within ~1 m of it). */
export function deviceWorldPosition(deviceId: string): Vec2 | null {
  const placement = repository.placement(deviceId)
  if (!placement) return null
  const fixture = repository.fixture(placement.fixtureId)
  return fixture ? fixture.position : null
}
