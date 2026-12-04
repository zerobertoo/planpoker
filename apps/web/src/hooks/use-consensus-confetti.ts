import { useEffect } from 'react'

const CONFETTI_TOKENS = ['--primary', '--olive', '--avatar-mint', '--avatar-peach']

export function useConsensusConfetti(active: boolean, reducedMotion: boolean): void {
  useEffect(() => {
    if (!active || reducedMotion) return

    let cancelled = false
    const timer = setTimeout(() => {
      void import('canvas-confetti').then(({ default: confetti }) => {
        if (cancelled) return
        const styles = getComputedStyle(document.documentElement)
        const colors = CONFETTI_TOKENS.map((token) => styles.getPropertyValue(token).trim())
        void confetti({
          particleCount: 90,
          spread: 75,
          origin: { x: 0.43, y: 0.47 },
          colors,
          disableForReducedMotion: true,
        })
      })
    }, 650)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [active, reducedMotion])
}
