'use client'

import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowDown, ArrowRight, ArrowUp, Check, Cloud, Download, Search, SearchX, Send, Sparkles, Users, Activity } from 'lucide-react'
import { useLang } from '@/lib/i18n'
import { navigate } from '@/lib/router'
import { useRows, type Row } from '@/lib/hooks'
import { useStore } from '@/lib/store'
import { DISTRICTS } from '@/lib/maharashtra'
import { fmtBmi, fmtDate, fmtDeg, fmtPct } from '@/lib/format'
import type { Risk } from '@/lib/scoring'
import { Avatar, Button, Card, Chip, EmptyState, Num, RiskPill, Sheet, Pill, Gauge, riskColorVar } from '@/components/ui'
import { Page, Reveal, Stagger, StaggerItem } from '@/components/motion'
import { PageHeader, notify } from '@/components/shell'
import { filterRows } from '@/components/field/patients'
import { ContributorBars } from '@/components/report'
import { Sparkline } from '@/components/charts'
import { downloadCsv } from '@/components/doctor/overview'

type SortKey = 'name' | 'age' | 'score' | 'flexion' | 'gait' | 'date'

export function PatientRegistry() {
  const { t, tf, L, lang, district, status } = useLang()
  const rows = useRows()
  const [q, setQ] = useState(''); const [risk, setRisk] = useState<Risk | 'All'>('All'); const [dist, setDist] = useState('all')
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'score', dir: -1 })
  const [openId, setOpenId] = useState<string | null>(null)
  const shown = useMemo(() => {
    const f = filterRows(rows, q, risk).filter((r) => dist === 'all' || r.p.district === dist)
    const val = (r: Row) => ({ name: r.p.name.en, age: r.p.age, score: r.d.score, flexion: r.p.motion.flexion, gait: r.p.motion.gait, date: r.p.screenedAt })[sort.key]
    return [...f].sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir })
  }, [rows, q, risk, dist, sort])
  const districts = Array.from(new Set(rows.map((r) => r.p.district))).sort()
  const synced = rows.filter((r) => r.p.synced).length
  const followUp = rows.filter((r) => r.d.status === 'Follow-up' || r.d.status === 'Needs review').length
  const open = rows.find((r) => r.p.id === openId)
  const Th = ({ k, children, className = '' }: { k: SortKey; children: React.ReactNode; className?: string }) => <th className={`px-4 py-3 text-left font-medium ${className}`}><button onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? (s.dir === 1 ? -1 : 1) : -1 }))} className="inline-flex items-center gap-1 hover:text-ink-900">{children}{sort.key === k && (sort.dir === 1 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}</button></th>

  return <Page className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
    <PageHeader eyebrow={t('clinicalPortal')} title={t('titleRegistry')} description={t('registryCopy')} actions={<Button onClick={() => { downloadCsv(shown, 'arthroflex-registry.csv'); notify(t('reportExported')) }}><Download size={16} />{t('exportCsv')}</Button>} />
    <Stagger className="grid gap-3 sm:grid-cols-3">
      {[[Users, t('detailedRecords'), rows.length, ''], [Activity, t('awaitingFollowUp'), followUp, ''], [Cloud, t('recordsSynced'), null, fmtPct(synced, rows.length)]].map(([I, l, v, s], i) => { const Icon = I as typeof Users
        return <StaggerItem key={i}><Card className="flex items-center gap-4 p-5"><span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon size={18} /></span><div><div className="text-2xl font-semibold tracking-tight">{v === null ? s as string : <Num value={v as number} />}</div><div className="text-sm text-ink-500">{l as string}</div></div></Card></StaggerItem> })}
    </Stagger>

    <Card className="overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-ink-100 p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchPatients')} aria-label={t('searchPatients')} className="field pl-10" /></div>
        <select value={dist} onChange={(e) => setDist(e.target.value)} aria-label={t('district')} className="field lg:w-52"><option value="all">{t('allDistricts')}</option>{districts.map((d) => <option key={d} value={d}>{district(d)}</option>)}</select>
        <div className="flex flex-wrap gap-2">{(['All', 'High', 'Moderate', 'Low'] as const).map((r) => <Chip key={r} active={risk === r} onClick={() => setRisk(r)} count={filterRows(rows, q, r).filter((x) => dist === 'all' || x.p.district === dist).length}>{r === 'All' ? t('all') : t(r === 'High' ? 'riskHigh' : r === 'Moderate' ? 'riskModerate' : 'riskLow')}</Chip>)}</div>
      </div>
      {shown.length === 0 ? <EmptyState icon={<SearchX size={20} />} title={t('noPatientsFound')} action={<Button size="sm" onClick={() => { setQ(''); setRisk('All'); setDist('all') }}>{t('clearFilters')}</Button>} /> :
        <div className="scroll-thin overflow-x-auto"><table className="w-full min-w-[820px] text-sm">
          <thead className="bg-ink-50/60 text-xs text-ink-500"><tr><Th k="name">{t('colPatient')}</Th><Th k="age">{t('colAge')}</Th><th className="px-4 py-3 text-left font-medium">{t('colDistrict')}</th><Th k="flexion">{t('colROM')}</Th><Th k="gait">{t('colGait')}</Th><Th k="score">{t('colRiskScore')}</Th><th className="px-4 py-3 text-left font-medium">{t('colStatus')}</th><Th k="date">{t('colScreenedOn')}</Th><th /></tr></thead>
          <motion.tbody layout><AnimatePresence initial={false}>{shown.map(({ p, d }) => <motion.tr key={p.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpenId(p.id)} className="cursor-pointer border-t border-ink-100 transition-colors hover:bg-ink-50/60">
            <td className="px-4 py-3"><div className="flex items-center gap-3"><Avatar name={L(p.name)} id={p.id} size={32} /><div className="min-w-0"><div className="font-semibold">{L(p.name)}</div><div className="text-xs text-ink-500">{L(p.village)}</div></div></div></td>
            <td className="tnum px-4 py-3">{p.age}</td><td className="px-4 py-3">{district(p.district)}</td>
            <td className={`tnum px-4 py-3 ${p.motion.flexion < 115 ? 'font-semibold text-high-700' : ''}`}>{fmtDeg(p.motion.flexion)}</td>
            <td className={`tnum px-4 py-3 ${p.motion.gait < 85 ? 'font-semibold text-high-700' : ''}`}>{p.motion.gait}%</td>
            <td className="px-4 py-3"><div className="flex items-center gap-2"><span className="tnum w-7 font-semibold">{d.score}</span><RiskPill risk={d.risk} /></div></td>
            <td className="px-4 py-3"><Pill>{status(d.status)}</Pill></td>
            <td className="px-4 py-3 text-ink-500">{fmtDate(p.screenedAt, lang)}</td>
            <td className="px-4 py-3"><ArrowRight size={15} className="text-ink-300" /></td>
          </motion.tr>)}</AnimatePresence></motion.tbody>
        </table></div>}
      <div className="border-t border-ink-100 px-4 py-3 text-xs text-ink-500">{tf('showingOf', { n: shown.length, total: rows.length })}</div>
    </Card>
    <CaseDrawer row={open} onClose={() => setOpenId(null)} />
  </Page>
}

