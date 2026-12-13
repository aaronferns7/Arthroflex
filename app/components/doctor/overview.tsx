'use client'

import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Activity, AlertTriangle, ArrowRight, Check, Download, Maximize2, Send, Users, CheckCircle2, Clock } from 'lucide-react'
import { useLang } from '@/lib/i18n'
import { navigate } from '@/lib/router'
import { useRows, type Row } from '@/lib/hooks'
import { useStore } from '@/lib/store'
import { regionTotals, weeklySeries, today } from '@/lib/data'
import { fmtDate, fmtInt, fmtPct, fmtRelative, fmtDeg } from '@/lib/format'
import { Avatar, Button, Card, CardHeader, Num, RiskPill, Segmented, EmptyState, Pill } from '@/components/ui'
import { Page, Reveal, Stagger, StaggerItem } from '@/components/motion'
import { PageHeader, notify } from '@/components/shell'
import { Knee, type KneeMode } from '@/components/knee'
import { Donut, TrendArea } from '@/components/charts'

export function downloadCsv(rows: Row[], name: string) {
  const head = ['id', 'name', 'age', 'sex', 'village', 'district', 'occupation', 'screened_at', 'score', 'risk', 'status', 'flexion_deg', 'gait_symmetry_pct']
  const lines = rows.map(({ p, d }) => [p.id, p.name.en, p.age, p.sex, p.village.en, p.district, p.occupation, p.screenedAt, d.score, d.risk, d.status, p.motion.flexion, p.motion.gait].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
  const blob = new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' })
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/** Patients recorded during this session (not part of the seeded district aggregates). */
export const sessionOnly = (rows: Row[]) => rows.filter((r) => r.p.id.startsWith('p-new')).map((r) => r.p)

export function DoctorOverview() {
  const { t, tf, L, lang, risk, district } = useLang()
  const rows = useRows()
  const totals = regionTotals(sessionOnly(rows))
  const queue = rows.filter((r) => r.d.status === 'Needs review').sort((a, b) => b.d.score - a.d.score)
  const spotlight = queue[0] ?? rows[0]
  const [mode, setMode] = useState<KneeMode>('anatomy')
  const series = useMemo(() => weeklySeries(totals.screened).slice(-13), [totals.screened])
  const highShare = totals.high / totals.screened
  const start = today().getTime()
  const chart = series.map((v, i) => ({ label: fmtDate(new Date(start - (12 - i) * 7 * 86_400_000).toISOString(), lang, { day: 'numeric', month: 'short' }), value: v, value2: Math.round(v * highShare) }))

  return <Page className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
    <PageHeader eyebrow={t('clinicalPortal')} title={t('titleClinical')} description={t('overviewCopy')}
      actions={<Button onClick={() => { downloadCsv(rows, 'arthroflex-screenings.csv'); notify(t('reportExported')) }}><Download size={16} />{t('exportReport')}</Button>} />

    <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {[
        { label: t('totalScreened'), value: totals.screened, sub: t('acrossDistricts'), icon: Users, tone: 'bg-brand-50 text-brand-700', to: '/doctor/analytics' },
        { label: t('highRisk'), value: totals.high, sub: tf('ofTotal', { p: fmtPct(totals.high, totals.screened) }), icon: AlertTriangle, tone: 'bg-high-50 text-high-700', to: '/doctor/analytics?risk=High' },
        { label: t('moderateRisk'), value: totals.moderate, sub: tf('ofTotal', { p: fmtPct(totals.moderate, totals.screened) }), icon: Activity, tone: 'bg-moderate-50 text-moderate-700', to: '/doctor/analytics?risk=Moderate' },
        { label: t('lowRisk'), value: totals.low, sub: tf('ofTotal', { p: fmtPct(totals.low, totals.screened) }), icon: Check, tone: 'bg-low-50 text-low-700', to: '/doctor/analytics?risk=Low' },
      ].map((k) => <StaggerItem key={k.label}><motion.button whileHover={{ y: -3 }} onClick={() => navigate(k.to)} className="group w-full rounded-card border border-ink-100 bg-surface p-4 text-left shadow-soft transition-shadow hover:shadow-lift sm:p-5">
        <div className="flex items-center justify-between"><span className={`grid size-9 place-items-center rounded-xl ${k.tone}`}><k.icon size={17} /></span><ArrowRight size={15} className="text-ink-300 transition-transform group-hover:translate-x-1" /></div>
        <div className="mt-4 text-sm text-ink-500">{k.label}</div><div className="mt-0.5 text-2xl font-semibold tracking-tight sm:text-4xl"><Num value={k.value} /></div><div className="mt-1 text-xs text-ink-400">{k.sub}</div>
      </motion.button></StaggerItem>)}
    </Stagger>

    {spotlight && <Reveal><Card className="overflow-hidden p-0">
      <div className="grid lg:grid-cols-[1.3fr_1fr]">
        <div className="relative min-h-[360px] bg-gradient-to-br from-ink-50 via-surface to-accent-50/50">
          <div className="grid-paper absolute inset-0 opacity-50" />
          <div className="relative flex items-start justify-between p-5"><div><div className="flex items-center gap-2"><span className="text-base font-semibold">{L(spotlight.p.name)}</span><Pill tone="accent">{t('spotlightCase')}</Pill></div><div className="text-xs text-ink-500">{spotlight.p.id.toUpperCase()} · {fmtRelative(spotlight.p.screenedAt, lang)}</div></div>
            <button aria-label={t('openFullReport')} onClick={() => navigate(`/doctor/patients/${spotlight.p.id}`)} className="grid size-9 place-items-center rounded-xl border border-ink-100 bg-surface hover:bg-ink-50"><Maximize2 size={15} /></button></div>
          <div className="relative mx-auto h-80 w-72 sm:h-[22rem] sm:w-80"><Knee angle={mode === 'sensor' ? spotlight.p.motion.flexion * 0.55 : 12} mode={mode} risk={spotlight.d.risk} className="h-full w-full" /></div>
          <motion.div initial={{ opacity: 0, x: 16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.4 }} className="absolute right-4 top-1/2 hidden items-center gap-2 rounded-xl border border-ink-100 bg-surface px-3 py-2 shadow-lift sm:flex">
            <span><span className="block text-sm font-semibold">{t('rightKnee')}</span><span className="text-xs text-ink-500">{spotlight.d.markers[0] ? t(spotlight.d.markers[0]) : t('noMarkers')}</span></span><ArrowRight size={14} className="text-ink-400" />
          </motion.div>
          <div className="absolute bottom-4 left-4"><Segmented size="sm" value={mode} onChange={setMode} ariaLabel={t('viewMode')} options={[{ value: 'anatomy', label: t('modeAnatomy') }, { value: 'sensor', label: t('modeSensor') }, { value: 'load', label: t('modeLoad') }]} /></div>
        </div>
        <div className="flex flex-col border-t border-ink-100 p-6 lg:border-l lg:border-t-0">
          <div className="grid grid-cols-3 gap-4 border-b border-ink-100 pb-5">
            <div><div className="text-xs text-ink-500">{t('colRiskScore')}</div><div className="tnum mt-1 text-2xl font-semibold">{spotlight.d.score}<span className="text-sm font-normal text-ink-400">/100</span></div></div>
            <div><div className="text-xs text-ink-500">{t('maxFlexion')}</div><div className="tnum mt-1 text-2xl font-semibold">{fmtDeg(spotlight.p.motion.flexion)}</div></div>
            <div><div className="text-xs text-ink-500">{t('gaitSymmetry')}</div><div className="tnum mt-1 text-2xl font-semibold">{spotlight.p.motion.gait}%</div></div>
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-4 text-sm">
            <div><dt className="text-xs text-ink-500">{t('age')}</dt><dd className="font-semibold">{tf('ageYears', { n: spotlight.p.age })}</dd></div>
            <div><dt className="text-xs text-ink-500">{t('district')}</dt><dd className="font-semibold">{district(spotlight.p.district)}</dd></div>
            <div><dt className="text-xs text-ink-500">{t('riskWord')}</dt><dd><RiskPill risk={spotlight.d.risk} label={risk(spotlight.d.risk)} /></dd></div>
          </dl>
          <p className="mt-5 text-sm text-ink-500">{t('drawerInsight')}</p>
          <div className="mt-auto flex flex-wrap gap-2 pt-6"><Button variant="primary" onClick={() => navigate(`/doctor/patients/${spotlight.p.id}`)}>{t('viewAssessment')}<ArrowRight size={16} /></Button><Button onClick={() => navigate('/doctor/priority')}>{tf('needClinicalReview', { n: queue.length })}</Button></div>
        </div>
      </div>
    </Card></Reveal>}

    <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
      <Reveal><Card className="p-5 sm:p-6"><CardHeader eyebrow={t('regionLast13Weeks')} title={t('screeningActivity')} action={<div className="flex gap-3 text-xs text-ink-500"><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-series-1" />{t('screened')}</span><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-series-2" />{t('highRisk')}</span></div>} />
        <div className="mt-4"><TrendArea data={chart} unit={t('screened')} unit2={t('highRisk')} /></div></Card></Reveal>
      <Reveal delay={0.06}><Card className="p-5 sm:p-6"><CardHeader eyebrow={t('currentCohort')} title={t('oaRiskDistribution')} />
        <div className="mt-6 flex flex-col items-center gap-6">
          <Donut segments={[{ value: totals.low, color: 'var(--color-low-500)', label: risk('Low') }, { value: totals.moderate, color: 'var(--color-moderate-500)', label: risk('Moderate') }, { value: totals.high, color: 'var(--color-high-500)', label: risk('High') }]}>
            <div className="text-2xl font-semibold tracking-tight"><Num value={totals.screened} /></div><div className="text-xs text-ink-500">{t('screened')}</div>
          </Donut>
          <div className="grid w-full grid-cols-3 gap-2 text-center">{([['Low', totals.low, 'bg-low-500'], ['Moderate', totals.moderate, 'bg-moderate-500'], ['High', totals.high, 'bg-high-500']] as const).map(([k, v, c]) => <div key={k} className="rounded-xl bg-ink-50/70 p-2"><div className="flex items-center justify-center gap-1.5 text-xs text-ink-500"><span className={`size-2 rounded-full ${c}`} />{risk(k)}</div><div className="tnum text-sm font-semibold">{fmtPct(v, totals.screened)}</div><div className="tnum text-xs text-ink-400">{fmtInt(v)}</div></div>)}</div>
        </div></Card></Reveal>
    </div>

    <Reveal><div className="flex items-end justify-between"><h2 className="text-2xl font-semibold tracking-tight">{t('priorityCasesHeading')}</h2><Button size="sm" variant="ghost" onClick={() => navigate('/doctor/priority')}>{t('viewQueue')}<ArrowRight size={14} /></Button></div></Reveal>
    <QueueList rows={queue.slice(0, 5)} />
  </Page>
}

export function QueueList({ rows }: { rows: Row[] }) {
  const { t, tf, L, lang, district } = useLang()
  const markReviewed = useStore((s) => s.markReviewed); const addReferral = useStore((s) => s.addReferral)
  const referrals = useStore((s) => s.referrals)
  if (!rows.length) return <Card><EmptyState icon={<CheckCircle2 size={20} />} title={t('queueClear')} /></Card>
  return <Card className="overflow-hidden"><ul>
    <AnimatePresence initial={false}>{rows.map(({ p, d }, i) => { const referred = referrals.some((r) => r.patientId === p.id && r.status !== 'Completed')
      return <motion.li key={p.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 80, height: 0 }} transition={{ duration: 0.3, delay: i * 0.03 }} className="overflow-hidden border-b border-ink-100 last:border-0">
        <div className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:flex-nowrap sm:px-5">
          <span className="tnum hidden w-6 text-sm font-semibold text-ink-300 sm:block">{i + 1}</span>
          <Avatar name={L(p.name)} id={p.id} />
          <button onClick={() => navigate(`/doctor/patients/${p.id}`)} className="min-w-0 flex-1 text-left"><div className="truncate text-sm font-semibold hover:underline">{L(p.name)}</div><div className="flex items-center gap-1.5 truncate text-xs text-ink-500"><Clock size={11} />{fmtRelative(p.screenedAt, lang)} · {tf('ageYears', { n: p.age })} · {district(p.district)}</div></button>
          <div className="hidden text-right text-xs md:block"><div className="text-ink-500">{t('colROM')}</div><div className="tnum font-semibold">{fmtDeg(p.motion.flexion)}</div></div>
          <div className="hidden text-right text-xs md:block"><div className="text-ink-500">{t('colGait')}</div><div className="tnum font-semibold">{p.motion.gait}%</div></div>
          <span className="tnum grid size-11 place-items-center rounded-xl bg-high-50 text-sm font-semibold text-high-700">{d.score}</span>
          <div className="flex gap-1.5">
            <Button size="sm" variant={referred ? 'soft' : 'outline'} disabled={referred} onClick={() => { addReferral({ patientId: p.id, status: 'Pending', facilityDistrict: p.district, urgent: d.score >= 85, note: '' }); notify(tf('referralCreatedFor', { name: L(p.name) })) }}>{referred ? <Check size={14} /> : <Send size={14} />}<span className="hidden sm:inline">{referred ? t('referralSent') : t('refer')}</span></Button>
            <Button size="sm" variant="primary" onClick={() => { markReviewed(p.id); notify(tf('reviewedName', { name: L(p.name) }), { undo: () => markReviewed(p.id, false), undoLabel: t('undo') }) }}><Check size={14} /><span className="hidden sm:inline">{t('markReviewed')}</span></Button>
          </div>
        </div>
      </motion.li> })}</AnimatePresence>
  </ul></Card>
}

export function PriorityCases() {
  const { t, tf } = useLang()
  const rows = useRows()
  const [sort, setSort] = useState<'score' | 'waiting'>('score')
  const queue = rows.filter((r) => r.d.status === 'Needs review').sort((a, b) => sort === 'score' ? b.d.score - a.d.score : a.p.screenedAt.localeCompare(b.p.screenedAt))
  const reviewed = rows.filter((r) => r.d.status === 'Reviewed').length
  return <Page className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
    <PageHeader eyebrow={t('clinicalPortal')} title={t('titlePriority')} description={t('prioritizedBySimulated')} actions={<Segmented size="sm" value={sort} onChange={setSort} ariaLabel={t('sortBy')} options={[{ value: 'score', label: t('sortScore') }, { value: 'waiting', label: t('sortWaiting') }]} />} />
    <Reveal><div className="flex flex-col gap-4 rounded-panel border border-high-500/20 bg-gradient-to-r from-high-50 to-surface p-5 sm:flex-row sm:items-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-high-500 text-white"><AlertTriangle size={20} /></span>
      <div className="flex-1"><div className="text-lg font-semibold">{tf('needClinicalReview', { n: queue.length })}</div><div className="text-sm text-ink-500">{tf('reviewedSoFar', { n: reviewed })}</div></div>
      <RiskPill risk="High" label={t('actionRecommended')} size="md" />
    </div></Reveal>
    <QueueList rows={queue} />
  </Page>
}
