// Runs before first paint so the page never flashes the wrong theme.
let isDark = false
try {
  const stored = localStorage.getItem('planpoker:theme')
  isDark = stored ? stored === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
} catch {
  isDark = false
}
document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
