import { useMemo, useState } from 'react'
import { getLayout } from '../data/layout/layouts'
import { repository } from '../data/repository'
import { ROOM_TYPE_LABEL } from '../domain/meta'
import { roomStatus } from '../domain/insights'
import { formatArea } from '../lib/format'
import { useAppStore } from '../store/appStore'
import { RoomStatusBadge } from '../ui/common/Status'
import styles from './Page.module.css'

export function LocationsView() {
  const buildingId = useAppStore((s) => s.buildingId)
  const selectRoom = useAppStore((s) => s.selectRoom)
  const setView = useAppStore((s) => s.setView)
  const floors = repository.floors(buildingId)
  const [floorFilter, setFloorFilter] = useState<string | 'all'>('all')
  const [equippedOnly, setEquippedOnly] = useState(true)

  const rows = useMemo(
    () =>
      floors
        .filter((f) => floorFilter === 'all' || f.id === floorFilter)
        .flatMap((f) => repository.rooms(f.id).map((room) => ({ room, floor: f })))
        .filter(({ room }) => !equippedOnly || room.deviceIds.length > 0)
        .sort((a, b) => b.floor.level - a.floor.level || a.room.number.localeCompare(b.room.number)),
    [floors, floorFilter, equippedOnly],
  )

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <header className={styles.head}>
          <div className={styles.headText}>
            <span className="eyebrow">Locations</span>
            <h1 className={styles.title}>Rooms</h1>
            <p className={styles.lede}>Rooms reconstructed from the architectural drawing, with their location IDs and equipment. Select a room to open it on the floorplan.</p>
          </div>
        </header>
        <div className={styles.toolbar}>
          <div className="segmented" data-size="sm" role="radiogroup" aria-label="Floor">
            <button role="radio" aria-checked={floorFilter === 'all'} onClick={() => setFloorFilter('all')}>
              All floors
            </button>
            {floors.map((f) => (
              <button key={f.id} role="radio" aria-checked={floorFilter === f.id} onClick={() => setFloorFilter(f.id)}>
                {f.name}
              </button>
            ))}
          </div>
          <button className="chip" aria-pressed={equippedOnly} onClick={() => setEquippedOnly((v) => !v)}>
            Only rooms with equipment
          </button>
          <span className={styles.meta}>{rows.length} rooms</span>
        </div>
        <div className={styles.card}>
          <div className={styles.tableScroll}>
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Room</th>
                  <th scope="col">Number</th>
                  <th scope="col">Location ID</th>
                  <th scope="col">Type</th>
                  <th scope="col">Floor</th>
                  <th scope="col">Area</th>
                  <th scope="col">Devices</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ room, floor }) => {
                  const open = () => {
                    selectRoom(room.id, { focus: true })
                    setView('floorplan')
                  }
                  return (
                    <tr key={room.id} tabIndex={0} onClick={open} onKeyDown={(e) => e.key === 'Enter' && open()}>
                      <td>{room.name}</td>
                      <td className="mono">{room.number}</td>
                      <td className="mono">{room.locationCode}</td>
                      <td>{ROOM_TYPE_LABEL[room.type]}</td>
                      <td>{floor.name}</td>
                      <td>{formatArea(getLayout(floor.layoutId).rooms[room.shapeId].area)}</td>
                      <td>{room.deviceIds.length}</td>
                      <td>
                        <RoomStatusBadge status={roomStatus(repository.devicesInRoom(room.id))} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
