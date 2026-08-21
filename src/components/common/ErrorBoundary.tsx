import React, { Component, ErrorInfo, ReactNode } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
  errorInfo: ErrorInfo | null
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null, errorInfo: null }
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo })
    console.error('[ErrorBoundary]', error, errorInfo)
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null })
  }

  handleReload = () => {
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback
      return (
        <div className="min-h-screen bg-surface-900 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-surface-800 rounded-2xl border border-surface-700 p-8 text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-rose-500/15 text-rose-400">
              <AlertTriangle size={32} />
            </div>
            <h2 className="text-xl font-bold text-white">เกิดข้อผิดพลาด</h2>
            <p className="text-sm text-surface-400">
              {this.state.error?.message || 'ไม่ทราบสาเหตุ'}
            </p>
            {this.state.errorInfo && (
              <details className="text-left bg-surface-900 rounded-lg p-3 text-xs text-surface-500 overflow-auto max-h-40">
                <summary className="cursor-pointer text-surface-400 mb-2">รายละเอียด</summary>
                <pre className="whitespace-pre-wrap">{this.state.error?.stack}</pre>
                <pre className="whitespace-pre-wrap mt-2">{this.state.errorInfo.componentStack}</pre>
              </details>
            )}
            <div className="flex gap-3 justify-center pt-2">
              <button
                onClick={this.handleReset}
                className="px-4 py-2 rounded-lg bg-surface-700 text-surface-300 hover:bg-surface-600 transition-colors text-sm font-medium"
              >
                ลองใหม่
              </button>
              <button
                onClick={this.handleReload}
                className="px-4 py-2 rounded-lg bg-primary-600 text-white hover:bg-primary-500 transition-colors text-sm font-medium flex items-center gap-2"
              >
                <RefreshCw size={14} />
                รีโหลดแอป
              </button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
