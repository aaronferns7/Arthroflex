'use client'

/**
 * Tiny hash router. Every screen has its own URL (e.g. #/doctor/patients/p-sushila), so browser back/forward,
 * refresh and shared links all work, and it deploys as a static page with no server routing.
 */
import { useSyncExternalStore } from 'react'

const subscribe = (cb: () => void) => { window.addEventListener('hashchange', cb); return () => window.removeEventListener('hashchange', cb) }
const read = () => (typeof window === 'undefined' ? '/' : window.location.hash.replace(/^#/, '') || '/')

export function useRoute() {
  const path = useSyncExternalStore(subscribe, read, () => '/')
  const parts = path.split('?')[0].split('/').filter(Boolean)
  return { path, parts }
}

export function navigate(to: string, opts: { replace?: boolean } = {}) {
  const hash = `#${to}`
  if (window.location.hash === hash) return
  if (opts.replace) { history.replaceState(null, '', hash); window.dispatchEvent(new HashChangeEvent('hashchange')) } else window.location.hash = to
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
}
