import type { DeviceCategory } from '../../domain/types'
import type { Rng } from './random'

/** Hardware models used to generate the demo inventory. */
export interface CatalogModel {
  manufacturer: string
  model: string
  /** Operating system (computers, servers) — one is picked per device. */
  os?: readonly string[]
  /** Firmware / network OS (network gear, peripherals). */
  firmware?: readonly string[]
  /** Warranty length in years. */
  warrantyYears: number
  /** Rack height in units, for rack-mounted equipment. */
  rackUnits?: number
}

export const CATALOG: Record<DeviceCategory, readonly CatalogModel[]> = {
  desktop: [
    { manufacturer: 'Dell', model: 'OptiPlex 7010 Tower', os: ['Windows 11 Enterprise 23H2', 'Windows 11 Enterprise 24H2'], warrantyYears: 4 },
    { manufacturer: 'HP', model: 'EliteDesk 800 G9', os: ['Windows 11 Enterprise 24H2'], warrantyYears: 3 },
    { manufacturer: 'Lenovo', model: 'ThinkCentre M90t Gen 4', os: ['Windows 11 Enterprise 24H2', 'Windows 11 Pro 23H2'], warrantyYears: 3 },
  ],
  laptop: [
    { manufacturer: 'Dell', model: 'Latitude 5450', os: ['Windows 11 Enterprise 24H2'], warrantyYears: 3 },
    { manufacturer: 'Lenovo', model: 'ThinkPad T14 Gen 5', os: ['Windows 11 Enterprise 24H2'], warrantyYears: 3 },
    { manufacturer: 'Apple', model: 'MacBook Pro 14" (M3 Pro)', os: ['macOS Sequoia 15.6', 'macOS Tahoe 26.1'], warrantyYears: 3 },
  ],
  monitor: [
    { manufacturer: 'Dell', model: 'P2725HE 27"', warrantyYears: 3 },
    { manufacturer: 'LG', model: '27UP850N-W 27"', warrantyYears: 3 },
    { manufacturer: 'Samsung', model: 'ViewFinity S6 S27C670', warrantyYears: 3 },
  ],
  server: [
    { manufacturer: 'Dell', model: 'PowerEdge R760', os: ['VMware ESXi 8.0 U3'], warrantyYears: 5, rackUnits: 2 },
    { manufacturer: 'HPE', model: 'ProLiant DL380 Gen11', os: ['Windows Server 2022 Datacenter', 'VMware ESXi 8.0 U3'], warrantyYears: 5, rackUnits: 2 },
    { manufacturer: 'Lenovo', model: 'ThinkSystem SR650 V3', os: ['Ubuntu Server 24.04 LTS', 'Windows Server 2025 Standard'], warrantyYears: 5, rackUnits: 2 },
  ],
  storage: [
    { manufacturer: 'NetApp', model: 'AFF A250', firmware: ['ONTAP 9.15.1'], warrantyYears: 5, rackUnits: 2 },
    { manufacturer: 'Synology', model: 'RackStation RS3621xs+', firmware: ['DSM 7.2.2'], warrantyYears: 5, rackUnits: 2 },
  ],
  switch: [
    { manufacturer: 'Cisco', model: 'Catalyst 9300-48P', firmware: ['IOS XE 17.12.4', 'IOS XE 17.9.5'], warrantyYears: 5, rackUnits: 1 },
    { manufacturer: 'Aruba', model: 'CX 6300M 48G PoE', firmware: ['AOS-CX 10.13.1000'], warrantyYears: 5, rackUnits: 1 },
  ],
  router: [{ manufacturer: 'Cisco', model: 'ISR 4331', firmware: ['IOS XE 17.9.5'], warrantyYears: 5, rackUnits: 1 }],
  firewall: [
    { manufacturer: 'Fortinet', model: 'FortiGate 100F', firmware: ['FortiOS 7.4.5'], warrantyYears: 5, rackUnits: 1 },
    { manufacturer: 'Palo Alto Networks', model: 'PA-445', firmware: ['PAN-OS 11.1.4'], warrantyYears: 5, rackUnits: 1 },
  ],
  'access-point': [
    { manufacturer: 'Aruba', model: 'AP-635 (Wi-Fi 6E)', firmware: ['AOS 10.6.0.2'], warrantyYears: 5 },
    { manufacturer: 'Cisco Meraki', model: 'MR57', firmware: ['MR 30.7'], warrantyYears: 5 },
  ],
  printer: [
    { manufacturer: 'HP', model: 'Color LaserJet Enterprise MFP M578', firmware: ['FutureSmart 5.8'], warrantyYears: 3 },
    { manufacturer: 'Canon', model: 'imageRUNNER ADVANCE DX C3926i', firmware: ['Unified FW v13.02'], warrantyYears: 3 },
    { manufacturer: 'Brother', model: 'HL-L6415DW', firmware: ['Ver. 1.41'], warrantyYears: 3 },
  ],
  ups: [
    { manufacturer: 'APC', model: 'Smart-UPS SRT 3000VA RM', firmware: ['NMC 3 v3.1.0'], warrantyYears: 3, rackUnits: 2 },
    { manufacturer: 'Eaton', model: '9PX 3000i RT2U', firmware: ['Network-M3 v2.2'], warrantyYears: 3, rackUnits: 2 },
  ],
  display: [
    { manufacturer: 'Samsung', model: 'QM65C 65" Smart Signage', firmware: ['Tizen 7.0'], warrantyYears: 3 },
    { manufacturer: 'LG', model: '55UH5N-E 55"', firmware: ['webOS 6.0'], warrantyYears: 3 },
  ],
  conference: [
    { manufacturer: 'Logitech', model: 'Rally Bar', firmware: ['CollabOS 1.12'], warrantyYears: 2 },
    { manufacturer: 'Poly', model: 'Studio X52', firmware: ['PolyOS 4.2'], warrantyYears: 2 },
  ],
}

