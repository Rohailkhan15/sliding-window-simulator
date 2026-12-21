import { useMemo, useState } from 'react'
import { DEFAULT_CONFIG, type SimConfig } from './engine/types'
import { useSimulation } from './sim/useSimulation'
import { useKeyboardControls } from './sim/useKeyboardControls'
import { ControlBar } from './ui/ControlBar'
import { ParamsPanel } from './ui/ParamsPanel'
import { Legend } from './ui/Legend'
import { PresetsPanel } from './ui/PresetsPanel'
import { SenderStrip, ReceiverStrip } from './views/WindowStrips'
import { ChannelPanel } from './views/ChannelPanel'
import { SpaceTime } from './views/SpaceTime'
import { Measurements } from './views/Measurements'
import { EventLog } from './views/EventLog'

export default function App() {
  const [config, setConfig] = useState<SimConfig>(DEFAULT_CONFIG)
  const configs = useMemo(() => [config], [config])
  const sim = useSimulation(configs)
  useKeyboardControls(sim)
  const snap = sim.snapshots[0]

  const update = <K extends keyof SimConfig>(key: K, value: SimConfig[K]) =>
    setConfig((c) => ({ ...c, [key]: value }))

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 text-slate-900 xl:h-screen">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-slate-200 bg-white px-4 py-2.5">
        <div className="leading-tight">
          <h1 className="text-xl font-extrabold tracking-tight text-violet-800">Sliding Window Simulator</h1>
          <p className="text-sm text-slate-600">Go-Back-N vs Selective Repeat · flow control & error control</p>
        </div>
        <div className="min-w-0 flex-1">
          <ControlBar sim={sim} protocol={config.protocol} onProtocol={(p) => update('protocol', p)} tick={snap?.time ?? 0} />
        </div>
      </header>

      {snap && (
        <main className="grid min-h-0 flex-1 gap-3 p-3 xl:grid-cols-[16rem_minmax(0,1fr)_24rem]">
          <aside className="flex flex-col gap-3 xl:overflow-y-auto [&>*]:shrink-0">
            <PresetsPanel config={config} onPick={(s) => setConfig((c) => ({ ...s.config, protocol: c.protocol }))} />
            <ParamsPanel config={config} onChange={(k, v) => update(k, v)} />
            <Legend />
            <p className="px-1 text-xs text-slate-500">
              Keys: <b>Space</b> play/pause · <b>→</b> step · <b>E</b> run to end · <b>R</b> reset
            </p>
          </aside>

          {/* Panels must keep their natural height; on a short screen the column scrolls instead of squashing them. */}
          <div className="flex min-w-0 flex-col gap-3 xl:overflow-y-auto [&>*]:shrink-0">
            <SenderStrip snap={snap} clock={sim.clock} windowSize={config.windowSize} timeout={config.timeout} />
            <ChannelPanel snap={snap} clock={sim.clock} timeout={config.timeout} />
            <ReceiverStrip snap={snap} windowSize={config.windowSize} />
            <SpaceTime snap={snap} clock={sim.clock} />
          </div>

          <div className="flex min-h-0 flex-col gap-3 max-xl:h-[36rem]">
            <div className="shrink-0"><Measurements snap={snap} config={config} /></div>
            <EventLog events={snap.events} tick={snap.time} />
          </div>
        </main>
      )}
    </div>
  )
}
