import { Link } from 'react-router'
import { StatusScreen } from '../components/poker/status-screen.tsx'
import { copy } from '../lib/copy.ts'

export function NotFoundRoute() {
  return (
    <StatusScreen
      title={copy.status.pageNotFoundTitle}
      note={copy.status.pageNotFoundNote}
      illustration="/illustrations/room-not-found.png"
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
