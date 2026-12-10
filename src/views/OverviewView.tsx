import { ArrowRight } from 'lucide-react'
import { useMemo } from 'react'
import { repository } from '../data/repository'
import { CATEGORY_LABEL, STATUS_LABEL } from '../domain/meta'
import { deviceStats, warrantyState } from '../domain/insights'
import type { DeviceStatus } from '../domain/types'
import { formatDate, plural, relativeDays } from '../lib/format'
import { useAppStore } from '../store/appStore'
import { CategoryIcon } from '../ui/common/icons'
import { StatusDot } from '../ui/common/Status'
import { HealthBar, StatCards } from '../ui/dashboard/StatCards'
import { statsDetail } from '../ui/dashboard/statsDetail'
import styles from './Page.module.css'
import own from './OverviewView.module.css'

const SEVERITY: Record<DeviceStatus, number> = { offline: 0, warning: 1, unknown: 2, online: 3 }
const INFRA = new Set(['server', 'storage', 'switch', 'router', 'firewall', 'ups', 'access-point'])

export function OverviewView() {
  const buildingId = useAppStore((s) => s.buildingId)
  const setFloor = useAppStore((s) => s.setFloor)
  const setView = useAppStore((s) => s.setView)
  const selectDevice = useAppStore((s) => s.selectDevice)
  const building = repository.building(buildingId)!
  const floors = repository.floors(buildingId)

  const data = useMemo(() => {
    const devices = floors.flatMap((f) => repository.devicesOnFloor(f.id))
    const deployed = devices.filter((d) => d.lifecycle === 'deployed')
    const issues = deployed.filter((d) => d.status !== 'online').sort((a, b) => SEVERITY[a.status] - SEVERITY[b.status] || a.name.localeCompare(b.name))
    const warranty = deployed
      .filter((d) => INFRA.has(d.category) && warrantyState(d).state !== 'active')
      .sort((a, b) => a.warrantyExpiration.localeCompare(b.warrantyExpiration))
    return { stats: deviceStats(devices), detail: statsDetail(devices), issues, warranty }
  }, [floors])

  const open = (id: string) => selectDevice(id, { focus: true, navigate: true })

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <header className={styles.head}>
          <div className={styles.headText}>
            <span className="eyebrow">
              {building.name} · {building.address}
            </span>
            <h1 className={styles.title}>Overview</h1>
            <p className={styles.lede}>Health of every registered device across {plural(floors.length, 'floor')}. The cards filter the floorplan when you open it.</p>
          </div>
        </header>

        <StatCards stats={data.stats} detail={data.detail} />

        <ul className={own.floors}>
          {floors.map((f) => {
            const devices = repository.devicesOnFloor(f.id)
            const s = deviceStats(devices)
            return (
              <li key={f.id}>
                <button
                  className={own.floorCard}
                  onClick={() => {
                    setFloor(f.id)
                    setView('floorplan')
                  }}
                >
                  <span className={own.floorTop}>
                    <span className={own.floorName}>{f.name}</span>
                    <ArrowRight aria-hidden="true" />
                  </span>
                  <span className={own.floorNumbers}>
                    <strong>{s.total}</strong> devices · {s.servers} servers · {s.network} network
                  </span>
                  <HealthBar stats={s} />
                  <span className={own.floorFoot}>
                    {s.offline > 0 && <span>{s.offline} offline</span>}
                    {s.attention > 0 && <span>{s.attention} need attention</span>}
                    {s.offline + s.attention === 0 && <span>All operational</span>}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>

        <div className={styles.grid2}>
          <section className={styles.card} aria-labelledby="ov-issues">
            <div className={styles.sectionHead}>
              <h2 id="ov-issues" className={styles.sectionTitle}>
                Open issues
              </h2>
              <span className={styles.meta}>{data.issues.length}</span>
            </div>
            <ul className={own.list}>
              {data.issues.slice(0, 10).map((d) => {
                const room = repository.room(d.roomId)!
                return (
                  <li key={d.id}>
                    <button className={own.row} onClick={() => open(d.id)}>
                      <CategoryIcon category={d.category} className={own.rowIcon} />
                      <span className={own.rowMain}>
                        <span className="mono">{d.name}</span>
                        <span className={own.rowSub}>{d.notes}</span>
                      </span>
                      <span className={own.rowSide}>
                        <StatusDot status={d.status} /> {STATUS_LABEL[d.status]}
                        <span className={own.rowSub}>{room.name}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>

          <section className={styles.card} aria-labelledby="ov-warranty">
            <div className={styles.sectionHead}>
              <h2 id="ov-warranty" className={styles.sectionTitle}>
                Infrastructure warranty
              </h2>
              <span className={styles.meta}>{data.warranty.length} expired or expiring</span>
            </div>
            <ul className={own.list}>
              {data.warranty.slice(0, 10).map((d) => {
                const w = warrantyState(d)
                return (
                  <li key={d.id}>
                    <button className={own.row} onClick={() => open(d.id)}>
                      <CategoryIcon category={d.category} className={own.rowIcon} />
                      <span className={own.rowMain}>
                        <span className="mono">{d.name}</span>
                        <span className={own.rowSub}>
                          {CATEGORY_LABEL[d.category]} · {d.manufacturer} {d.model}
                        </span>
                      </span>
                      <span className={own.rowSide}>
                        <span className={own.warranty} data-state={w.state}>
                          {w.state === 'expired' ? 'Expired' : 'Expires'} {relativeDays(w.days)}
                        </span>
                        <span className={own.rowSub}>{formatDate(d.warrantyExpiration)}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}
