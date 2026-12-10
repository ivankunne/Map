import { lazy, Suspense, useEffect, useState } from 'react'
import styles from './App.module.css'
import { viewFromHash } from './navigation'
import { useAppStore, type ViewId } from './store/appStore'
import { Sidebar } from './ui/shell/Sidebar'
import { TopBar } from './ui/shell/TopBar'
import { InventoryView } from './views/InventoryView'
import { LocationsView } from './views/LocationsView'
import { OverviewView } from './views/OverviewView'
import { PlannedView } from './views/PlannedView'

const FloorplanView = lazy(() => import('./views/FloorplanView'))

/** Keeps the active view and the URL hash in sync (#/floorplan, #/devices, …). */
function useHashRouting() {
  useEffect(() => {
    const fromHash = viewFromHash(window.location.hash)
    if (fromHash) useAppStore.getState().setView(fromHash)
    else window.history.replaceState(null, '', `#/${useAppStore.getState().view}`)

    const onHash = () => {
      const view = viewFromHash(window.location.hash)
      if (view && view !== useAppStore.getState().view) useAppStore.getState().setView(view)
    }
    window.addEventListener('hashchange', onHash)
    const unsubscribe = useAppStore.subscribe((s, prev) => {
      if (s.view !== prev.view && viewFromHash(window.location.hash) !== s.view) window.location.hash = `#/${s.view}`
    })
    return () => {
      window.removeEventListener('hashchange', onHash)
      unsubscribe()
    }
  }, [])
}

function ViewOutlet({ view }: { view: ViewId }) {
  switch (view) {
    case 'floorplan':
      return (
        <Suspense fallback={<div className={styles.loading}>Loading floorplan…</div>}>
          <FloorplanView />
        </Suspense>
      )
    case 'overview':
      return <OverviewView />
    case 'devices':
    case 'servers':
    case 'network':
      return <InventoryView key={view} preset={view} />
    case 'locations':
      return <LocationsView />
    case 'maintenance':
    case 'settings':
      return <PlannedView view={view} />
  }
}

export default function App() {
  const view = useAppStore((s) => s.view)
  const [navOpen, setNavOpen] = useState(false)
  useHashRouting()

  return (
    <div className={styles.shell}>
      <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />
      <div className={styles.main}>
        <TopBar onOpenNav={() => setNavOpen(true)} />
        <main className={styles.content} id="main">
          <ViewOutlet view={view} />
        </main>
      </div>
    </div>
  )
}
