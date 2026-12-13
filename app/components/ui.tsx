'use client'

import { forwardRef, useId, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion, type HTMLMotionProps } from 'motion/react'
import NumberFlow from '@number-flow/react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Risk } from '@/lib/scoring'
import { useLang } from '@/lib/i18n'

export const spring = { snappy: { type: 'spring', stiffness: 520, damping: 34 }, gentle: { type: 'spring', stiffness: 200, damping: 26 } } as const
export const ease = [0.22, 1, 0.36, 1] as const

/* ---------- Button ---------- */
type BtnVariant = 'primary' | 'brand' | 'outline' | 'ghost' | 'soft' | 'danger'
type BtnSize = 'sm' | 'md' | 'lg' | 'icon'
const btnBase = 'relative inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium select-none transition-colors disabled:opacity-50'
const btnVariant: Record<BtnVariant, string> = {
  primary: 'bg-ink-900 text-white hover:bg-ink-800 shadow-soft',
  brand: 'bg-brand-600 text-white hover:bg-brand-700 shadow-soft',
  outline: 'bg-surface text-ink-800 border border-ink-200 hover:border-ink-300 hover:bg-ink-50',
  ghost: 'text-ink-700 hover:bg-ink-50',
  soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100',
  danger: 'bg-high-500 text-white hover:bg-high-700',
}
const btnSize: Record<BtnSize, string> = { sm: 'h-9 px-3 text-sm rounded-field', md: 'h-11 px-4 text-sm rounded-xl', lg: 'h-12 px-6 text-base rounded-xl', icon: 'size-10 rounded-xl' }

export const Button = forwardRef<HTMLButtonElement, Omit<HTMLMotionProps<'button'>, 'children'> & { variant?: BtnVariant; size?: BtnSize; children?: ReactNode }>(
  function Button({ variant = 'outline', size = 'md', className, children, ...rest }, ref) {
    return <motion.button ref={ref} whileTap={{ scale: 0.97 }} transition={spring.snappy} className={cn(btnBase, btnVariant[variant], btnSize[size], className)} {...rest}>{children}</motion.button>
  })

/* ---------- Surfaces ---------- */
export function Card({ className, children, ...rest }: HTMLMotionProps<'div'> & { children?: ReactNode }) {
  return <motion.div className={cn('rounded-card border border-ink-100 bg-surface shadow-soft', className)} {...rest}>{children}</motion.div>
}
export function CardHeader({ eyebrow, title, action, className }: { eyebrow?: ReactNode; title: ReactNode; action?: ReactNode; className?: string }) {
  return <div className={cn('flex items-start justify-between gap-4', className)}><div className="min-w-0">{eyebrow && <div className="eyebrow mb-1">{eyebrow}</div>}<h3 className="text-lg font-semibold tracking-tight text-ink-900">{title}</h3></div>{action}</div>
}

