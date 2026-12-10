/**
 * Application state shared by the UI and the 3D scene.
 *
 * The scene never calls UI code and vice versa: both read and write this
 * store. Camera moves are expressed as requests (`cameraRequest`) that the
 * scene's camera rig consumes, keeping camera logic inside the scene module.
 */
import { create } from 'zustand'
import { repository } from '../data/repository'
import { EMPTY_FILTERS, type DeviceFilters } from '../domain/insights'
import type { DeviceCategory, DeviceStatus, Vec2 } from '../domain/types'

export type ViewId = 'overview' | 'floorplan' | 'devices' | 'servers' | 'network' | 'locations' | 'maintenance' | 'settings'
export type CameraPreset = 'iso' | 'top'
export type WallsMode = 'full' | 'cutaway' | 'hidden'
export type ColorMode = 'type' | 'status'
export type ThemePreference = 'light' | 'dark' | 'system'

export type HoverTarget = { kind: 'room' | 'device'; id: string } | null

export type CameraRequest =
  | { kind: 'reset' }
  | { kind: 'preset'; preset: CameraPreset }
  | { kind: 'focus-room'; roomId: string }
  | { kind: 'focus-device'; deviceId: string }
  | { kind: 'focus-zone'; floorId: string; unit: string }
  | { kind: 'zoom'; direction: 1 | -1 }

interface AppState {
  view: ViewId
  buildingId: string
  floorId: string
  selectedRoomId: string | null
  selectedDeviceId: string | null
  /** Ground point of the last pick in the 3D view; drives "nearby rooms" suggestions. */
  pickPoint: Vec2 | null
  inspectorOpen: boolean
  navigatorOpen: boolean
  /** True when zoomed in far enough for individual devices to be pickable. */
  deviceDetail: boolean
  hover: HoverTarget
  filters: DeviceFilters
  cameraPreset: CameraPreset
  wallsMode: WallsMode
  showLabels: boolean
  showPlan: boolean
  colorMode: ColorMode
  theme: ThemePreference
  cameraRequest: { request: CameraRequest; nonce: number } | null

  setView(view: ViewId): void
  setBuilding(buildingId: string): void
  setFloor(floorId: string): void
  selectRoom(roomId: string, options?: { focus?: boolean; point?: Vec2 | null; navigate?: boolean }): void
  selectDevice(deviceId: string, options?: { focus?: boolean; navigate?: boolean }): void
  showRoomOfSelection(): void
  closeInspector(): void
  reopenInspector(): void
  setNavigatorOpen(open: boolean): void
  setDeviceDetail(detail: boolean): void
  setHover(target: HoverTarget): void
  toggleCategory(category: DeviceCategory): void
  setCategories(categories: DeviceCategory[]): void
  toggleStatus(status: DeviceStatus): void
  setStatuses(statuses: DeviceStatus[]): void
  setRoomFilter(roomId: string | null): void
  clearFilters(): void
  requestCamera(request: CameraRequest): void
  setCameraPreset(preset: CameraPreset): void
  setWallsMode(mode: WallsMode): void
  setShowLabels(show: boolean): void
  setShowPlan(show: boolean): void
  setColorMode(mode: ColorMode): void
  setTheme(theme: ThemePreference): void
}

const THEME_KEY = 'it-infra.theme'

function readTheme(): ThemePreference {
  try {
    const value = localStorage.getItem(THEME_KEY)
    return value === 'light' || value === 'dark' || value === 'system' ? value : 'system'
  } catch {
    return 'system'
  }
}

const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value])

const defaultBuilding = repository.buildings().find((b) => b.hasFloorplan)!
const defaultFloor = repository.floors(defaultBuilding.id)[0]

let nonce = 0

/** Wide screens start with the room list open; narrow screens start top-down, which is easier to tap. */
const wide = typeof window !== 'undefined' && window.matchMedia('(min-width: 80rem)').matches
const narrow = typeof window !== 'undefined' && window.matchMedia('(max-width: 48rem)').matches

