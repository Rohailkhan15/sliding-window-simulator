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
      <div className="flex min-h-screen items-center justify-center bg-well p-6">
        <div className="max-w-xl rounded-md border border-hair bg-plate p-6">
          <h1 className="text-2xl font-bold text-ink">Something went wrong</h1>
          <p className="mt-2 text-lg text-ink-2">The simulator hit an error. Reloading starts it again from the default scenario.</p>
          <pre className="mt-3 overflow-x-auto rounded bg-well p-2 text-sm text-ink-2">{error.message}</pre>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg border border-ink bg-ink px-4 py-2 text-lg font-semibold text-white hover:bg-ink-2"
          >
            Reload
          </button>
        </div>
      </div>
    )
  }
}
