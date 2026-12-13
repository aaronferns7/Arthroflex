'use client'

import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Activity, AlertTriangle, ArrowRight, Check, MapPin, Users, ChevronDown } from 'lucide-react'
import { useLang } from '@/lib/i18n'
import { navigate, useRoute } from '@/lib/router'
import { useRows } from '@/lib/hooks'
import { DISTRICTS, DIVISIONS, districtById } from '@/lib/maharashtra'
import { regionTotals, weeklySeries, today, type RiskCounts } from '@/lib/data'
import { fmtDate, fmtInt, fmtPct, pctValue } from '@/lib/format'
import type { Risk } from '@/lib/scoring'
import { Avatar, Bar, Button, Card, CardHeader, Chip, Num, RiskPill, Segmented, Pill } from '@/components/ui'
import { Page, Reveal, Stagger, StaggerItem } from '@/components/motion'
import { PageHeader } from '@/components/shell'
import { Bars, TrendArea } from '@/components/charts'
import { sessionOnly } from '@/components/doctor/overview'

type Period = '4' | '13' | '52'
/** Split `total` into parts proportional to `weights` that sum exactly to `total` (largest remainder). */
export function apportion(total: number, weights: number[]) {
  const sum = weights.reduce((a, b) => a + b, 0) || 1
  const raw = weights.map((w) => (w / sum) * total); const out = raw.map(Math.floor)
  let rest = total - out.reduce((a, b) => a + b, 0)
  raw.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rest > 0) { out[i]++; rest-- } })
  return out
}
const seedOf = (id: string) => [...id].reduce((a, c) => a + c.charCodeAt(0), 0)

