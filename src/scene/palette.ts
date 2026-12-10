/**
 * 3D colours, read from the --scene-* and status tokens in tokens.css.
 * The scene never hardcodes colours; a theme or brand swap is a token edit.
 */
import { useMemo } from 'react'
import type { DeviceStatus, RoomType } from '../domain/types'
import { useResolvedTheme } from '../lib/theme'

export type RoomTone = 'work' | 'meeting' | 'technical' | 'support' | 'circulation' | 'sanitary'

export const ROOM_TONE: Record<RoomType, RoomTone> = {
  'it-office': 'work',
  'open-office': 'work',
  office: 'work',
  reception: 'work',
  'meeting-room': 'meeting',
  'server-room': 'technical',
  'network-closet': 'technical',
  utility: 'support',
  storage: 'support',
  pantry: 'support',
  circulation: 'circulation',
  sanitary: 'sanitary',
}

export interface ScenePalette {
  bg: string
  ground: string
  slab: string
  slabEdge: string
  wall: string
  wallCap: string
  glass: string
  balcony: string
  room: Record<RoomTone, string>
  roomHover: string
  roomSelected: string
  roomMuted: string
  statusTint: Record<DeviceStatus, string>
  status: Record<DeviceStatus, string>
  accent: string
  desk: string
  deskLeg: string
  chair: string
  chassis: string
  chassisLight: string
  screen: string
  rack: string
  rackGlass: string
  table: string
  shelf: string
  ap: string
  ghost: string
}

function readPalette(): ScenePalette {
  const css = getComputedStyle(document.documentElement)
  const v = (name: string) => css.getPropertyValue(name).trim()
  return {
    bg: v('--scene-bg'),
    ground: v('--scene-ground'),
    slab: v('--scene-slab'),
    slabEdge: v('--scene-slab-edge'),
    wall: v('--scene-wall'),
    wallCap: v('--scene-wall-cap'),
    glass: v('--scene-glass'),
    balcony: v('--scene-balcony'),
    room: {
      work: v('--scene-room-work'),
      meeting: v('--scene-room-meeting'),
      technical: v('--scene-room-technical'),
      support: v('--scene-room-support'),
      circulation: v('--scene-room-circulation'),
      sanitary: v('--scene-room-sanitary'),
    },
    roomHover: v('--scene-room-hover'),
    roomSelected: v('--scene-room-selected'),
    roomMuted: v('--scene-room-muted'),
    statusTint: {
      online: v('--scene-status-online-tint'),
      warning: v('--scene-status-warning-tint'),
      offline: v('--scene-status-offline-tint'),
      unknown: v('--scene-status-unknown-tint'),
    },
    status: {
      online: v('--color-success'),
      warning: v('--color-warning'),
      offline: v('--color-danger'),
      unknown: v('--color-neutral-status'),
    },
    accent: v('--scene-accent'),
    desk: v('--scene-desk'),
    deskLeg: v('--scene-desk-leg'),
    chair: v('--scene-chair'),
    chassis: v('--scene-chassis'),
    chassisLight: v('--scene-chassis-light'),
    screen: v('--scene-screen'),
    rack: v('--scene-rack'),
    rackGlass: v('--scene-rack-glass'),
    table: v('--scene-table'),
    shelf: v('--scene-shelf'),
    ap: v('--scene-ap'),
    ghost: v('--scene-ghost'),
  }
}

export function useScenePalette(): ScenePalette {
  const theme = useResolvedTheme()
  // Re-read the tokens whenever the resolved theme changes.
  return useMemo(() => {
    void theme
    return readPalette()
  }, [theme])
}