/* ---------- Risk & status ---------- */
const riskTone: Record<Risk, string> = { High: 'bg-high-50 text-high-700', Moderate: 'bg-moderate-50 text-moderate-700', Low: 'bg-low-50 text-low-700' }
const riskDot: Record<Risk, string> = { High: 'bg-high-500', Moderate: 'bg-moderate-500', Low: 'bg-low-500' }
export const riskColorVar: Record<Risk, string> = { High: 'var(--color-high-500)', Moderate: 'var(--color-moderate-500)', Low: 'var(--color-low-500)' }
export function RiskPill({ risk, label, className, size = 'sm' }: { risk: Risk; label?: ReactNode; className?: string; size?: 'sm' | 'md' }) {
  const { riskPhrase } = useLang()
  return <span className={cn('inline-flex shrink-0 items-center gap-1.5 rounded-full font-medium', size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm', riskTone[risk], className)}><span className={cn('size-1.5 rounded-full', riskDot[risk])} />{label ?? riskPhrase(risk)}</span>
}
export function Pill({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'brand' | 'accent' | 'live'; className?: string }) {
  const tones = { neutral: 'bg-ink-50 text-ink-600', brand: 'bg-brand-50 text-brand-700', accent: 'bg-accent-50 text-accent-700', live: 'bg-low-50 text-low-700' }
  return <span className={cn('inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium', tones[tone], className)}>{tone === 'live' && <LiveDot />}{children}</span>
}
export function LiveDot({ className, color = 'bg-low-500' }: { className?: string; color?: string }) {
  return <span className={cn('relative inline-flex size-2', className)}><span className={cn('absolute inset-0 rounded-full animate-pulse-ring', color)} /><span className={cn('relative size-2 rounded-full', color)} /></span>
}

/* ---------- Numbers ---------- */
export function Num({ value, suffix, prefix, decimals = 0, className }: { value: number; suffix?: string; prefix?: string; decimals?: number; className?: string }) {
  return <NumberFlow value={value} locales="en-IN" format={{ maximumFractionDigits: decimals, minimumFractionDigits: decimals }} suffix={suffix} prefix={prefix} className={cn('tnum', className)} willChange />
}

/** Radial gauge 0–100 with an animated sweep and rolling number. */
export function Gauge({ value, risk, size = 160, stroke = 12, label, className }: { value: number; risk: Risk; size?: number; stroke?: number; label?: ReactNode; className?: string }) {
  const r = (size - stroke) / 2; const c = 2 * Math.PI * r; const arc = 0.75
  const reduce = useReducedMotion()
  return <div className={cn('relative inline-grid place-items-center', className)} style={{ width: size, height: size }}>
    <svg width={size} height={size} className="-rotate-[225deg]" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-ink-100)" strokeWidth={stroke} strokeDasharray={`${c * arc} ${c}`} strokeLinecap="round" />
      <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={riskColorVar[risk]} strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={`${c * arc} ${c}`} initial={{ strokeDashoffset: c * arc }} animate={{ strokeDashoffset: c * arc * (1 - value / 100) }} transition={reduce ? { duration: 0 } : { duration: 1.4, ease }} />
    </svg>
    <div className="absolute inset-0 grid place-content-center text-center">
      <div className="flex items-baseline justify-center gap-0.5"><Num value={value} className={cn('font-semibold tracking-tight text-ink-900', size >= 140 ? 'text-6xl' : size >= 100 ? 'text-4xl' : 'text-2xl')} /><span className="text-sm text-ink-400">/100</span></div>
      {label && <div className="mt-1 text-xs text-ink-500">{label}</div>}
    </div>
  </div>
}

export function Bar({ value, max = 100, color = 'var(--color-brand-500)', className, delay = 0 }: { value: number; max?: number; color?: string; className?: string; delay?: number }) {
  return <div className={cn('h-2 overflow-hidden rounded-full bg-ink-100', className)}><motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${Math.min(100, (value / max) * 100)}%` }} transition={{ duration: 0.9, ease, delay }} /></div>
}

/* ---------- Inputs ---------- */
export function Segmented<T extends string>({ value, options, onChange, className, size = 'md', ariaLabel }: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; className?: string; size?: 'sm' | 'md'; ariaLabel?: string }) {
  const id = useId()
  return <div role="radiogroup" aria-label={ariaLabel} className={cn('inline-flex rounded-xl bg-ink-50 p-1', className)}>
    {options.map((o) => <button key={o.value} role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)} className={cn('relative flex-1 whitespace-nowrap rounded-lg font-medium transition-colors', size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm', value === o.value ? 'text-ink-900' : 'text-ink-500 hover:text-ink-700')}>
      {value === o.value && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-lg bg-surface shadow-soft" transition={spring.snappy} />}
      <span className="relative">{o.label}</span>
    </button>)}
  </div>
}
export function Chip({ active, onClick, children, count, className }: { active: boolean; onClick: () => void; children: ReactNode; count?: number; className?: string }) {
  return <motion.button whileTap={{ scale: 0.96 }} onClick={onClick} aria-pressed={active} className={cn('inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors', active ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 bg-surface text-ink-600 hover:border-ink-300', className)}>
    {children}{count !== undefined && <span className={cn('tnum rounded-full px-1.5 text-xs', active ? 'bg-white/15' : 'bg-ink-50 text-ink-500')}>{count}</span>}
  </motion.button>
}
export function FieldLabel({ label, error, children, hint, className }: { label: ReactNode; error?: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return <label className={cn('flex flex-col gap-1.5 text-sm font-medium text-ink-700', className)}>{label}{children}
    <AnimatePresence initial={false}>{error ? <motion.span initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-xs font-normal text-high-700">{error}</motion.span> : hint ? <span className="text-xs font-normal text-ink-400">{hint}</span> : null}</AnimatePresence>
  </label>
}
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', checked ? 'bg-brand-600' : 'bg-ink-200')}>
    <motion.span layout transition={spring.snappy} className={cn('absolute top-0.5 size-5 rounded-full bg-white shadow-soft', checked ? 'right-0.5' : 'left-0.5')} />
  </button>
}

/* ---------- People ---------- */
const HUES = ['bg-brand-100 text-brand-800', 'bg-accent-100 text-accent-700', 'bg-moderate-50 text-moderate-700', 'bg-low-50 text-low-700', 'bg-ink-100 text-ink-700']
export function Avatar({ name, id, size = 40, className }: { name: string; id: string; size?: number; className?: string }) {
  const hue = HUES[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % HUES.length]
  const letters = name.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => [...s][0]).join('')
  return <span className={cn('inline-grid shrink-0 place-items-center rounded-full font-semibold', hue, className)} style={{ width: size, height: size, fontSize: size * 0.36 }}>{letters}</span>
}

/* ---------- Overlays ---------- */
export function Sheet({ open, onClose, children, title, side = 'right', className }: { open: boolean; onClose: () => void; children: ReactNode; title?: string; side?: 'right' | 'bottom'; className?: string }) {
  const { t } = useLang()
  return <AnimatePresence>{open && <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={title}>
    <motion.div className="absolute inset-0 bg-ink-900/30 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
    <motion.div className={cn('absolute flex flex-col bg-surface shadow-float', side === 'right' ? 'inset-y-0 right-0 w-full max-w-md sm:rounded-l-panel' : 'inset-x-0 bottom-0 max-h-[88vh] rounded-t-panel', className)}
      initial={side === 'right' ? { x: '100%' } : { y: '100%' }} animate={{ x: 0, y: 0 }} exit={side === 'right' ? { x: '100%' } : { y: '100%' }} transition={{ type: 'spring', stiffness: 320, damping: 34 }}>
      <button onClick={onClose} aria-label={t('close')} className="absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full bg-ink-50 text-ink-600 hover:bg-ink-100"><X size={16} /></button>
      <div className="scroll-thin flex-1 overflow-y-auto">{children}</div>
    </motion.div>
  </div>}</AnimatePresence>
}
export function Modal({ open, onClose, children, label, className }: { open: boolean; onClose: () => void; children: ReactNode; label: string; className?: string }) {
  return <AnimatePresence>{open && <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-label={label}>
    <motion.div className="absolute inset-0 bg-ink-900/30 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
    <motion.div className={cn('relative w-full max-w-md rounded-panel bg-surface p-6 shadow-float', className)} initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97, y: 8 }} transition={spring.gentle}>{children}</motion.div>
  </div>}</AnimatePresence>
}

export function EmptyState({ icon, title, action }: { icon: ReactNode; title: ReactNode; action?: ReactNode }) {
  return <div className="flex flex-col items-center gap-3 px-6 py-14 text-center"><div className="grid size-12 place-items-center rounded-2xl bg-ink-50 text-ink-400">{icon}</div><p className="text-sm text-ink-500">{title}</p>{action}</div>
}

export function IconButton({ label, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button aria-label={label} title={label} className={cn('grid size-10 place-items-center rounded-xl text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900', className)} {...rest}>{children}</button>
}
