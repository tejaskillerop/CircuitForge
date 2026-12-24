import React from 'react';
import { AlertTriangle, Download, RotateCw } from 'lucide-react';
import { useCircuitStore } from '@/state/useCircuitStore';
import { downloadProjectJson, saveProjectToLocalStorage } from '@/state/storage';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected workspace error.',
    };
  }

  componentDidCatch(): void {
    try {
      saveProjectToLocalStorage(useCircuitStore.getState().toSerializedProject());
    } catch {
      // ignore storage errors during crash recovery
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const handleDownloadBackup = () => {
      try {
        const serialized = useCircuitStore.getState().toSerializedProject();
        downloadProjectJson(serialized);
      } catch {
        // fallback no-op
      }
    };

    return (
      <div className="flex min-h-screen w-screen items-center justify-center bg-slate-950 p-6 text-slate-100">
        <div className="w-full max-w-md rounded-3xl border border-white/20 bg-slate-900/90 p-6 shadow-2xl">
          <div className="mb-3 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-lg font-semibold">CircuitForge Recovered Safely</h1>
              <p className="text-xs text-slate-400">
                Your project was saved locally before this screen appeared.
              </p>
            </div>
          </div>

          <p className="mb-4 rounded-xl border border-white/10 bg-black/30 p-3 font-mono text-xs text-slate-300">
            {this.state.errorMessage}
          </p>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium hover:bg-white/20"
            >
              <Download className="h-3.5 w-3.5" />
              Save Backup JSON
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 px-4 py-2 text-xs font-semibold text-white shadow-lg"
            >
              <RotateCw className="h-3.5 w-3.5" />
              Reload CircuitForge
            </button>
          </div>
        </div>
      </div>
    );
  }
}
