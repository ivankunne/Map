import type { DeviceCategory, DeviceStatus } from '../../domain/types'

/** Filter presets toggled by the stat cards and reused by inventory views. */
export const PRESETS = {
  computers: ['desktop', 'laptop'] as DeviceCategory[],
  servers: ['server', 'storage'] as DeviceCategory[],
  network: ['switch', 'router', 'firewall', 'access-point'] as DeviceCategory[],
  online: ['online'] as DeviceStatus[],
  offline: ['offline'] as DeviceStatus[],
  attention: ['warning', 'unknown'] as DeviceStatus[],
}
