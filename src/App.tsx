import { useMemo, useState } from 'react'
import { DEFAULT_CONFIG, type SimConfig } from './engine/types'
import { useSimulation } from './sim/useSimulation'
import { useKeyboardControls } from './sim/useKeyboardControls'
import { SCENARIOS } from './sim/presets'
import { ControlBar } from './ui/ControlBar'
import { ParamsPanel } from './ui/ParamsPanel'
import { Legend } from './ui/Legend'
import { PresetsPanel } from './ui/PresetsPanel'
import { Tabs, type Tab } from './ui/Tabs'
import { SenderStrip, ReceiverStrip } from './views/WindowStrips'
import { ChannelPanel } from './views/ChannelPanel'
import { SpaceTime } from './views/SpaceTime'
import { Measurements } from './views/Measurements'
import { EventLog } from './views/EventLog'
import { CompareView } from './views/CompareView'
import { AnalysisView } from './views/AnalysisView'
import { ConceptsView } from './views/ConceptsView'

export default function App() {
  const [tab, setTab] = useState<Tab>('simulate')
  const [config, setConfig] = useState<SimConfig>(DEFAULT_CONFIG)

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

  const update = <K extends keyof SimConfig>(key: K, value: SimConfig[K]) =>
    setConfig((c) => ({ ...c, [key]: value }))

  /** From the Concepts page: load a scenario and jump to where it can be watched. */
  const tryScenario = (scenarioId: string, target: Tab) => {
    const s = SCENARIOS.find((x) => x.id === scenarioId)
    if (s) setConfig((c) => ({ ...s.config, protocol: c.protocol }))
    setTab(target)
  }

  const sidebar = (
    <aside className="flex flex-col gap-3 lg:row-span-2 xl:row-span-1 xl:overflow-y-auto [&>*]:shrink-0">
      <PresetsPanel config={config} onPick={(s) => setConfig((c) => ({ ...s.config, protocol: c.protocol }))} />
      <ParamsPanel config={config} onChange={(k, v) => update(k, v)} lossNote={tab === 'analysis'} />
      {live && <Legend />}
      {live && (
        <p className="px-1 text-xs text-slate-500">
          Keys: <b>Space</b> play/pause · <b>→</b> step · <b>E</b> run to end · <b>R</b> reset
        </p>
      )}
    </aside>
  )

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 text-slate-900 xl:h-screen">
      <header className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-slate-200 bg-white px-4 py-2">
        <div className="leading-tight">
          <h1 className="text-xl font-extrabold tracking-tight text-violet-800">Sliding Window Simulator</h1>
          <p className="text-sm text-slate-600">Go-Back-N vs Selective Repeat · flow & error control</p>
        </div>
        <Tabs value={tab} onChange={setTab} />
        {live && (
          // Below 2xl the controls get a row of their own rather than squeezing into one with the title.
          <div className="min-w-0 basis-full 2xl:basis-0 2xl:flex-1">
            <ControlBar
              sim={sim}
              protocol={comparing ? undefined : config.protocol}
              onProtocol={comparing ? undefined : (p) => update('protocol', p)}
              tick={Math.max(0, ...sim.snapshots.map((x) => x.time))}
            />
          </div>
        )}
      </header>

      {tab === 'concepts' ? (
        <main className="min-h-0 flex-1 overflow-y-auto p-3">
          <ConceptsView onTry={tryScenario} />
        </main>
      ) : (
        <main
          className={`grid min-h-0 flex-1 gap-3 p-3 ${
            // 1024–1279 (older projectors): two columns, details under the main view.
            // 1280–1535: three columns with slimmer sides. 1536+: the roomy layout.
            tab === 'analysis'
              ? 'lg:grid-cols-[15rem_minmax(0,1fr)] 2xl:grid-cols-[16rem_minmax(0,1fr)]'
              : 'lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)_20rem] 2xl:grid-cols-[16rem_minmax(0,1fr)_24rem]'
          }`}
        >
          {sidebar}

          {tab === 'simulate' && snap && (
            <>
              {/* Panels must keep their natural height; on a short screen the column scrolls instead of squashing them. */}
              <div className="flex min-w-0 flex-col gap-3 xl:overflow-y-auto [&>*]:shrink-0">
                <SenderStrip snap={snap} clock={sim.clock} windowSize={config.windowSize} timeout={config.timeout} />
                <ChannelPanel snap={snap} clock={sim.clock} timeout={config.timeout} />
                <ReceiverStrip snap={snap} windowSize={config.windowSize} />
                <SpaceTime snap={snap} clock={sim.clock} />
              </div>
              <div className="flex min-h-0 flex-col gap-3 max-xl:h-[36rem] xl:overflow-y-auto [&>section]:min-h-[16rem]">
                <div className="shrink-0">
                  <Measurements snap={snap} config={config} />
                </div>
                <EventLog events={snap.events} tick={snap.time} />
              </div>
            </>
          )}

          {comparing && sim.snapshots.length === 2 && (
            <CompareView gbn={sim.snapshots[0]} sr={sim.snapshots[1]} clock={sim.clock} config={config} />
          )}

          {tab === 'analysis' && <AnalysisView config={config} />}
        </main>
      )}
    </div>
  )
}
