import { RETRO_STICKER_KINDS, type RetroStickerView } from '@sprintkit/shared'

/**
 * The reactions to draw on a note's face: the most used first, ties settled by the fixed order of
 * the kinds so the face never reshuffles. The viewer's own reaction always stays visible.
 */
export function topReactions(
  stickers: RetroStickerView[],
  limit: number,
): { shown: RetroStickerView[]; hidden: number } {
  const used = stickers
    .filter(({ count }) => count > 0)
    .sort(
      (first, second) =>
        second.count - first.count ||
        RETRO_STICKER_KINDS.indexOf(first.kind) - RETRO_STICKER_KINDS.indexOf(second.kind),
    )
  const shown = used.slice(0, limit)
  const own = used.find(({ mine }) => mine)
  if (own && !shown.includes(own) && shown.length > 0) shown[shown.length - 1] = own
  return { shown, hidden: used.length - shown.length }
}
