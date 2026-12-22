import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { AlertTriangle } from 'lucide-react'

function Fallback({ onReset }: { onReset: () => void }) {
  const { t } = useTranslation()
  return (
    <div role="alert" className="grid min-h-[50vh] place-items-center p-6">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-danger-soft text-destructive">
          <AlertTriangle className="size-5" />
        </div>
        <h2 className="text-lg font-semibold">{t('common.crashTitle')}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('common.crashDescription')}</p>
        <div className="mt-5 flex justify-center gap-2">
          <Button onClick={onReset}>{t('common.tryAgain')}</Button>
          <Button variant="outline" onClick={() => window.location.assign('/')}>{t('common.goHome')}</Button>
        </div>
      </div>
    </div>
  )
}

interface Props { children: ReactNode; resetKey?: unknown }
interface State { failed: boolean }

/** Contains render-time crashes to one region so the rest of the shell stays usable. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack)
  }

  override componentDidUpdate(prev: Props) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false })
  }

  override render() {
    return this.state.failed ? <Fallback onReset={() => this.setState({ failed: false })} /> : this.props.children
  }
}
