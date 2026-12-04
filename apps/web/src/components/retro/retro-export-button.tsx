import { Check, FileText } from 'lucide-react'
import { useEffect } from 'react'
import { useCopy } from '../../hooks/use-copy.ts'
import { Button } from '../ui/button.tsx'
import { StableLabel } from '../ui/stable-label.tsx'

export type ExportState = 'idle' | 'done' | 'failed'

interface RetroExportButtonProps {
  state: ExportState
  onExport: () => void
  onReset: () => void
}

const RESET_AFTER_MS = 2000

export function RetroExportButton({ state, onExport, onReset }: RetroExportButtonProps) {
  const copy = useCopy()

  useEffect(() => {
    if (state === 'idle') return
    const timer = setTimeout(onReset, RESET_AFTER_MS)
    return () => clearTimeout(timer)
  }, [state, onReset])

  const labels = [copy.export.button, copy.export.done, copy.export.failed]
  const current =
    state === 'done'
      ? copy.export.done
      : state === 'failed'
        ? copy.export.failed
        : copy.export.button

  return (
    <Button
      variant="outline"
      onClick={onExport}
      aria-label={copy.export.button}
      title={copy.export.button}
    >
      {state === 'done' ? (
        <Check className="size-4" aria-hidden="true" />
      ) : (
        <FileText className="size-4" aria-hidden="true" />
      )}
      <span className="hidden min-[480px]:inline" aria-live="polite">
        <StableLabel labels={labels} current={current} />
      </span>
    </Button>
  )
}