export const useAppStore = create<AppState>()((set, get) => ({
  view: 'floorplan',
  buildingId: defaultBuilding.id,
  floorId: defaultFloor.id,
  selectedRoomId: null,
  selectedDeviceId: null,
  pickPoint: null,
  inspectorOpen: false,
  navigatorOpen: wide,
  deviceDetail: false,
  hover: null,
  filters: EMPTY_FILTERS,
  cameraPreset: narrow ? 'top' : 'iso',
  wallsMode: 'cutaway',
  showLabels: true,
  showPlan: false,
  colorMode: 'type',
  theme: readTheme(),
  cameraRequest: null,

  setView: (view) => set({ view, hover: null }),

  setBuilding: (buildingId) => {
    const building = repository.building(buildingId)
    if (!building?.hasFloorplan) return
    const floor = repository.floors(buildingId)[0]
    set({ buildingId, floorId: floor.id, selectedRoomId: null, selectedDeviceId: null, inspectorOpen: false, filters: { ...get().filters, roomId: null } })
    get().requestCamera({ kind: 'reset' })
  },

  setFloor: (floorId) => {
    if (floorId === get().floorId) return
    set({ floorId, selectedRoomId: null, selectedDeviceId: null, pickPoint: null, inspectorOpen: false, hover: null, filters: { ...get().filters, roomId: null } })
  },

  selectRoom: (roomId, options) => {
    const room = repository.room(roomId)
    if (!room) return
    const floor = repository.floor(room.floorId)!
    if (floor.buildingId !== get().buildingId) set({ buildingId: floor.buildingId })
    if (room.floorId !== get().floorId) get().setFloor(room.floorId)
    set({
      selectedRoomId: roomId,
      selectedDeviceId: null,
      inspectorOpen: true,
      pickPoint: options?.point ?? null,
      ...(options?.navigate ? { view: 'floorplan' as const } : {}),
    })
    if (options?.focus) get().requestCamera({ kind: 'focus-room', roomId })
  },

  selectDevice: (deviceId, options) => {
    const device = repository.device(deviceId)
    if (!device) return
    const room = repository.room(device.roomId)!
    const floor = repository.floor(room.floorId)!
    if (floor.buildingId !== get().buildingId) set({ buildingId: floor.buildingId })
    if (room.floorId !== get().floorId) get().setFloor(room.floorId)
    // Make sure filters don't hide the device the user explicitly picked.
    const f = get().filters
    const hidden =
      (f.categories.length > 0 && !f.categories.includes(device.category)) ||
      (f.statuses.length > 0 && !f.statuses.includes(device.status)) ||
      (f.roomId !== null && f.roomId !== room.id)
    set({
      selectedRoomId: room.id,
      selectedDeviceId: deviceId,
      pickPoint: null,
      inspectorOpen: true,
      ...(hidden ? { filters: EMPTY_FILTERS } : {}),
      ...(options?.navigate ? { view: 'floorplan' as const } : {}),
    })
    if (options?.focus) get().requestCamera({ kind: 'focus-device', deviceId })
  },

  showRoomOfSelection: () => set({ selectedDeviceId: null, inspectorOpen: true }),
  closeInspector: () => set({ inspectorOpen: false, selectedDeviceId: null, selectedRoomId: null, pickPoint: null }),
  reopenInspector: () => {
    if (get().selectedRoomId) set({ inspectorOpen: true })
  },
  setNavigatorOpen: (navigatorOpen) => set({ navigatorOpen }),
  setDeviceDetail: (deviceDetail) => {
    if (get().deviceDetail !== deviceDetail) set({ deviceDetail })
  },
  setHover: (hover) => {
    const current = get().hover
    if (current?.id === hover?.id && current?.kind === hover?.kind) return
    set({ hover })
  },

  toggleCategory: (category) => set((s) => ({ filters: { ...s.filters, categories: toggle(s.filters.categories, category) } })),
  setCategories: (categories) => set((s) => ({ filters: { ...s.filters, categories } })),
  toggleStatus: (status) => set((s) => ({ filters: { ...s.filters, statuses: toggle(s.filters.statuses, status) } })),
  setStatuses: (statuses) => set((s) => ({ filters: { ...s.filters, statuses } })),
  setRoomFilter: (roomId) => {
    set((s) => ({ filters: { ...s.filters, roomId } }))
    if (roomId) get().selectRoom(roomId, { focus: true })
  },
  clearFilters: () => set({ filters: EMPTY_FILTERS }),

  requestCamera: (request) => set({ cameraRequest: { request, nonce: ++nonce } }),
  setCameraPreset: (cameraPreset) => {
    set({ cameraPreset })
    get().requestCamera({ kind: 'preset', preset: cameraPreset })
  },
  setWallsMode: (wallsMode) => set({ wallsMode }),
  setShowLabels: (showLabels) => set({ showLabels }),
  setShowPlan: (showPlan) => set({ showPlan }),
  setColorMode: (colorMode) => set({ colorMode }),
  setTheme: (theme) => {
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      /* storage unavailable — preference lasts for this session only */
    }
    set({ theme })
  },
}))
