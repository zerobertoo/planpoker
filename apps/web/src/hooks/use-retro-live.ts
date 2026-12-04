import type { CanvasPoint, RetroLiveFrame, RetroLiveItem } from '@sprintkit/shared'
import { useCallback, useEffect, useRef } from 'react'
import { RetroLiveBus } from '../lib/retro-live-bus.ts'
import { type SentPoint, shouldSendLivePoint } from '../lib/retro-live-sampling.ts'
import { socket } from '../lib/socket.ts'

/**
 * The live channel of a retro room: frames go to whoever subscribed, and outgoing cursor and drag
 * points are thinned out to what the server accepts. Nothing here touches the store.
 */
export function useRetroLive() {
  const bus = useRef(new RetroLiveBus()).current
  const lastCursor = useRef<SentPoint | null>(null)
  const lastDrag = useRef<SentPoint | null>(null)

  useEffect(() => {
    const onFrame = (frame: RetroLiveFrame) => bus.publish(frame)
    // Leaving the canvas must not be observable (a throw aims from outside it), so only hiding the tab says goodbye.
    const onVisibility = () => {
      if (document.visibilityState !== 'hidden' || !lastCursor.current) return
      lastCursor.current = null
      socket.emit('retro:cursor:leave')
    }
    socket.on('retro:live', onFrame)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      socket.off('retro:live', onFrame)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [bus])

  const sendCursor = useCallback((point: CanvasPoint) => {
    const now = performance.now()
    if (!shouldSendLivePoint(lastCursor.current, point, now)) return
    lastCursor.current = { ...point, sentAt: now }
    socket.volatile.emit('retro:cursor', point)
  }, [])

  const sendDrag = useCallback((item: RetroLiveItem, point: CanvasPoint) => {
    const now = performance.now()
    if (!shouldSendLivePoint(lastDrag.current, point, now)) return
    lastDrag.current = { ...point, sentAt: now }
    socket.volatile.emit('retro:drag', { item, ...point })
  }, [])

  const endDrag = useCallback((item: RetroLiveItem) => {
    lastDrag.current = null
    socket.emit('retro:drag:end', { item })
  }, [])

  return { bus, sendCursor, sendDrag, endDrag }
}