export function ScreeningAnalytics() {
  const { t, tf, lang, risk: riskLabel, district: dName, period: periodLabel, occupation } = useLang()
  const { path } = useRoute()
  const params = new URLSearchParams(path.split('?')[1] ?? '')
  const rows = useRows()
  const [period, setPeriod] = useState<Period>('13')
  const [district, setDistrict] = useState(params.get('district') ?? 'all')
  const [risk, setRisk] = useState<Risk | 'All'>((params.get('risk') as Risk) ?? 'All')
  const [showAll, setShowAll] = useState(false)
  const base: RiskCounts = regionTotals(sessionOnly(rows), district)
  const weeks = Number(period)
  const series = useMemo(() => weeklySeries(base.screened, district === 'all' ? 7 : seedOf(district)).slice(-weeks), [base.screened, district, weeks])
  const periodTotal = series.reduce((a, b) => a + b, 0)
  const [high, moderate, low] = apportion(periodTotal, [base.high, base.moderate, base.low])
  const share = risk === 'All' ? 1 : (risk === 'High' ? base.high : risk === 'Moderate' ? base.moderate : base.low) / base.screened
  const start = today().getTime()
  const chart = series.map((v, i) => ({ label: fmtDate(new Date(start - (weeks - 1 - i) * 7 * 86_400_000).toISOString(), lang, { day: 'numeric', month: 'short' }), value: Math.round(v * share), ...(risk === 'All' ? { value2: Math.round((v * base.high) / base.screened) } : {}) }))
  const filtered = risk === 'All' ? periodTotal : risk === 'High' ? high : risk === 'Moderate' ? moderate : low
  const records = rows.filter((r) => (district === 'all' || r.p.district === district) && (risk === 'All' || r.d.risk === risk))
  const ageBands = [['<45', 0, 44], ['45–54', 45, 54], ['55–64', 55, 64], ['65+', 65, 200]] as const
  const ageData = ageBands.map(([label, lo, hi]) => ({ label, value: records.filter((r) => r.p.age >= lo && r.p.age <= hi).length }))
  const occData = Array.from(new Set(records.map((r) => r.p.occupation))).map((o) => ({ label: occupation(o), value: records.filter((r) => r.p.occupation === o).length })).sort((a, b) => b.value - a.value)
  const table = [...DISTRICTS].sort((a, b) => b.high / b.screened - a.high / a.screened)
  const maxRate = Math.max(...table.map((d) => d.high / d.screened))

  return <Page className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
    <PageHeader eyebrow={t('regionUpdatedToday')} title={t('titleAnalytics')} description={t('analyticsCopy')} />
    <div className="sticky top-16 z-10 -mx-4 flex flex-col gap-3 bg-canvas/85 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:flex-row lg:items-center">
      <Segmented size="sm" value={period} onChange={setPeriod} ariaLabel={t('timePeriod')} options={[{ value: '4', label: periodLabel('30 days') }, { value: '13', label: periodLabel('90 days') }, { value: '52', label: periodLabel('12 months') }]} />
      <select value={district} onChange={(e) => setDistrict(e.target.value)} aria-label={t('district')} className="field h-9 lg:w-56"><option value="all">{t('allDistricts')}</option>{[...DISTRICTS].sort((a, b) => a.name.en.localeCompare(b.name.en)).map((d) => <option key={d.id} value={d.id}>{dName(d.id)}</option>)}</select>
      <div className="flex flex-wrap gap-2">{(['All', 'High', 'Moderate', 'Low'] as const).map((r) => <Chip key={r} className="h-8" active={risk === r} onClick={() => setRisk(r)}>{r === 'All' ? t('all') : riskLabel(r)}</Chip>)}</div>
    </div>

    <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4" key={`${period}-${district}-${risk}`}>
      {[[t('filteredScreenings'), filtered, tf('periodView', { period: periodLabel(period === '4' ? '30 days' : period === '13' ? '90 days' : '12 months') }), Users, 'bg-brand-50 text-brand-700'], [t('highRisk'), high, tf('ofTotal', { p: fmtPct(high, periodTotal) }), AlertTriangle, 'bg-high-50 text-high-700'], [t('moderateRisk'), moderate, tf('ofTotal', { p: fmtPct(moderate, periodTotal) }), Activity, 'bg-moderate-50 text-moderate-700'], [t('lowRisk'), low, tf('ofTotal', { p: fmtPct(low, periodTotal) }), Check, 'bg-low-50 text-low-700']].map(([l, v, s, I, tone], i) => { const Icon = I as typeof Users
        return <StaggerItem key={i}><Card className="p-4 sm:p-5"><span className={`grid size-9 place-items-center rounded-xl ${tone}`}><Icon size={17} /></span><div className="mt-4 text-sm text-ink-500">{l as string}</div><div className="text-2xl font-semibold tracking-tight sm:text-4xl"><Num value={v as number} /></div><div className="mt-1 text-xs text-ink-400">{s as string}</div></Card></StaggerItem> })}
    </Stagger>

    <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
      <Reveal><Card className="p-5 sm:p-6"><CardHeader eyebrow={t('screeningsByWeek')} title={t('activityTrend')} action={<Pill>{district === 'all' ? t('allDistricts') : dName(district)}</Pill>} /><div className="mt-4"><TrendArea key={`${period}-${district}-${risk}`} data={chart} unit={risk === 'All' ? t('screened') : riskLabel(risk)} unit2={t('highRisk')} /></div></Card></Reveal>
      <Reveal delay={0.05}><Card className="p-5 sm:p-6"><CardHeader eyebrow={t('filteredCohort')} title={t('riskDistribution')} />
        <div className="mt-6 space-y-5">{([['High', high, 'var(--color-high-500)'], ['Moderate', moderate, 'var(--color-moderate-500)'], ['Low', low, 'var(--color-low-500)']] as const).map(([k, v, c], i) => <div key={k} className={risk !== 'All' && risk !== k ? 'opacity-40' : ''}>
          <div className="mb-1.5 flex justify-between text-sm"><span className="text-ink-700">{riskLabel(k)}</span><span className="tnum font-semibold">{fmtInt(v)} <span className="font-normal text-ink-400">· {fmtPct(v, periodTotal)}</span></span></div>
          <Bar key={`${period}-${district}`} value={pctValue(v, periodTotal)} color={c} delay={i * 0.1} className="h-3" />
        </div>)}</div>
        <p className="mt-6 text-xs text-ink-400">{tf('sumsTo', { n: fmtInt(periodTotal) })}</p>
      </Card></Reveal>
    </div>

    <div className="grid gap-4 lg:grid-cols-2">
      <Reveal><Card className="p-5 sm:p-6"><CardHeader eyebrow={tf('fromRecords', { n: records.length })} title={t('ageBreakdown')} /><div className="mt-4"><Bars data={ageData} unit={t('patients')} colors={['var(--color-series-1)']} /></div></Card></Reveal>
      <Reveal delay={0.05}><Card className="p-5 sm:p-6"><CardHeader eyebrow={tf('fromRecords', { n: records.length })} title={t('occupationBreakdown')} />
        <div className="mt-5 space-y-3">{occData.length ? occData.map((o, i) => <div key={o.label}><div className="mb-1 flex justify-between text-sm"><span className="text-ink-700">{o.label}</span><span className="tnum font-semibold">{o.value}</span></div><Bar value={o.value} max={occData[0].value} color={`var(--color-series-${(i % 5) + 1})`} delay={i * 0.05} /></div>) : <p className="text-sm text-ink-500">{t('noPatientsFound')}</p>}</div></Card></Reveal>
    </div>

    <Reveal><Card className="overflow-hidden">
      <div className="p-5 sm:p-6"><CardHeader eyebrow={t('districtBreakdown')} title={t('coverageAndRisk')} action={<Pill>{tf('districtsCount', { n: DISTRICTS.length })}</Pill>} /></div>
      <div className="scroll-thin overflow-x-auto"><table className="w-full min-w-[640px] text-sm">
        <thead className="bg-ink-50/60 text-xs text-ink-500"><tr><th className="px-5 py-3 text-left font-medium">{t('colDistrict')}</th><th className="px-5 py-3 text-left font-medium">{t('division')}</th><th className="px-5 py-3 text-right font-medium">{t('colScreened')}</th><th className="px-5 py-3 text-right font-medium">{t('colHighRisk')}</th><th className="w-1/4 px-5 py-3 text-left font-medium">{t('highRiskRate')}</th></tr></thead>
        <tbody>{(showAll ? table : table.slice(0, 10)).map((d) => <tr key={d.id} onClick={() => setDistrict(d.id)} className={`cursor-pointer border-t border-ink-100 hover:bg-ink-50/60 ${district === d.id ? 'bg-brand-50/50' : ''}`}>
          <td className="px-5 py-3 font-semibold">{dName(d.id)}</td><td className="px-5 py-3 text-ink-500">{DIVISIONS.find((v) => v.id === d.division)?.[lang] ?? d.division}</td>
          <td className="tnum px-5 py-3 text-right">{fmtInt(d.screened)}</td><td className="tnum px-5 py-3 text-right">{fmtInt(d.high)}</td>
          <td className="px-5 py-3"><div className="flex items-center gap-3"><Bar value={d.high / d.screened} max={maxRate} color="var(--color-high-500)" className="flex-1" /><span className="tnum w-12 text-right text-xs font-semibold">{fmtPct(d.high, d.screened)}</span></div></td>
        </tr>)}</tbody>
      </table></div>
      <div className="border-t border-ink-100 p-3 text-center"><Button size="sm" variant="ghost" onClick={() => setShowAll((v) => !v)}>{showAll ? t('showLess') : tf('showAllN', { n: DISTRICTS.length })}<motion.span animate={{ rotate: showAll ? 180 : 0 }}><ChevronDown size={14} /></motion.span></Button></div>
    </Card></Reveal>
  </Page>
}

