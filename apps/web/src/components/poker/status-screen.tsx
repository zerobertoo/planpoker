import type { ReactNode } from 'react'
import { PageFooter, PageHeader } from './page-chrome.tsx'

interface StatusScreenProps {
  title: string
  note: string
  illustration?: string
  action?: ReactNode
}

export function StatusScreen({ title, note, illustration, action }: StatusScreenProps) {
  return (
    <div className="flex min-h-svh flex-col">
      <PageHeader />
      <main className="page-width flex flex-1 flex-col items-center justify-center gap-4 py-16 text-center">
        {illustration && (
          <img src={illustration} alt="" width={320} height={224} className="h-auto w-64" />
        )}
        <h1 className="font-serif text-4xl leading-tight">{title}</h1>
        <p className="max-w-[40ch] text-muted-foreground">{note}</p>
        {action && <div className="mt-2">{action}</div>}
      </main>
      <PageFooter />
    </div>
  )
}
