import { Map } from 'lucide-react'
import { NAV_ITEMS } from '../navigation'
import { useAppStore } from '../store/appStore'
import styles from './Page.module.css'
import own from './PlannedView.module.css'

const PLANNED: Record<'maintenance' | 'settings', { lede: string; scope: string[] }> = {
  maintenance: {
    lede: 'Planned module. Maintenance scheduling and work orders will build on the same device records the floorplan uses.',
    scope: [
      'Maintenance calendar per device, driven by the lastMaintenance field',
      'Work orders linked to a device and its room (location ID)',
      'Warranty renewal queue from warrantyExpiration',
      'Field-technician route on the 3D floorplan',
    ],
  },
  settings: {
    lede: 'Planned module. Settings will configure data sources and floorplan imports once a real asset-management backend is connected.',
    scope: [
      'Data source: replace the demo repository with an API (see .env.example)',
      'Floorplan import: upload drawings and calibrate scale',
      'Room programme editor: assign functions to drawn rooms',
      'User roles and notification rules',
    ],
  },
}

export function PlannedView({ view }: { view: 'maintenance' | 'settings' }) {
  const setView = useAppStore((s) => s.setView)
  const item = NAV_ITEMS.find((n) => n.id === view)!
  const content = PLANNED[view]
  const Icon = item.icon
  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <div className={own.panel}>
          <span className={own.icon} aria-hidden="true">
            <Icon />
          </span>
          <span className={own.tag}>Not part of this release</span>
          <h1 className={styles.title}>{item.label}</h1>
          <p className={styles.lede}>{content.lede}</p>
          <ul className={own.scope}>
            {content.scope.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <button className="btn" data-variant="primary" onClick={() => setView('floorplan')}>
            <Map />
            Open floorplan
          </button>
        </div>
      </div>
    </div>
  )
}