export function CaseDrawer({ row, onClose }: { row?: Row; onClose: () => void }) {
  const { t, tf, L, district, occupation, pain } = useLang()
  const markReviewed = useStore((s) => s.markReviewed); const addReferral = useStore((s) => s.addReferral); const referrals = useStore((s) => s.referrals)
  const p = row?.p; const d = row?.d
  const referred = p ? referrals.some((r) => r.patientId === p.id && r.status !== 'Completed') : false
  return <Sheet open={!!row} onClose={onClose} title={t('clinicalCaseReview')}>
    {p && d && <div className="p-6">
      <div className="eyebrow">{t('clinicalCaseReview')}</div>
      <div className="mt-3 flex items-center gap-3 pr-10"><Avatar name={L(p.name)} id={p.id} size={48} /><div className="min-w-0"><h2 className="truncate text-2xl font-semibold tracking-tight">{L(p.name)}</h2><p className="text-sm text-ink-500">{tf('ageYears', { n: p.age })} · {L(p.village)}, {district(p.district)}</p></div></div>
      <div className="mt-6 flex items-center gap-5 rounded-2xl bg-ink-50/70 p-4"><Gauge value={d.score} risk={d.risk} size={104} stroke={9} /><div><RiskPill risk={d.risk} size="md" /><div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-sm"><span className="text-ink-500">{t('bmi')}</span><span className="tnum font-semibold">{fmtBmi(d.bmi)}</span><span className="text-ink-500">{t('pain')}</span><span className="font-semibold">{pain(p.pain)}</span><span className="text-ink-500">{t('occupation')}</span><span className="font-semibold">{occupation(p.occupation)}</span></div></div></div>
      <div className="mt-6"><div className="mb-2 flex justify-between text-xs text-ink-500"><span>{t('flexionCurve')}</span><span className="tnum">{t('maxFlexion')} {fmtDeg(p.motion.flexion)}</span></div><div className="h-20 rounded-xl border border-ink-100 p-2">{p.trace && <Sparkline key={p.id} values={p.trace} max={150} color={riskColorVar[d.risk]} />}</div></div>
      <h3 className="mt-6 text-sm font-semibold">{t('whyFlagged')}</h3>
      <div className="mt-3"><ContributorBars items={d.contributors} /></div>
      <p className="mt-6 flex gap-2 rounded-xl bg-brand-50 p-3 text-sm text-brand-800"><Sparkles size={16} className="mt-0.5 shrink-0" />{t('drawerInsight')}</p>
      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        <Button variant="primary" disabled={referred || d.risk === 'Low'} onClick={() => { addReferral({ patientId: p.id, status: 'Pending', facilityDistrict: p.district, urgent: d.score >= 85, note: '' }); notify(tf('referralCreatedFor', { name: L(p.name) })) }}>{referred ? <Check size={15} /> : <Send size={15} />}{referred ? t('referralSent') : t('createReferral')}</Button>
        <Button disabled={d.risk !== 'High'} onClick={() => { markReviewed(p.id, !p.reviewed); notify(p.reviewed ? t('reviewUndone') : t('patientMarkedReviewed')) }}><Check size={15} />{p.reviewed ? t('reviewed') : t('markReviewed')}</Button>
        <Button variant="ghost" className="sm:col-span-2" onClick={() => { onClose(); navigate(`/doctor/patients/${p.id}`) }}>{t('openFullReport')}<ArrowRight size={15} /></Button>
      </div>
    </div>}
  </Sheet>
}
