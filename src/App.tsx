import { useMemo, useState } from 'react'
import { DEFAULT_CONFIG, type SimConfig } from './engine/types'
import { useSimulation } from './sim/useSimulation'
import { useKeyboardControls } from './sim/useKeyboardControls'
import { SCENARIOS } from './sim/presets'
import { ParamsPanel } from './ui/ParamsPanel'
import { PresetsPanel } from './ui/PresetsPanel'
import { Tabs, type Tab } from './ui/Tabs'
import { TransportDeck } from './ui/TransportDeck'
import { Apparatus, ProtocolSwitch } from './views/Apparatus'
import { hasWebGL } from './views/channelShared'
import type { ChannelMode } from './views/ChannelPanel'
import type { CameraPreset } from './views/channel3d/scene'
import { SpaceTime } from './views/SpaceTime'
import { Measurements } from './views/Measurements'
import { EventLog } from './views/EventLog'
import { CompareView } from './views/CompareView'
import { AnalysisView } from './views/AnalysisView'
import { ConceptsView } from './views/ConceptsView'

export default function App() {
  const [tab, setTab] = useState<Tab>('simulate')
  const [config, setConfig] = useState<SimConfig>(DEFAULT_CONFIG)

  // View choices live here so Simulate and Compare agree: switch to 2D once
  // on a slow lab machine and both views stay in 2D.
  const [webgl] = useState(hasWebGL)
  const [mode, setMode] = useState<ChannelMode>(webgl ? '3d' : '2d')
  const [preset, setPreset] = useState<CameraPreset>('side')
  const view = { mode, onMode: setMode, preset, onPreset: setPreset, webgl }

  // Compare runs both protocols from the same config on one clock. The other
  // tabs keep the single run, so hopping to Concepts and back loses nothing.
  const comparing = tab === 'compare'
  const configs = useMemo<SimConfig[]>(
    () => (comparing ? [{ ...config, protocol: 'GBN' }, { ...config, protocol: 'SR' }] : [config]),
    [comparing, config],
  )
  const sim = useSimulation(configs)
  const live = tab === 'simulate' || tab === 'compare'
  useKeyboardControls(sim, live)
  const snap = sim.snapshots[0]
  const tick = Math.max(0, ...sim.snapshots.map((x) => x.time))

  const update = <K extends keyof SimConfig>(key: K, value: SimConfig[K]) =>
    setConfig((c) => ({ ...c, [key]: value }))

  /** From the Concepts page: load a scenario and jump to where it can be watched. */
  const tryScenario = (scenarioId: string, target: Tab) => {
    const s = SCENARIOS.find((x) => x.id === scenarioId)
    if (s) setConfig((c) => ({ ...s.config, protocol: c.protocol }))
    setTab(target)
  }

  const leftRail = (
    <aside className="flex flex-col gap-6 lg:row-span-2 xl:row-span-1 xl:overflow-y-auto xl:pr-1 [&>*]:shrink-0">
      <PresetsPanel config={config} onPick={(s) => setConfig((c) => ({ ...s.config, protocol: c.protocol }))} />
      <ParamsPanel config={config} onChange={(k, v) => update(k, v)} lossNote={tab === 'analysis'} />
    </aside>
  )

  return (
    <div className="flex min-h-screen flex-col bg-chassis text-ink xl:h-screen">
      <header className="flex flex-wrap items-stretch gap-x-8 border-b border-hair px-5">
        <div className="flex items-center gap-3 py-2.5">
          <Nameplate />
          <div className="leading-tight">
            <h1 className="font-expanded text-[19px] font-bold tracking-[-0.01em] text-ink">Sliding Window</h1>
            <p className="text-[13px] text-graphite">Go-Back-N and Selective Repeat under a lossy link</p>
          </div>
        </div>
        <Tabs value={tab} onChange={setTab} />
      </header>

      {tab === 'concepts' ? (
        <main className="min-h-0 flex-1 overflow-y-auto px-5 py-6">
          <ConceptsView onTry={tryScenario} />
        </main>
      ) : (
        <main
          className={`grid min-h-0 flex-1 gap-x-5 gap-y-5 px-4 py-4 2xl:gap-x-6 2xl:px-5 ${
            // 1024–1279 (older projectors): two columns, readouts under the apparatus.
            // 1280–1535: three columns with slimmer rails. 1536+: the roomy layout.
            tab === 'analysis'
              ? 'lg:grid-cols-[16rem_minmax(0,1fr)] 2xl:grid-cols-[17rem_minmax(0,1fr)]'
              : 'lg:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)_18.5rem] 2xl:grid-cols-[17rem_minmax(0,1fr)_23rem]'
          }`}
        >
          {leftRail}

          {tab === 'simulate' && snap && (
            <>
              {/* Plates keep their natural height; on a short screen the column scrolls instead of squashing them. */}
              <div className="flex min-w-0 flex-col gap-4 xl:overflow-y-auto [&>*]:shrink-0">
                <Apparatus
                  snap={snap}
                  clock={sim.clock}
                  config={config}
                  {...view}
                  heading={<ProtocolSwitch value={config.protocol} onChange={(p) => update('protocol', p)} />}
                />
                <SpaceTime snap={snap} clock={sim.clock} />
              </div>
              <div className="flex min-h-0 flex-col gap-6 max-xl:h-[40rem] xl:overflow-y-auto xl:pr-1">
                <div className="shrink-0">
                  <Measurements snap={snap} config={config} />
                </div>
                <EventLog events={snap.events} tick={snap.time} className="min-h-[15rem]" />
              </div>
            </>
          )}

          {comparing && sim.snapshots.length === 2 && (
            <CompareView gbn={sim.snapshots[0]} sr={sim.snapshots[1]} clock={sim.clock} config={config} view={view} />
          )}

          {tab === 'analysis' && <AnalysisView config={config} />}
        </main>
      )}

      {live && <TransportDeck sim={sim} tick={tick} />}
    </div>
  )
}

/**
 * The mark: a window bracket over a row of frames, drawn in the page's own
 * vocabulary (green acknowledged, blue in flight, grey waiting).
 */
function Nameplate() {
  return (
    <svg width={34} height={34} viewBox="0 0 32 32" aria-hidden>
      <rect x="1" y="11" width="6" height="10" rx="1.5" fill="#16a34a" />
      <rect x="9.5" y="11" width="6" height="10" rx="1.5" fill="#2563eb" />
      <rect x="17" y="11" width="6" height="10" rx="1.5" fill="#2563eb" />
      <rect x="25.5" y="11" width="5.5" height="10" rx="1.5" fill="#cbd5e1" />
      <rect x="7.8" y="7.3" width="17" height="17.4" rx="2.5" fill="none" stroke="#17202a" strokeWidth="2.4" />
    </svg>
  )
}
