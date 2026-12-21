import { Component, type ReactNode } from 'react'

/**
 * Last line of defence on demo day. Without it, any render error leaves a
 * blank white page in front of the examiner; with it, the presenter sees what
 * broke and can reload in one click.
 */
export class CrashScreen extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
        <div className="max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow">
          <h1 className="text-2xl font-extrabold text-violet-800">Something went wrong</h1>
          <p className="mt-2 text-lg text-slate-800">The simulator hit an error. Reloading starts it again from the default scenario.</p>
          <pre className="mt-3 overflow-x-auto rounded bg-slate-100 p-2 text-sm text-slate-700">{error.message}</pre>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg border border-violet-700 bg-violet-700 px-4 py-2 text-lg font-semibold text-white hover:bg-violet-800"
          >
            Reload
          </button>
        </div>
      </div>
    )
  }
}
