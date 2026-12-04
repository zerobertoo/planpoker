const MUTED_KEY = 'sprintkit:timer-muted'

export function loadTimerMuted(storage: Pick<Storage, 'getItem'>): boolean {
  try {
    return storage.getItem(MUTED_KEY) === '1'
  } catch {
    return false
  }
}

export function saveTimerMuted(storage: Pick<Storage, 'setItem'>, muted: boolean): void {
  try {
    storage.setItem(MUTED_KEY, muted ? '1' : '0')
  } catch {
    // Storage can be blocked; the choice then lasts only until the page is reloaded.
  }
}

// Three soft notes synthesized on the spot, so the sound needs no audio file and no package.
// Browsers keep an audio context suspended until the page has had a click, which a retro always has.
export function playTimerChime(): void {
  const AudioContextClass = window.AudioContext
  if (!AudioContextClass) return
  const context = new AudioContextClass()
  const start = context.currentTime
  for (const [index, frequency] of [659.25, 783.99, 987.77].entries()) {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    const noteStart = start + index * 0.22
    oscillator.type = 'sine'
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, noteStart)
    gain.gain.exponentialRampToValueAtTime(0.18, noteStart + 0.03)
    gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.6)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(noteStart)
    oscillator.stop(noteStart + 0.65)
  }
  setTimeout(() => void context.close(), 1500)
}
