import { MAX_NAME_LENGTH } from '@sprintkit/shared'
import { AlertCircle } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'

interface NameFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  error?: string | null
  autoComplete?: string
  maxLength?: number
  type?: 'text' | 'password'
  // Skipped on touch screens, where focusing would open the keyboard before the person asked for it.
  focusOnMount?: boolean
}

export function NameField({
  label,
  value,
  onChange,
  placeholder,
  error,
  autoComplete = 'given-name',
  maxLength = MAX_NAME_LENGTH,
  type = 'text',
  focusOnMount = false,
}: NameFieldProps) {
  const fieldId = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (focusOnMount && window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus()
  }, [focusOnMount])
  const errorId = `${fieldId}-error`

  return (
    <div>
      <label htmlFor={fieldId} className="mb-2 block text-[0.8125rem] font-medium">
        {label}
      </label>
      <input
        id={fieldId}
        ref={inputRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        type={type}
        autoComplete={autoComplete}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`h-12 w-full rounded-md border bg-surface px-4 text-base text-foreground placeholder:text-muted-foreground ${
          error ? 'border-danger' : 'border-border-strong'
        }`}
      />
      {error && (
        <p id={errorId} className="mt-2 flex items-center gap-2 text-[0.8125rem] text-danger">
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  )
}
