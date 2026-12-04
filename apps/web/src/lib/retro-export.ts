import { RETRO_COLUMNS, type RetroRoomView } from '@sprintkit/shared'

export interface RetroExportLabels {
  title: string
  columns: Record<(typeof RETRO_COLUMNS)[number], string>
  anonymous: string
  wantToTalk: (count: number) => string
  song: string
}

// Anonymous cards carry no author here, because the view never had one to begin with.
export function buildRetroMarkdown(view: RetroRoomView, labels: RetroExportLabels): string {
  const lines = [`# ${labels.title}`, '']
  for (const column of RETRO_COLUMNS) {
    lines.push(`## ${labels.columns[column]}`, '')
    const cards = view.cards
      .filter((card) => card.column === column)
      .sort((first, second) => second.pickCount - first.pickCount)
    if (cards.length === 0) lines.push('-', '')
    for (const card of cards) {
      const author = card.authorName ?? labels.anonymous
      const talk = card.pickCount > 0 ? ` — ${labels.wantToTalk(card.pickCount)}` : ''
      lines.push(`- ${card.text.replaceAll('\n', ' ')} (${author})${talk}`)
    }
    if (cards.length > 0) lines.push('')
  }
  if (view.song) {
    const detail = [view.song.title, view.song.artist].filter(Boolean).join(' · ')
    lines.push(`## ${labels.song}`, '', detail ? `${detail}: ${view.song.url}` : view.song.url, '')
  }
  return lines.join('\n')
}
