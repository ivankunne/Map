# IT Infrastructure — 3D floorplan

An interactive 3D map of a building's IT infrastructure. You can explore the floor, click rooms and devices to inspect them, search the asset inventory and filter by type, status or room.

The geometry is reconstructed from the architectural drawing in this folder, `ontwerp-plattegrond-1.jpg` (sheet 1.11, *Plattegrond 3e verdieping nieuw*). It is not an invented layout.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build
npm run lint
```

## How the floorplan was reconstructed

| Layer | Source | File |
|---|---|---|
| Walls | Extracted from the raster drawing. Ink pixels are thresholded, and a 4 px morphological opening removes text, door swings, stairs and dimension lines, leaving only the solid walls. The remaining mask is then merged into rectangles. | `scripts/extract_walls.py` → `src/data/layout/plan-3e-verdieping.walls.json` |
| Rooms | 52 polygons traced in **plan-pixel coordinates**, so each one can be checked directly against the sheet. Each keeps its original label (woning, slaapkamer, GVKR, …) and VBR area. | `src/data/layout/plan-3e-verdieping.json` |
| Scale | 52.3 px/m, derived from the 6,250 mm unit module on the dimension chain. | same file, `calibration` |

Use **Overlay original drawing** (image icon in the view toolbar) to see the source sheet underneath the 3D model.

To regenerate the walls (requires Python with `opencv-python` and `numpy`):

```bash
npm run extract:walls
```

Floors 1 and 2 reuse the 3rd-floor geometry, because only one sheet was supplied. The UI says so on those floors. Adding a floor's own drawing means adding a layout file and pointing that floor's `layoutId` at it.

## Navigating many rooms

The UI is built for floors with many small rooms and for touch screens:

- **Forgiving picking** (`src/scene/PickSurface.tsx`). Every hit on a wall, desk or floor resolves to the room under that ground point, so there are no dead zones. A click in an empty room (corridor, stair core, washroom) snaps to an equipped room within 0.5 m (mouse) or 1.1 m (touch). Hover uses the same rule, so the highlight always shows what a click will select.
- **Devices are pickable only when zoomed in**, so tiny monitors at overview zoom don't steal room clicks.
- **Clickable room labels**, which stay readable through collision culling.
- **"Not the right room?"**: after a 3D pick, the panel lists the rooms closest to the pick point, so a mis-tap takes one tap to fix. Otherwise it lists adjacent rooms.
- **Room list** (Rooms button): searchable and grouped by zone. Hovering a row highlights the room in 3D; zone headers frame the whole zone.
- **Previous / next room** buttons, or the ← → keys, step through equipped rooms. Global search finds rooms as well as devices.
- **Mobile**: compact stats and a single swipeable filter row. Top-down view by default. One finger pans, two fingers pinch-zoom and rotate. Room details open as a bottom sheet at peek height (tap or swipe the handle to expand), with the camera lifting the room above the sheet. Touch targets are 44 px on coarse pointers.

## Architecture

```
src/
  domain/        Types (Room, Device, Fixture, DevicePlacement), labels, derived insights (stats, room health, search, filters)
  data/
    layout/      Plan geometry (plan px → metres); one module per drawing
    seed/        Deterministic demo-data generator (space programme, hardware catalogue, fixture planner)
    repository.ts  AssetRepository interface + in-memory implementation  ← the backend seam
  store/         Zustand store shared by the UI and the 3D scene (selection, hover, filters, view options, camera requests)
  scene/         React Three Fiber: building shell, room floors, equipment models, camera rig, label projector
  ui/, views/    App shell, dashboard cards, inspector, inventory / locations / overview pages
  styles/tokens.css  Every visual value, including the 3D scene colours (light + dark)
```

Key separations:

- **Descriptive vs spatial data.** `Device` and `Room` hold no coordinates. Positions live in the layout (room shapes) and in `Fixture` + `DevicePlacement` records (desk, rack + U slot, shelf, ceiling).
- **UI vs 3D.** UI and scene never import each other; both read and write the store. Camera moves are requests (`requestCamera`) that the scene's `CameraRig` consumes.
- **Tokens.** The 3D palette is read from `--scene-*` CSS variables at runtime, so changing the theme or brand means editing `tokens.css` only.

### Connecting a real asset system

Implement `AssetRepository` (`src/data/repository.ts`) against your API — `VITE_ASSET_API_URL` is reserved in `.env.example`. Device positions can come from a placements endpoint, or be generated with the same `RoomPlanner` used for the demo. Statistics, search and room health are pure functions over `Device[]` in `src/domain/insights.ts` and need no changes.

## Notes

- `three` is pinned to `0.182.x`. React Three Fiber 9 still uses `THREE.Clock`, which logs a deprecation warning from r183 onwards. Unpin it once R3F 10 is stable.
- Maintenance and Settings are clearly marked as planned modules. Every control in the shipped views is functional.
- The canvas renders on demand: no GPU work while idle.
