/**
 * The only place numbers, percentages, angles and dates are formatted.
 * Rules: Indian digit grouping (1,23,456), Latin digits in every language, one decimal for percentages,
 * whole degrees, scores as integers out of 100.
 */
import type { Lang } from '@/lib/i18n'

const LOCALE: Record<Lang, string> = { en: 'en-IN', hi: 'hi-IN-u-nu-latn', mr: 'mr-IN-u-nu-latn' }
const intFmt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })

export const fmtInt = (n: number) => intFmt.format(Math.round(n))
export const fmtPct = (part: number, whole: number, digits = 1) => whole > 0 ? `${((part / whole) * 100).toFixed(digits)}%` : '0%'
export const pctValue = (part: number, whole: number) => whole > 0 ? (part / whole) * 100 : 0
export const fmtPctValue = (v: number, digits = 0) => `${v.toFixed(digits)}%`
export const fmtDeg = (n: number) => `${Math.round(n)}°`
export const fmtBmi = (n: number) => n.toFixed(1)
export const fmtSigned = (n: number, digits = 1) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(digits)}%`

export const fmtDate = (iso: string, lang: Lang, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Intl.DateTimeFormat(LOCALE[lang], opts).format(new Date(iso))
export const fmtTime = (iso: string, lang: Lang) => new Intl.DateTimeFormat(LOCALE[lang], { hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
export const fmtWeekday = (d: Date, lang: Lang) => new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'long', day: 'numeric', month: 'long' }).format(d)

/** "3 min ago" style relative time, localised. */
export function fmtRelative(iso: string, lang: Lang) {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000
  const rtf = new Intl.RelativeTimeFormat(LOCALE[lang], { numeric: 'auto' })
  const abs = Math.abs(diff)
  if (abs < 60) return rtf.format(Math.round(diff), 'second')
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour')
  return rtf.format(Math.round(diff / 86400), 'day')
}

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => [...s][0]).join('')
