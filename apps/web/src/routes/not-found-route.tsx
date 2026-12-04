import { Link } from 'react-router'
import { StatusScreen } from '../components/poker/status-screen.tsx'
import { useCopy } from '../hooks/use-copy.ts'

export function NotFoundRoute() {
  const copy = useCopy()
  return (
    <StatusScreen
      title={copy.status.pageNotFoundTitle}
      note={copy.status.pageNotFoundNote}
      showNotFoundIllustration
      action={
        <Link
          to="/"
          className="inline-flex min-h-11 items-center rounded-md bg-primary px-6 font-semibold text-primary-foreground"
        >
          {copy.status.home}
        </Link>
      }
    />
  )
}
