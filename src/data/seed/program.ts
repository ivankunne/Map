import type { RoomType } from '../../domain/types'

/**
 * Space programme: which function each room on the drawing has, per floor.
 * Rooms not listed fall back to a default derived from the drawing label
 * (corridors, stair cores, washrooms, technical rooms).
 */
export interface RoomProgram {
  name: string
  type: RoomType
  description?: string
}

export interface FloorSeed {
  id: string
  level: number
  layoutId: string
  layoutNote?: string
  rooms: Record<string, RoomProgram>
}

export interface BuildingSeed {
  id: string
  code: string
  name: string
  address: string
  city: string
  floors: FloorSeed[]
}

const TYPICAL_FLOOR_NOTE =
  'Typical floor: geometry reused from sheet 1.11 (3rd floor). Import the floor’s own drawing to replace it.'

export const BUILDINGS: BuildingSeed[] = [
  {
    id: 'bld-a',
    code: 'A',
    name: 'Dijklander Ziekenhuis',
    address: 'Maelsonstraat 3',
    city: 'Hoorn',
    floors: [
      {
        id: 'a-3',
        level: 3,
        layoutId: 'plan-3e-verdieping',
        rooms: {
          'u19-woonkamer': { name: 'Service Desk', type: 'it-office', description: 'First-line IT support, walk-in counter and device hand-out.' },
          'u19-slaapkamer-a': { name: 'Server Room A3', type: 'server-room', description: 'Primary compute, storage and edge security for the building. Cooled and access-controlled.' },
          'u19-slaapkamer-b': { name: 'Network Operations', type: 'it-office', description: 'NOC workstations monitoring WAN, Wi-Fi and server health.' },
          'u19-berging': { name: 'IT Storage A3', type: 'storage', description: 'Spare hardware, imaging stock and returned devices.' },
          'u21-woonkamer': { name: 'Reception', type: 'reception', description: 'Visitor reception and waiting area.' },
          'u21-slaapkamer-a': { name: 'Meeting Room Delft', type: 'meeting-room' },
          'u21-slaapkamer-b': { name: 'Focus Room', type: 'office', description: 'Bookable single-person focus room.' },
          'u21-slaapkamer-c': { name: 'Print & Copy', type: 'utility', description: 'Shared multifunction printers and supplies.' },
          'u21-slaapkamer-d': { name: 'Security Office', type: 'office', description: 'Access control and CCTV workstation.' },
          'u23-woonkamer': { name: 'Development', type: 'open-office', description: 'Software engineering team.' },
          'u23-slaapkamer': { name: 'Boardroom', type: 'meeting-room', description: 'Large meeting room with video conferencing.' },
          'u27-woonkamer': { name: 'Finance', type: 'open-office', description: 'Finance and accounting team.' },
          'u27-slaapkamer-a': { name: 'Controller’s Office', type: 'office' },
          'u27-slaapkamer-b': { name: 'Meeting Room Haarlem', type: 'meeting-room' },
          'u29-slaapkamer-a': { name: 'Head of IT', type: 'office' },
          'u29-slaapkamer-b': { name: 'Infrastructure Team', type: 'it-office', description: 'System and network engineers.' },
          'u29-berging': { name: 'Comms Room 29', type: 'network-closet', description: 'Access switching for units 27–31.' },
          'u29-keuken': { name: 'Pantry 29', type: 'pantry' },
          'u29-woonkamer': { name: 'HR & Recruitment', type: 'open-office' },
          'u31-woonkamer': { name: 'Sales', type: 'open-office', description: 'Inside sales and account management.' },
          'u31-slaapkamer-a': { name: 'Sales Lead', type: 'office' },
          'u31-slaapkamer-b': { name: 'Meeting Room Leiden', type: 'meeting-room' },
          'u33-slaapkamer': { name: 'Marketing Lead', type: 'office' },
          'u33-keuken': { name: 'Café', type: 'pantry', description: 'Kitchen and informal meeting area.' },
          'u33-woonkamer': { name: 'Marketing & Design', type: 'open-office' },
        },
      },
      {
        id: 'a-2',
        level: 2,
        layoutId: 'plan-3e-verdieping',
        layoutNote: TYPICAL_FLOOR_NOTE,
        rooms: {
          'u19-woonkamer': { name: 'Customer Success', type: 'open-office' },
          'u19-slaapkamer-a': { name: 'Meeting Room Utrecht', type: 'meeting-room' },
          'u19-slaapkamer-b': { name: 'Team Lead CS', type: 'office' },
          'u19-berging': { name: 'Supplies A2', type: 'storage' },
          'u21-woonkamer': { name: 'Training Room', type: 'meeting-room', description: 'Classroom-style training with presentation screen.' },
          'u21-slaapkamer-a': { name: 'Office 2.21-A', type: 'office' },
          'u21-slaapkamer-b': { name: 'Focus Room 2', type: 'office' },
          'u21-slaapkamer-c': { name: 'Print & Copy 2', type: 'utility' },
          'u21-slaapkamer-d': { name: 'Office 2.21-D', type: 'office' },
          'u23-woonkamer': { name: 'Product', type: 'open-office', description: 'Product management and UX research.' },
          'u23-slaapkamer': { name: 'Data Room B2', type: 'server-room', description: 'Secondary room: backup, replication and DR capacity.' },
          'u27-woonkamer': { name: 'Customer Support', type: 'open-office' },
          'u27-slaapkamer-a': { name: 'Support Lead', type: 'office' },
          'u27-slaapkamer-b': { name: 'Meeting Room Gouda', type: 'meeting-room' },
          'u29-slaapkamer-a': { name: 'Office 2.29-A', type: 'office' },
          'u29-slaapkamer-b': { name: 'QA Lab', type: 'it-office', description: 'Device and test automation lab.' },
          'u29-berging': { name: 'Comms Room 2.29', type: 'network-closet' },
          'u29-keuken': { name: 'Pantry 2.29', type: 'pantry' },
          'u29-woonkamer': { name: 'Legal', type: 'open-office' },
          'u31-woonkamer': { name: 'Operations', type: 'open-office' },
          'u31-slaapkamer-a': { name: 'Office 2.31-A', type: 'office' },
          'u31-slaapkamer-b': { name: 'Meeting Room Breda', type: 'meeting-room' },
          'u33-slaapkamer': { name: 'COO Office', type: 'office' },
          'u33-keuken': { name: 'Pantry 2.33', type: 'pantry' },
          'u33-woonkamer': { name: 'Management', type: 'open-office' },
        },
      },
      {
        id: 'a-1',
        level: 1,
        layoutId: 'plan-3e-verdieping',
        layoutNote: TYPICAL_FLOOR_NOTE,
        rooms: {
          'u19-woonkamer': { name: 'Visitor Lobby', type: 'reception', description: 'Main visitor entrance and badge issuing.' },
          'u19-slaapkamer-a': { name: 'Mail & Logistics', type: 'storage' },
          'u19-slaapkamer-b': { name: 'Facilities', type: 'office' },
          'u19-berging': { name: 'Equipment Store', type: 'storage' },
          'u21-woonkamer': { name: 'Event Space', type: 'meeting-room', description: 'Town halls and all-hands meetings.' },
          'u21-slaapkamer-a': { name: 'Meeting Room Zwolle', type: 'meeting-room' },
          'u21-slaapkamer-b': { name: 'Focus Room 1', type: 'office' },
          'u21-slaapkamer-c': { name: 'Print & Copy 1', type: 'utility' },
          'u21-slaapkamer-d': { name: 'Office 1.21-D', type: 'office' },
          'u23-woonkamer': { name: 'Contact Center', type: 'open-office' },
          'u23-slaapkamer': { name: 'Training Lab', type: 'it-office', description: 'Hands-on lab for onboarding and certification.' },
          'u27-woonkamer': { name: 'Onboarding', type: 'open-office' },
          'u27-slaapkamer-a': { name: 'Office 1.27-A', type: 'office' },
          'u27-slaapkamer-b': { name: 'Meeting Room Arnhem', type: 'meeting-room' },
          'u29-slaapkamer-a': { name: 'Office 1.29-A', type: 'office' },
          'u29-slaapkamer-b': { name: 'Hardware Lab', type: 'it-office', description: 'Imaging, repairs and device staging.' },
          'u29-berging': { name: 'Comms Room 1.29', type: 'network-closet' },
          'u29-keuken': { name: 'Pantry 1.29', type: 'pantry' },
          'u29-woonkamer': { name: 'Partnerships', type: 'open-office' },
          'u31-woonkamer': { name: 'Field Services', type: 'open-office' },
          'u31-slaapkamer-a': { name: 'Parts Store', type: 'storage' },
          'u31-slaapkamer-b': { name: 'Meeting Room Nijmegen', type: 'meeting-room' },
          'u33-slaapkamer': { name: 'Office 1.33', type: 'office' },
          'u33-keuken': { name: 'Canteen', type: 'pantry' },
          'u33-woonkamer': { name: 'Flex Workspace', type: 'open-office', description: 'Hot desks for visiting staff.' },
        },
      },
    ],
  },
  {
    id: 'bld-b',
    code: 'B',
    name: 'Sloterdijk Data Centre',
    address: 'Colocation suite 4',
    city: 'Amsterdam',
    floors: [],
  },
]

/** Default function for rooms the programme does not list, based on the drawing label. */
export function defaultProgram(planLabel: string, unit: string, shapeId: string): RoomProgram {
  const suffix = shapeId.endsWith('-b') ? 'B' : ''
  switch (planLabel) {
    case 'GVKR':
      return { name: `Stair Core ${unit}`, type: 'circulation', description: 'Shared stair and circulation core.' }
    case 'gang':
      return { name: `Corridor ${unit}${suffix}`, type: 'circulation' }
    case 'TR':
      return { name: `Comms Room TR-${unit}`, type: 'network-closet', description: 'Technical room with floor access switching.' }
    case 'berging':
      return { name: `Store ${unit}`, type: 'storage' }
    case 'wc':
      return { name: `WC ${unit}`, type: 'sanitary' }
    default:
      if (planLabel.startsWith('badkamer')) return { name: `Washroom ${unit}`, type: 'sanitary' }
      return { name: `Room ${unit}`, type: 'office' }
  }
}