const MAC_PREFIX: Record<string, string> = {
  Dell: 'D0:94:66',
  HP: '3C:52:82',
  HPE: '94:40:C9',
  Lenovo: '8C:16:45',
  Apple: 'F0:18:98',
  Cisco: '00:1B:54',
  'Cisco Meraki': '0C:8D:DB',
  Aruba: '20:4C:03',
  Fortinet: '00:09:0F',
  'Palo Alto Networks': '00:1B:17',
  NetApp: '00:A0:98',
  Synology: '00:11:32',
  Canon: '00:1E:8F',
  Brother: '00:80:77',
  APC: '00:C0:B7',
  Eaton: '00:20:85',
  Samsung: '8C:79:F5',
  LG: 'A8:23:FE',
  Logitech: '44:73:D6',
  Poly: '00:04:F2',
}

export function macAddress(manufacturer: string, rng: Rng): string {
  const prefix = MAC_PREFIX[manufacturer] ?? '02:00:00'
  return `${prefix}:${rng.hex(2)}:${rng.hex(2)}:${rng.hex(2)}`
}

export function serialNumber(manufacturer: string, rng: Rng): string {
  switch (manufacturer) {
    case 'Dell':
      return rng.alnum(7)
    case 'HP':
      return `CZC${rng.digits(3)}${rng.alnum(4)}`
    case 'HPE':
      return `CZJ${rng.digits(3)}${rng.alnum(4)}`
    case 'Lenovo':
      return `PF${rng.alnum(6)}`
    case 'Apple':
      return `C02${rng.alnum(7)}`
    case 'Cisco':
      return `FOC${rng.digits(4)}${rng.alnum(4)}`
    case 'Cisco Meraki':
      return `Q3AB-${rng.alnum(4)}-${rng.alnum(4)}`
    case 'Aruba':
      return `CN${rng.digits(2)}${rng.alnum(6)}`
    case 'Fortinet':
      return `FG100FTK${rng.digits(8)}`
    case 'Palo Alto Networks':
      return `0279${rng.digits(8)}`
    case 'NetApp':
      return `7${rng.digits(11)}`
    case 'Synology':
      return `${rng.digits(4)}PCN${rng.alnum(6)}`
    case 'Canon':
      return `XUK${rng.digits(5)}`
    case 'Brother':
      return `E7${rng.digits(2)}${rng.alnum(6)}`
    case 'APC':
      return `AS${rng.digits(4)}${rng.alnum(6)}`
    case 'Eaton':
      return `G${rng.digits(3)}${rng.alnum(6)}`
    default:
      return rng.alnum(12)
  }
}
