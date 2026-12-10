import { Focus } from 'lucide-react'
import { getLayout } from '../../data/layout/layouts'
import { repository } from '../../data/repository'
import { CATEGORY_GROUP, CATEGORY_LABEL, ROOM_TYPE_LABEL } from '../../domain/meta'
import { matchesFilters, roomStatus } from '../../domain/insights'
import type { Room } from '../../domain/types'
import { formatArea } from '../../lib/format'
import { useAppStore } from '../../store/appStore'
import { CategoryIcon } from '../../ui/common/icons'
import { RoomStatusBadge, StatusBadge } from '../../ui/common/Status'
import styles from './Inspector.module.css'

export function RoomDetails({ room }: { room: Room }) {
  const filters = useAppStore((s) => s.filters)
  const selectDevice = useAppStore((s) => s.selectDevice)
  const setHover = useAppStore((s) => s.setHover)
  const requestCamera = useAppStore((s) => s.requestCamera)

  const devices = repository.devicesInRoom(room.id)
  const floor = repository.floor(room.floorId)!
  const shape = getLayout(floor.layoutId).rooms[room.shapeId]
  const count = (group: string) => devices.filter((d) => CATEGORY_GROUP[d.category] === group).length
  const kpis = [
    { label: 'Devices', value: devices.length },
    { label: 'Computers', value: count('computer') },
    { label: 'Network', value: count('network') },
    { label: 'Servers', value: count('server') },
  ]

  return (
    <div className={styles.body}>
      <header className={styles.head}>
        <span className="eyebrow">
          Room {room.number} · <span className="mono">{room.locationCode}</span>
        </span>
        <h2 className={styles.title}>{room.name}</h2>
        <div className={styles.badges}>
          <span className={styles.typeBadge}>{ROOM_TYPE_LABEL[room.type]}</span>
          <RoomStatusBadge status={roomStatus(devices)} />
        </div>
        <p className={styles.description}>{room.description}</p>
      </header>

      <ul className={styles.kpis}>
        {kpis.map((k) => (
          <li key={k.label}>
            <span className={styles.kpiValue}>{k.value}</span>
            <span className={styles.kpiLabel}>{k.label}</span>
          </li>
        ))}
      </ul>

      <section className={styles.section} aria-labelledby="room-facts">
        <h3 id="room-facts" className={styles.sectionTitle}>
          Location
        </h3>
        <dl className={styles.facts}>
          <dt>Room type</dt>
          <dd>{ROOM_TYPE_LABEL[room.type]}</dd>
          <dt>Floor</dt>
          <dd>{floor.name}</dd>
          <dt>Location ID</dt>
          <dd className="mono">{room.locationCode}</dd>
          <dt>Area</dt>
          <dd>
            {formatArea(shape.area)}
            {room.planReference.area !== undefined && <span className={styles.muted}> · drawing VBR {formatArea(room.planReference.area)}</span>}
          </dd>
          <dt>Drawing ref.</dt>
          <dd>
            woning {room.planReference.unit}-3 · <em>{room.planReference.label}</em>
          </dd>
        </dl>
        <button className="btn" data-size="sm" onClick={() => requestCamera({ kind: 'focus-room', roomId: room.id })}>
          <Focus />
          Zoom to room
        </button>
      </section>

      <section className={styles.section} aria-labelledby="room-equipment">
        <h3 id="room-equipment" className={styles.sectionTitle}>
          Equipment <span className={styles.count}>{devices.length}</span>
        </h3>
        {devices.length === 0 ? (
          <p className={styles.empty}>No IT equipment is registered in this room.</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Device</th>
                  <th scope="col">Type</th>
                  <th scope="col">Asset ID</th>
                  <th scope="col">IP address</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((d) => (
                  <tr
                    key={d.id}
                    tabIndex={0}
                    data-dimmed={!matchesFilters(d, filters) || undefined}
                    onClick={() => selectDevice(d.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        selectDevice(d.id)
                      }
                    }}
                    onMouseEnter={() => setHover({ kind: 'device', id: d.id })}
                    onMouseLeave={() => setHover(null)}
                  >
                    <td>
                      <span className={styles.deviceCell}>
                        <CategoryIcon category={d.category} className={styles.rowIcon} />
                        <span className="mono">{d.name}</span>
                      </span>
                    </td>
                    <td>{CATEGORY_LABEL[d.category]}</td>
                    <td className="mono">{d.assetTag}</td>
                    <td className="mono">{d.ipAddress ?? '—'}</td>
                    <td>
                      <StatusBadge status={d.status} device={d} size="sm" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