/* ---------- District map ---------- */
const BIN_COLORS = ['#1f9d6b', '#8bbf5a', '#e0b030', '#ea7a3c', '#e0514b']
const binOf = (rate: number) => rate < 0.07 ? 0 : rate < 0.09 ? 1 : rate < 0.11 ? 2 : rate < 0.13 ? 3 : 4
const project = (lon: number, lat: number) => ({ x: (lon - 72.3) * 92, y: (21.9 - lat) * 100 })
function hull(points: { x: number; y: number }[]) {
  const p = [...points].sort((a, b) => a.x - b.x || a.y - b.y)
  const cross = (o: typeof p[0], a: typeof p[0], b: typeof p[0]) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
  const lower: typeof p = []; for (const pt of p) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], pt) <= 0) lower.pop(); lower.push(pt) }
  const upper: typeof p = []; for (const pt of [...p].reverse()) { while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], pt) <= 0) upper.pop(); upper.push(pt) }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)]
}

export function DistrictMap() {
  const { t, tf, L, lang, district: dName } = useLang()
  const rows = useRows()
  const [selected, setSelected] = useState('beed')
  const [hover, setHover] = useState<string | null>(null)
  const [division, setDivision] = useState('all')
  const pts = DISTRICTS.map((d) => ({ d, ...project(d.lon, d.lat), r: 9 + ((d.screened - 230) / 260) * 11, rate: d.high / d.screened }))
  const outline = hull(pts.map(({ x, y }) => ({ x, y })))
  const sel = districtById(selected)!
  const state = regionTotals()
  const stateRate = state.high / state.screened
  const recs = rows.filter((r) => r.p.district === selected)
  const focus = hover ?? selected

  return <Page className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
    <PageHeader eyebrow={t('simulatedSurveillance')} title={t('titleSurveillance')} description={t('mapCopy')} />
    <div className="flex flex-wrap gap-2"><Chip active={division === 'all'} onClick={() => setDivision('all')}>{t('allDivisions')}</Chip>{DIVISIONS.map((v) => <Chip key={v.id} active={division === v.id} onClick={() => setDivision(v.id)}>{v[lang].replace(/\s*\(.*\)/, '')}</Chip>)}</div>
    <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
      <Card className="relative overflow-hidden p-4 sm:p-6">
        <CardHeader eyebrow={t('districtSurveillance')} title={t('highRiskRate')} action={<MapPin className="text-ink-300" />} />
        <svg viewBox="-50 -50 860 740" className="mt-2 w-full" role="img" aria-label={t('districtSurveillance')}>
          <polygon points={outline.map((p) => `${p.x},${p.y}`).join(' ')} fill="var(--color-ink-50)" stroke="var(--color-ink-50)" strokeWidth="80" strokeLinejoin="round" />
          <polygon points={outline.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="var(--color-ink-100)" strokeWidth="1" strokeDasharray="4 6" strokeLinejoin="round" transform="translate(0 0)" />
          <text x="-14" y="640" transform="rotate(-90 -14 640)" className="fill-ink-300" fontSize="13" letterSpacing="4">{t('arabianSea').toUpperCase()}</text>
          {pts.map(({ d, x, y, r, rate }, i) => { const dim = division !== 'all' && d.division !== division; const on = focus === d.id
            return <motion.g key={d.id} initial={{ opacity: 0, scale: 0 }} animate={{ opacity: dim ? 0.18 : 1, scale: 1 }} transition={{ delay: i * 0.015, type: 'spring', stiffness: 260, damping: 20 }} style={{ originX: `${x}px`, originY: `${y}px` }}
              onMouseEnter={() => setHover(d.id)} onMouseLeave={() => setHover(null)} onClick={() => setSelected(d.id)} className="cursor-pointer" role="button" tabIndex={0} aria-label={`${dName(d.id)} ${fmtPct(d.high, d.screened)}`} onKeyDown={(e) => { if (e.key === 'Enter') setSelected(d.id) }}>
              {selected === d.id && <circle cx={x} cy={y} r={r + 9} fill="none" stroke="var(--color-ink-900)" strokeWidth="2" />}
              <circle cx={x} cy={y} r={on ? r + 3 : r} fill={BIN_COLORS[binOf(rate)]} fillOpacity="0.88" stroke="#fff" strokeWidth="2" style={{ transition: 'r 200ms' }} />
            </motion.g> })}
          {(() => { const f = pts.find((p) => p.d.id === focus); if (!f) return null; const left = f.x > 560
            return <g pointerEvents="none" transform={`translate(${left ? f.x - f.r - 12 : f.x + f.r + 12} ${f.y})`}><rect x={left ? -150 : 0} y="-24" width="150" height="48" rx="12" fill="#fff" stroke="var(--color-ink-100)" /><text x={left ? -138 : 12} y="-4" fontSize="14" fontWeight="600" fill="var(--color-ink-900)">{dName(f.d.id)}</text><text x={left ? -138 : 12} y="14" fontSize="12" fill="var(--color-ink-500)">{fmtPct(f.d.high, f.d.screened)} · {fmtInt(f.d.screened)} {t('screened')}</text></g> })()}
        </svg>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-ink-500"><span>{t('highRiskRate')}</span>{['<7%', '7–9%', '9–11%', '11–13%', '≥13%'].map((l, i) => <span key={l} className="flex items-center gap-1.5"><span className="size-3 rounded-full" style={{ background: BIN_COLORS[i] }} />{l}</span>)}<span className="ml-auto">{t('bubbleSize')}</span></div>
      </Card>

      <AnimatePresence mode="wait"><motion.div key={selected} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>
        <Card className="p-6">
          <div className="eyebrow">{t('selectedDistrict')}</div>
          <h2 className="mt-1 text-4xl font-semibold tracking-tight">{dName(sel.id)}</h2>
          <p className="text-sm text-ink-500">{DIVISIONS.find((v) => v.id === sel.division)?.[lang]}</p>
          <div className="mt-6 flex items-baseline gap-2"><span className="text-6xl font-semibold tracking-tight"><Num value={sel.screened} /></span><span className="text-sm text-ink-500">{t('screened')}</span></div>
          <div className="mt-6 space-y-4">{([['High', sel.high, 'var(--color-high-500)', 'highRisk'], ['Moderate', sel.moderate, 'var(--color-moderate-500)', 'moderateRisk'], ['Low', sel.low, 'var(--color-low-500)', 'lowRisk']] as const).map(([k, v, c, label], i) => <div key={k}>
            <div className="mb-1.5 flex justify-between text-sm"><span>{t(label)}</span><span className="tnum font-semibold">{fmtPct(v, sel.screened)} <span className="font-normal text-ink-400">· {fmtInt(v)}</span></span></div>
            <Bar value={pctValue(v, sel.screened)} color={c} delay={i * 0.08} className="h-2.5" />
          </div>)}</div>
          <div className="mt-6 rounded-xl bg-ink-50/70 p-3 text-sm">{(() => { const diff = (sel.high / sel.screened - stateRate) * 100; return <span className={diff > 0 ? 'text-high-700' : 'text-low-700'}>{tf(diff > 0 ? 'aboveState' : 'belowState', { p: Math.abs(diff).toFixed(1), state: fmtPct(state.high, state.screened) })}</span> })()}</div>
          {recs.length > 0 && <div className="mt-6"><div className="text-sm font-semibold">{tf('detailedRecordsN', { n: recs.length })}</div><ul className="mt-2 space-y-1">{recs.slice(0, 4).map(({ p, d }) => <li key={p.id}><button onClick={() => navigate(`/doctor/patients/${p.id}`)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-ink-50"><Avatar name={L(p.name)} id={p.id} size={30} /><span className="flex-1 truncate text-sm">{L(p.name)}</span><RiskPill risk={d.risk} /></button></li>)}</ul></div>}
          <Button variant="primary" className="mt-6 w-full" onClick={() => navigate(`/doctor/analytics?district=${sel.id}`)}>{t('openDistrictDetail')}<ArrowRight size={15} /></Button>
        </Card>
      </motion.div></AnimatePresence>
    </div>
  </Page>
}
