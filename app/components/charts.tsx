'use client'

import { useId } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Bar as RBar, BarChart, Cell } from 'recharts'
import { fmtInt } from '@/lib/format'
import { ease } from '@/components/ui'

/** Even, human-friendly axis ticks (0, 50, 100 …) for a max value. */
export function niceTicks(max: number, count = 4) {
  const raw = Math.max(1, max) / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = Math.max(1, [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw)
  const n = Math.max(1, Math.ceil(Math.max(1, max) / step))
  return Array.from({ length: n + 1 }, (_, i) => Math.round(i * step))
}

type Point = { label: string; value: number; value2?: number }
function ChartTip({ active, payload, label, unit, unit2 }: { active?: boolean; payload?: { value: number; dataKey: string }[]; label?: string; unit: string; unit2?: string }) {
  if (!active || !payload?.length) return null
  return <div className="rounded-xl border border-ink-100 bg-surface/95 px-3 py-2 text-xs shadow-lift backdrop-blur">
    <div className="mb-1 font-medium text-ink-500">{label}</div>
    {payload.map((p) => <div key={p.dataKey} className="flex items-center gap-2 text-ink-900"><span className="size-2 rounded-full" style={{ background: p.dataKey === 'value' ? 'var(--color-series-1)' : 'var(--color-series-2)' }} /><span className="tnum font-semibold">{fmtInt(p.value)}</span><span className="text-ink-500">{p.dataKey === 'value' ? unit : unit2}</span></div>)}
  </div>
}

export function TrendArea({ data, unit, unit2, height = 260 }: { data: Point[]; unit: string; unit2?: string; height?: number }) {
  const id = useId().replace(/:/g, '')
  const max = Math.max(...data.map((d) => Math.max(d.value, d.value2 ?? 0)))
  const ticks = niceTicks(max)
  const reduce = useReducedMotion()
  return <div style={{ height }} className="w-full">
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
        <defs>
          <linearGradient id={`a1-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--color-series-1)" stopOpacity={0.28} /><stop offset="1" stopColor="var(--color-series-1)" stopOpacity={0} /></linearGradient>
          <linearGradient id={`a2-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--color-series-2)" stopOpacity={0.22} /><stop offset="1" stopColor="var(--color-series-2)" stopOpacity={0} /></linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--color-ink-100)" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--color-ink-400)' }} minTickGap={24} />
        <YAxis ticks={ticks} domain={[0, ticks[ticks.length - 1]]} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--color-ink-400)' }} tickFormatter={(v) => fmtInt(v)} width={52} />
        <Tooltip content={<ChartTip unit={unit} unit2={unit2} />} cursor={{ stroke: 'var(--color-ink-200)', strokeDasharray: '4 4' }} />
        {data[0]?.value2 !== undefined && <Area type="monotone" dataKey="value2" stroke="var(--color-series-2)" strokeWidth={2} fill={`url(#a2-${id})`} isAnimationActive={!reduce} animationDuration={1100} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} />}
        <Area type="monotone" dataKey="value" stroke="var(--color-series-1)" strokeWidth={2.5} fill={`url(#a1-${id})`} isAnimationActive={!reduce} animationDuration={1100} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} />
      </AreaChart>
    </ResponsiveContainer>
  </div>
}

export function Bars({ data, unit, height = 220, colors }: { data: Point[]; unit: string; height?: number; colors?: string[] }) {
  const max = Math.max(...data.map((d) => d.value)); const ticks = niceTicks(max)
  const reduce = useReducedMotion()
  return <div style={{ height }} className="w-full"><ResponsiveContainer width="100%" height="100%">
    <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
      <CartesianGrid vertical={false} stroke="var(--color-ink-100)" />
      <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--color-ink-400)' }} interval={0} />
      <YAxis ticks={ticks} domain={[0, ticks[ticks.length - 1]]} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--color-ink-400)' }} width={52} tickFormatter={(v) => fmtInt(v)} />
      <Tooltip content={<ChartTip unit={unit} />} cursor={{ fill: 'var(--color-ink-50)' }} />
      <RBar dataKey="value" radius={[6, 6, 0, 0]} isAnimationActive={!reduce} animationDuration={900}>{data.map((_, i) => <Cell key={i} fill={colors?.[i % colors.length] ?? 'var(--color-series-1)'} />)}</RBar>
    </BarChart>
  </ResponsiveContainer></div>
}

/** Animated donut. Segments sweep in and tween when values change. */
export function Donut({ segments, size = 200, stroke = 22, children }: { segments: { value: number; color: string; label: string }[]; size?: number; stroke?: number; children?: React.ReactNode }) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1
  const r = (size - stroke) / 2; const c = 2 * Math.PI * r; const gap = 4
  const reduce = useReducedMotion()
  let acc = 0
  return <div className="relative grid place-items-center" style={{ width: size, height: size }}>
    <svg width={size} height={size} className="-rotate-90" role="img" aria-label={segments.map((s) => `${s.label} ${s.value}`).join(', ')}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-ink-50)" strokeWidth={stroke} />
      {segments.map((s, i) => {
        const len = Math.max(0, (s.value / total) * c - gap); const offset = -acc; acc += (s.value / total) * c
        return <motion.circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={stroke} strokeLinecap="butt"
          initial={{ strokeDasharray: `0 ${c}`, strokeDashoffset: offset }} animate={{ strokeDasharray: `${len} ${c}`, strokeDashoffset: offset }} transition={reduce ? { duration: 0 } : { duration: 1.1, ease, delay: 0.15 * i }} />
      })}
    </svg>
    <div className="absolute inset-0 grid place-content-center text-center">{children}</div>
  </div>
}

/** Streaming line for live IMU samples (degrees, 0–150). */
export function LiveTrace({ samples, height = 160, max = 150, window = 400 }: { samples: number[]; height?: number; max?: number; window?: number }) {
  const w = 600
  const pts = samples.slice(-window)
  const step = w / (window - 1)
  const offset = window - pts.length
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${((i + offset) * step).toFixed(1)} ${(height - (v / max) * (height - 8) - 4).toFixed(1)}`).join(' ')
  const last = pts[pts.length - 1]
  return <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="h-full w-full" aria-hidden>
    {[0, 30, 60, 90, 120, 150].map((g) => <line key={g} x1="0" x2={w} y1={height - (g / max) * (height - 8) - 4} y2={height - (g / max) * (height - 8) - 4} stroke="var(--color-ink-100)" strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
    {pts.length > 1 && <path d={`${d} L ${w} ${height} L ${(offset * step).toFixed(1)} ${height} Z`} fill="var(--color-brand-500)" opacity="0.08" />}
    {pts.length > 1 && <path d={d} fill="none" stroke="var(--color-brand-600)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />}
    {last !== undefined && <circle cx={w} cy={height - (last / max) * (height - 8) - 4} r="4" fill="var(--color-accent-500)" />}
  </svg>
}

export function Sparkline({ values, height = 48, color = 'var(--color-brand-600)', max: maxIn }: { values: number[]; height?: number; color?: string; max?: number }) {
  if (values.length < 2) return null
  const w = 200; const max = maxIn ?? Math.max(...values); const min = Math.min(0, ...values)
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${((i / (values.length - 1)) * w).toFixed(1)} ${(height - ((v - min) / (max - min || 1)) * (height - 4) - 2).toFixed(1)}`).join(' ')
  return <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="h-full w-full" aria-hidden>
    <motion.path d={d} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.2, ease }} />
  </svg>
}
