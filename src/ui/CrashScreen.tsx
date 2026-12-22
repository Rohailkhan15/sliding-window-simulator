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
      <div className="flex min-h-screen items-center justify-center bg-surface p-6">
        <div className="max-w-xl card p-6">
          <h1 className="font-display text-headline-lg">Something went wrong</h1>
          <p className="mt-2 text-lg text-on-surface-variant">The simulator hit an error. Reloading starts it again from the default scenario.</p>
          <pre className="mt-3 overflow-x-auto rounded bg-surface-container p-2 text-sm text-on-surface-variant">{error.message}</pre>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 rounded bg-primary px-4 py-2.5 text-label-lg text-white hover:bg-primary-container"
          >
            Reload
          </button>
        </div>
      </div>
    )
  }
}
