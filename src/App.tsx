import { useMemo, useState } from 'react'
import { DEFAULT_CONFIG, type SimConfig } from './engine/types'
import { useSimulation } from './sim/useSimulation'
import { useKeyboardControls } from './sim/useKeyboardControls'
import { SCENARIOS } from './sim/presets'
import { Hero } from './ui/Hero'
import { Icon } from './ui/icons'
import { ParamsPanel } from './ui/ParamsPanel'
import { PresetsPanel } from './ui/PresetsPanel'
import { Tabs, type Tab } from './ui/Tabs'
import { TransportDeck } from './ui/TransportDeck'
import { Apparatus, ProtocolBar } from './views/Apparatus'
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

  /** The page itself scrolls, so a new screen has to start from its own top. */
  const show = (t: Tab) => {
    setTab(t)
    window.scrollTo(0, 0)
  }

  /** From the Concepts page: load a scenario and jump to where it can be watched. */
  const tryScenario = (scenarioId: string, target: Tab) => {
    const s = SCENARIOS.find((x) => x.id === scenarioId)
    if (s) setConfig((c) => ({ ...s.config, protocol: c.protocol }))
    show(target)
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-primary-container bg-primary px-6 py-2.5 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-secondary">
            <Icon name="window" size={20} />
          </div>
          <div>
            <h1 className="font-display text-title-md leading-tight">Sliding Window</h1>
            <p className="text-label-sm text-inverse-primary">Go-Back-N &amp; Selective Repeat under a lossy link</p>
          </div>
        </div>
        <Tabs value={tab} onChange={show} />
        <div className="hidden items-center gap-2 rounded-full border border-secondary bg-primary-container px-3 py-1.5 text-label-sm xl:flex">
          <Icon name="screen" size={16} className="text-inverse-primary" />
          Projector Lab
        </div>
      </header>

      {tab === 'simulate' && <Hero onCompare={() => show('compare')} />}

      {tab === 'concepts' ? (
        <main className="flex-1 p-6">
          <ConceptsView onTry={tryScenario} />
        </main>
      ) : (
        <main
          className={`grid flex-1 items-start gap-5 p-5 ${
            // 1024-1279 (older projectors): two columns, readouts under the stage.
            // 1280-1535: three columns with slimmer rails. 1536+: the design's own widths.
            tab === 'analysis'
              ? 'lg:grid-cols-[17.25rem_minmax(0,1fr)]'
              : 'lg:grid-cols-[16.5rem_minmax(0,1fr)] xl:grid-cols-[16.5rem_minmax(0,1fr)_18rem] 2xl:grid-cols-[17.25rem_minmax(0,1fr)_20rem]'
          }`}
        >
          <aside aria-label="Controls" className="flex flex-col gap-5 lg:max-xl:row-span-2">
            <PresetsPanel config={config} onPick={(s) => setConfig((c) => ({ ...s.config, protocol: c.protocol }))} />
            <ParamsPanel config={config} onChange={(k, v) => update(k, v)} swept={tab === 'analysis'} />
          </aside>

          {tab === 'simulate' && snap && (
            <>
              <div className="flex min-w-0 flex-col gap-4">
                <ProtocolBar value={config.protocol} onChange={(p) => update('protocol', p)} />
                <Apparatus snap={snap} clock={sim.clock} config={config} {...view} />
                <SpaceTime snap={snap} clock={sim.clock} />
              </div>
              <aside aria-label="Readouts" className="flex min-w-0 flex-col gap-5">
                <Measurements snap={snap} config={config} />
                <EventLog events={snap.events} tick={snap.time} />
              </aside>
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
