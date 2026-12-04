import { COFFEE_CARD } from '@sprintkit/shared'
import { Club, Coffee } from 'lucide-react'

export type CardSize = 'large' | 'deck' | 'seat' | 'mini'
export type CardTone = 'paper' | 'primary' | 'olive' | 'accent'

interface PlayingCardProps {
  value?: string
  back?: boolean
  tone?: CardTone
  size?: CardSize
}

const VALUE_CLASSES: Record<CardSize, string> = {
  large: 'font-serif text-[5.4rem] leading-none',
  deck: 'font-mono text-2xl font-medium leading-none',
  seat: 'font-mono text-lg font-medium leading-none',
  mini: 'font-mono text-base font-medium leading-none',
}

const ICON_CLASSES: Record<CardSize, string> = {
  large: 'size-16',
  deck: 'size-6',
  seat: 'size-5',
  mini: 'size-4',
}

// Purely visual: the buttons and seats that wrap a card carry the accessible label.
export function PlayingCard({
  value = '5',
  back = false,
  tone = 'paper',
  size = 'large',
}: PlayingCardProps) {
  if (back) {
    return (
      <div
        className="playing-card card-back"
        data-size={size === 'seat' ? 'small' : undefined}
        aria-hidden="true"
      >
        <div
          className={`card-back-medallion ${size === 'large' ? 'size-14' : size === 'deck' ? 'size-8' : 'size-5'}`}
        >
          <Club className={size === 'large' ? 'size-7' : 'size-3'} strokeWidth={1.4} />
        </div>
      </div>
    )
  }

  return (
    <div className="playing-card" data-tone={tone} aria-hidden="true">
      {size === 'large' && (
        <>
          <span className="absolute top-3 left-3 flex flex-col items-center gap-1 font-mono text-[0.9375rem]">
            {value}
            <Club className="size-2.5" />
          </span>
          <span className="absolute right-3 bottom-3 flex rotate-180 flex-col items-center gap-1 font-mono text-[0.9375rem]">
            {value}
            <Club className="size-2.5" />
          </span>
        </>
      )}
      <span className={VALUE_CLASSES[size]}>
        {value === COFFEE_CARD ? (
          <Coffee className={ICON_CLASSES[size]} strokeWidth={1.5} />
        ) : (
          value
        )}
      </span>
    </div>
  )
}
