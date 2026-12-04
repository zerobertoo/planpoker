import { useEffect, useState } from 'react'

const NARROW_QUERY = '(max-width: 799px)'

export function useNarrowScreen(): boolean {
  const [narrow, setNarrow] = useState(() => matchMedia(NARROW_QUERY).matches)

  useEffect(() => {
    const query = matchMedia(NARROW_QUERY)
    const update = () => setNarrow(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return narrow
}
