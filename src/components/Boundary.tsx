import { Component, type ReactNode } from 'react'
import { ErrorBox } from './ui'

/** One broken screen shows an error instead of blanking the whole site; keyed by path, so moving on clears it. */
export class Boundary extends Component<{ children: ReactNode }, { error?: string }> {
  state: { error?: string } = {}
  static getDerivedStateFromError(e: unknown) { return { error: (e as Error)?.message ?? String(e) } }
  render() { return this.state.error ? <ErrorBox text={`Бет ашылмады: ${this.state.error}`} retry={() => location.reload()} /> : this.props.children }
}
