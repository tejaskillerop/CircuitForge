import React, { useEffect } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/editor/editor.worker?worker';
import { AlertCircle, CheckCircle2, Code2, Play, Upload, X } from 'lucide-react';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { BACKDROP_THEMES } from '@/app/themes';
import { GlassCircleButton, GlassPanel, GlassPillButton } from '@/components/glass/GlassPrimitives';

// Configure Monaco to run 100% locally without external CDN requests
if (typeof self !== 'undefined') {
  (self as unknown as { MonacoEnvironment: unknown }).MonacoEnvironment = {
    getWorker() {
      return new editorWorker();
    },
  };
}
loader.config({ monaco });

export const CodeEditorDrawer: React.FC = () => {
  const isOpen = useSimulationStore((s) => s.isCodeDrawerOpen);
  const setOpen = useSimulationStore((s) => s.setCodeDrawerOpen);
  const compileStatus = useSimulationStore((s) => s.compileStatus);
  const compileAndUpload = useSimulationStore((s) => s.compileAndUpload);

  const arduinoCode = useCircuitStore((s) => s.arduinoCode);
  const setArduinoCode = useCircuitStore((s) => s.setArduinoCode);
  const backdrop = useCircuitStore((s) => s.backdrop);
  const isDark = BACKDROP_THEMES[backdrop].isDark;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, setOpen]);

  if (!isOpen) return null;

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-20 z-40 flex justify-center">
      <GlassPanel
        ariaLabel="Arduino Code Editor"
        className="pointer-events-auto flex h-[390px] w-full max-w-3xl flex-col overflow-hidden p-4"
      >
        {/* Header */}
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-full text-white"
              style={{ background: 'var(--accent-gradient)' }}
            >
              <Code2 className="h-3.5 w-3.5" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Arduino Uno Sketch (C++)
              </h3>
              <p className="text-[10px] text-[var(--text-secondary)]">
                Compiles to ATmega328P machine code via avr8js
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <GlassPillButton
              onClick={() => compileAndUpload(false)}
              title="Compile sketch and upload to Arduino Uno"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Compile &amp; Upload</span>
            </GlassPillButton>

            <GlassPillButton
              active
              onClick={() => compileAndUpload(true)}
              title="Compile, upload, and start simulation"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Upload &amp; Run</span>
            </GlassPillButton>

            <GlassCircleButton label="Close code editor" onClick={() => setOpen(false)}>
              <X className="h-4 w-4" />
            </GlassCircleButton>
          </div>
        </div>

        {/* Compile status banner */}
        {compileStatus && (
          <div
            className={`mb-2.5 flex items-center gap-2 rounded-2xl border px-3 py-1.5 text-xs ${
              compileStatus.ok
                ? 'border-teal-500/40 bg-teal-500/15 text-teal-900 dark:text-teal-200'
                : 'border-rose-500/45 bg-rose-500/20 text-rose-950 dark:text-rose-200'
            }`}
          >
            {compileStatus.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-300" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-300" />
            )}
            <span className="font-medium">{compileStatus.message}</span>
          </div>
        )}

        {/* Monaco Editor Surface */}
        <div className="min-h-0 flex-1 overflow-hidden rounded-2xl border border-white/30 bg-white/80 dark:bg-slate-950/85">
          <Editor
            height="100%"
            defaultLanguage="cpp"
            theme={isDark ? 'vs-dark' : 'vs'}
            value={arduinoCode}
            onChange={(val) => setArduinoCode(val ?? '')}
            options={{
              minimap: { enabled: false },
              fontSize: 13,
              fontFamily: 'JetBrains Mono, Fira Code, monospace',
              lineNumbers: 'on',
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize: 2,
              padding: { top: 10, bottom: 10 },
            }}
          />
        </div>
      </GlassPanel>
    </div>
  );
};
