'use client'

import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, LayoutGrid, List, Plus, Search, SearchX } from 'lucide-react'
import { useLang } from '@/lib/i18n'
import { navigate, useRoute } from '@/lib/router'
import { useRows, searchable, type Row } from '@/lib/hooks'
import { useStore } from '@/lib/store'
import { DISTRICTS } from '@/lib/maharashtra'
import { fmtDate } from '@/lib/format'
import type { Risk } from '@/lib/scoring'
import { Avatar, Button, Chip, EmptyState, RiskPill, Segmented, Pill } from '@/components/ui'
import { Page } from '@/components/motion'
import { PageHeader } from '@/components/shell'
import { Sparkline } from '@/components/charts'

const allNames = (id: string) => { const d = DISTRICTS.find((x) => x.id === id); return d ? `${d.name.en} ${d.name.hi} ${d.name.mr}` : id }
export function filterRows(rows: Row[], q: string, risk: Risk | 'All') {
  const query = q.trim().toLowerCase()
  return rows.filter((r) => (risk === 'All' || r.d.risk === risk) && (!query || searchable(r.p, allNames(r.p.district)).includes(query)))
}

export function FieldPatients() {
  const { t, tf, L, lang, district, status } = useLang()
  const { path } = useRoute()
  const rows = useRows()
  const resetScreening = useStore((s) => s.resetScreening)
  const initialRisk = (new URLSearchParams(path.split('?')[1] ?? '').get('risk') as Risk | null) ?? 'All'
  const [q, setQ] = useState('')
  const [risk, setRisk] = useState<Risk | 'All'>(initialRisk)
  const [sort, setSort] = useState<'recent' | 'score'>('recent')
  const [view, setView] = useState<'list' | 'grid'>('list')
  const shown = useMemo(() => { const f = filterRows(rows, q, risk); return sort === 'score' ? [...f].sort((a, b) => b.d.score - a.d.score) : f }, [rows, q, risk, sort])
  const count = (r: Risk | 'All') => filterRows(rows, q, r).length

  return <Page className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
    <PageHeader eyebrow={tf('fieldRecordsTotal', { n: rows.length })} title={t('patientsHeading')} description={t('recordsSaved')}
      actions={<Button variant="primary" onClick={() => { resetScreening(); navigate('/field/screening') }}><Plus size={16} />{t('newPatient')}</Button>} />

    <div className="sticky top-16 z-10 -mx-4 space-y-3 bg-canvas/85 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1"><Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchPatients')} aria-label={t('searchPatients')} className="field h-11 pl-10" /></div>
        <div className="flex gap-2">
          <Segmented size="sm" value={sort} onChange={setSort} ariaLabel={t('sortBy')} options={[{ value: 'recent', label: t('sortRecent') }, { value: 'score', label: t('sortScore') }]} />
          <Segmented size="sm" value={view} onChange={setView} ariaLabel={t('viewMode')} options={[{ value: 'list', label: <List size={14} aria-label={t('listView')} /> }, { value: 'grid', label: <LayoutGrid size={14} aria-label={t('gridView')} /> }]} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">{(['All', 'High', 'Moderate', 'Low'] as const).map((r) => <Chip key={r} active={risk === r} onClick={() => setRisk(r)} count={count(r)}>{r === 'All' ? t('all') : t(r === 'High' ? 'highRisk' : r === 'Moderate' ? 'moderateRisk' : 'lowRisk')}</Chip>)}</div>
    </div>

    {shown.length === 0 ? <EmptyState icon={<SearchX size={20} />} title={t('noPatientsFound')} action={<Button size="sm" onClick={() => { setQ(''); setRisk('All') }}>{t('clearFilters')}</Button>} /> :
      <motion.ul layout className={view === 'grid' ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' : 'overflow-hidden rounded-card border border-ink-100 bg-surface shadow-soft'}>
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map(({ p, d }) => <motion.li key={p.id} layout initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.25 }} className={view === 'list' ? 'border-b border-ink-100 last:border-0' : ''}>
            {view === 'list' ? <button onClick={() => navigate(`/field/patients/${p.id}`)} className="group flex w-full items-center gap-4 px-4 py-3.5 text-left transition-colors hover:bg-ink-50 sm:px-5">
              <Avatar name={L(p.name)} id={p.id} />
              <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{L(p.name)}</div><div className="truncate text-xs text-ink-500">{tf('ageYears', { n: p.age })} · {L(p.village)}, {district(p.district)}</div></div>
              <span className="hidden text-xs text-ink-400 md:block">{fmtDate(p.screenedAt, lang)}</span>
              <span className="hidden sm:block"><Pill>{status(d.status)}</Pill></span>
              <RiskPill risk={d.risk} />
              <span className="tnum w-12 text-right text-sm font-semibold">{d.score}<span className="text-xs font-normal text-ink-400">/100</span></span>
              <ArrowRight size={16} className="hidden text-ink-300 transition-transform group-hover:translate-x-1 sm:block" />
            </button> : <motion.button whileHover={{ y: -3 }} onClick={() => navigate(`/field/patients/${p.id}`)} className="w-full rounded-card border border-ink-100 bg-surface p-5 text-left shadow-soft transition-shadow hover:shadow-lift">
              <div className="flex items-center gap-3"><Avatar name={L(p.name)} id={p.id} /><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{L(p.name)}</div><div className="truncate text-xs text-ink-500">{L(p.village)}, {district(p.district)}</div></div><RiskPill risk={d.risk} /></div>
              <div className="mt-4 h-12">{p.trace && <Sparkline values={p.trace} max={150} color={d.risk === 'High' ? 'var(--color-high-500)' : d.risk === 'Moderate' ? 'var(--color-moderate-500)' : 'var(--color-low-500)'} />}</div>
              <div className="mt-3 flex items-end justify-between"><div><div className="text-xs text-ink-500">{t('maxFlexion')}</div><div className="tnum text-lg font-semibold">{p.motion.flexion}°</div></div><div className="text-right"><div className="text-xs text-ink-500">{t('colRiskScore')}</div><div className="tnum text-lg font-semibold">{d.score}<span className="text-xs font-normal text-ink-400">/100</span></div></div></div>
            </motion.button>}
          </motion.li>)}
        </AnimatePresence>
      </motion.ul>}
  </Page>
}
