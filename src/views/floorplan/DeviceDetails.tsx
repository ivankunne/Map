import { Check, Copy, Focus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { repository } from '../../data/repository'
import { CATEGORY_LABEL } from '../../domain/meta'
import { warrantyState } from '../../domain/insights'
import type { Device } from '../../domain/types'
import { daysSince, formatDate, relativeDays } from '../../lib/format'
import { useAppStore } from '../../store/appStore'
import { RACK_UNITS } from '../../scene/equipment/dimensions'
import { CategoryIcon } from '../../ui/common/icons'
import { StatusBadge } from '../../ui/common/Status'
import styles from './Inspector.module.css'

function CopyValue({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <span className={styles.copyRow}>
      <span className="mono">{value}</span>
      <button
        className="icon-btn"
        data-size="sm"
        aria-label={`Copy ${label}`}
        title={`Copy ${label}`}
        onClick={() => {
          navigator.clipboard
            ?.writeText(value)
            .then(() => {
              setCopied(true)
              window.setTimeout(() => setCopied(false), 1400)
            })
            .catch(() => setCopied(false))
        }}
      >
        {copied ? <Check /> : <Copy />}
      </button>
    </span>
  )
}

/** Human description of where the device physically sits. */
function mountDescription(device: Device): string | null {
  const placement = repository.placement(device.id)
  if (!placement) return null
  const fixture = repository.fixture(placement.fixtureId)
  if (!fixture) return null
  switch (fixture.kind) {
    case 'rack':
    case 'wall-rack': {
      const u = Number(placement.slot)
      const size = RACK_UNITS[device.category] ?? 1
      const racks = repository.fixtures(repository.room(device.roomId)!.floorId).filter((f) => f.roomId === fixture.roomId && f.kind === fixture.kind)
      const name = fixture.kind === 'rack' ? `Rack R${racks.indexOf(fixture) + 1}` : 'Wall cabinet'
      return `${name}, U${u}${size > 1 ? `–U${u + size - 1}` : ''}`
    }
    case 'desk':
      return 'Workstation desk'
    case 'shelf':
      return `Storage shelf, level ${(Number(placement.slot) % 3) + 1}`
    case 'ceiling':
      return 'Ceiling mounted'
    case 'wall-mount':
      return 'Display stand'
    default:
      return 'Floor standing'
  }
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </>
  )
}

export function DeviceDetails({ device }: { device: Device }) {
  const selectRoom = useAppStore((s) => s.selectRoom)
  const requestCamera = useAppStore((s) => s.requestCamera)
  const room = repository.room(device.roomId)!
  const floor = repository.floor(room.floorId)!
  const warranty = warrantyState(device)
  const maintained = daysSince(device.lastMaintenance)
  const networked = Boolean(device.ipAddress)
  const mount = mountDescription(device)
  const tone = device.lifecycle === 'spare' ? 'unknown' : device.status

  return (
    <div className={styles.body}>
      <header className={styles.deviceHead}>
        <span className={styles.deviceIcon} data-tone={tone}>
          <CategoryIcon category={device.category} />
        </span>
        <div className={styles.deviceHeadText}>
          <span className="eyebrow">
            {CATEGORY_LABEL[device.category]} · <span className="mono">{device.assetTag}</span>
          </span>
          <h2 className={`${styles.title} mono`}>{device.name}</h2>
          <span className={styles.model}>
            {device.manufacturer} {device.model}
          </span>
        </div>
      </header>
      <div className={styles.badges}>
        <StatusBadge status={device.status} device={device} />
        <button className="btn" data-size="sm" onClick={() => requestCamera({ kind: 'focus-device', deviceId: device.id })}>
          <Focus />
          Locate in 3D
        </button>
      </div>

      {device.notes && (
        <p className={styles.notes} data-tone={tone}>
          {device.notes}
        </p>
      )}

      <section className={styles.section} aria-labelledby="dev-identity">
        <h3 id="dev-identity" className={styles.sectionTitle}>
          Identity
        </h3>
        <dl className={styles.facts}>
          <Fact label="Category">{CATEGORY_LABEL[device.category]}</Fact>
          <Fact label="Manufacturer">{device.manufacturer}</Fact>
          <Fact label="Model">{device.model}</Fact>
          <Fact label="Asset tag">
            <CopyValue value={device.assetTag} label="asset tag" />
          </Fact>
          <Fact label="Serial number">
            <CopyValue value={device.serialNumber} label="serial number" />
          </Fact>
          {device.operatingSystem && <Fact label="Operating system">{device.operatingSystem}</Fact>}
          {device.firmware && <Fact label="Firmware">{device.firmware}</Fact>}
        </dl>
      </section>

      <section className={styles.section} aria-labelledby="dev-network">
        <h3 id="dev-network" className={styles.sectionTitle}>
          Network
        </h3>
        {networked ? (
          <dl className={styles.facts}>
            <Fact label="IP address">
              <CopyValue value={device.ipAddress!} label="IP address" />
            </Fact>
            <Fact label="MAC address">
              <CopyValue value={device.macAddress!} label="MAC address" />
            </Fact>
            {device.hostname && (
              <Fact label="Hostname">
                <span className={`mono ${styles.breakable}`}>{device.hostname}</span>
              </Fact>
            )}
          </dl>
        ) : (
          <p className={styles.empty}>{device.lifecycle === 'spare' ? 'Not connected — device is in the spare pool.' : 'Passive device — no network interface.'}</p>
        )}
      </section>

      <section className={styles.section} aria-labelledby="dev-assignment">
        <h3 id="dev-assignment" className={styles.sectionTitle}>
          Assignment &amp; location
        </h3>
        <dl className={styles.facts}>
          <Fact label="Assigned to">{device.assignedUser ?? 'Unassigned'}</Fact>
          <Fact label="Room">
            <button className={styles.link} onClick={() => selectRoom(room.id)}>
              {room.name}
            </button>{' '}
            <span className={styles.muted}>{room.number}</span>
          </Fact>
          <Fact label="Location ID">
            <span className="mono">{room.locationCode}</span>
          </Fact>
          <Fact label="Floor">{floor.name}</Fact>
          {mount && <Fact label="Position">{mount}</Fact>}
        </dl>
      </section>

      <section className={styles.section} aria-labelledby="dev-lifecycle">
        <h3 id="dev-lifecycle" className={styles.sectionTitle}>
          Lifecycle
        </h3>
        <dl className={styles.facts}>
          <Fact label="Purchased">{formatDate(device.purchaseDate)}</Fact>
          <Fact label="Warranty until">
            <span className={styles.inline}>
              {formatDate(device.warrantyExpiration)}
              <span className={styles.pill} data-state={warranty.state}>
                {warranty.state === 'expired' ? `Expired ${relativeDays(warranty.days)}` : warranty.state === 'expiring' ? `Expires ${relativeDays(warranty.days)}` : 'Active'}
              </span>
            </span>
          </Fact>
          <Fact label="Last maintenance">
            {formatDate(device.lastMaintenance)} <span className={styles.muted}>({relativeDays(-maintained)})</span>
          </Fact>
        </dl>
      </section>
    </div>
  )
}
