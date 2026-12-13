'use client'

import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Check, Clock, Columns3, Flame, Hospital, List, Plus, Search, Send, Trash2, Globe2, Database, Info, MonitorSmartphone } from 'lucide-react'
import { useLang, type Key } from '@/lib/i18n'
import { navigate } from '@/lib/router'
import { useStore } from '@/lib/store'
import { useRows } from '@/lib/hooks'
import type { Referral, ReferralStatus } from '@/lib/data'
import { fmtDate, fmtRelative } from '@/lib/format'
import { Avatar, Button, Card, FieldLabel, Modal, Num, RiskPill, Segmented, Switch, Pill, EmptyState } from '@/components/ui'
import { Page, Reveal, Stagger, StaggerItem } from '@/components/motion'
import { PageHeader, LanguageSwitch, notify } from '@/components/shell'
import { RestoreButton } from '@/components/field/sync'
import { cn } from '@/lib/utils'

const COLS: { status: ReferralStatus; key: Key; tone: string }[] = [{ status: 'Pending', key: 'refPending', tone: 'bg-accent-500' }, { status: 'In review', key: 'refInReview', tone: 'bg-brand-500' }, { status: 'Completed', key: 'refCompleted', tone: 'bg-low-500' }]

export function Referrals() {
  const { t, tf, L, lang, district, referral: refLabel } = useLang()
  const referrals = useStore((s) => s.referrals); const setStatus = useStore((s) => s.setReferralStatus)
  const remove = useStore((s) => s.removeReferral); const restore = useStore((s) => s.restoreReferral)
  const rows = useRows()
  const byId = useMemo(() => new Map(rows.map((r) => [r.p.id, r])), [rows])
  const [view, setView] = useState<'board' | 'table'>('board')
  const [q, setQ] = useState('')
  const [drag, setDrag] = useState<string | null>(null)
  const [over, setOver] = useState<ReferralStatus | null>(null)
  const [creating, setCreating] = useState(false)
  const list = referrals.filter((r) => { const row = byId.get(r.patientId); if (!row) return false; const s = `${row.p.name.en} ${row.p.name.hi} ${row.p.name.mr} ${district(row.p.district)}`.toLowerCase(); return s.includes(q.toLowerCase()) })
  const move = (r: Referral, status: ReferralStatus) => { if (r.status === status) return; const prev = r.status; setStatus(r.id, status); const row = byId.get(r.patientId); notify(tf('movedTo', { name: row ? L(row.p.name) : '', status: refLabel(status) }), { undo: () => setStatus(r.id, prev), undoLabel: t('undo') }) }
  const del = (r: Referral) => { remove(r.id); notify(t('referralRemoved'), { undo: () => restore(r), undoLabel: t('undo') }) }

  const CardItem = ({ r }: { r: Referral }) => { const row = byId.get(r.patientId)!; const idx = COLS.findIndex((c) => c.status === r.status)
    return <motion.div layout layoutId={r.id} draggable onDragStartCapture={() => setDrag(r.id)} onDragEndCapture={() => { setDrag(null); setOver(null) }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: drag === r.id ? 0.5 : 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ type: 'spring', stiffness: 400, damping: 34 }}
      className="group cursor-grab rounded-2xl border border-ink-100 bg-surface p-4 shadow-soft active:cursor-grabbing">
      <div className="flex items-start gap-3"><Avatar name={L(row.p.name)} id={row.p.id} size={36} /><div className="min-w-0 flex-1"><button onClick={() => navigate(`/doctor/patients/${row.p.id}`)} className="block truncate text-sm font-semibold hover:underline">{L(row.p.name)}</button><div className="truncate text-xs text-ink-500">{tf('ageYears', { n: row.p.age })} · {L(row.p.village)}</div></div>{r.urgent && <Pill tone="accent"><Flame size={11} />{t('urgent')}</Pill>}</div>
      <div className="mt-3 flex items-center gap-2 text-xs text-ink-500"><Hospital size={13} />{tf('districtHospital', { district: district(r.facilityDistrict) })}</div>
      <div className="mt-3 flex items-center justify-between"><div className="flex items-center gap-2"><RiskPill risk={row.d.risk} label={String(row.d.score)} /><span className="flex items-center gap-1 text-xs text-ink-400"><Clock size={11} />{fmtRelative(r.createdAt, lang)}</span></div>
        <div className="flex gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
          <button aria-label={t('moveBack')} disabled={idx === 0} onClick={() => move(r, COLS[idx - 1].status)} className="grid size-7 place-items-center rounded-lg text-ink-500 hover:bg-ink-50 disabled:opacity-30"><ArrowLeft size={14} /></button>
          <button aria-label={t('moveForward')} disabled={idx === COLS.length - 1} onClick={() => move(r, COLS[idx + 1].status)} className="grid size-7 place-items-center rounded-lg text-ink-500 hover:bg-ink-50 disabled:opacity-30"><ArrowRight size={14} /></button>
          <button aria-label={t('remove')} onClick={() => del(r)} className="grid size-7 place-items-center rounded-lg text-ink-400 hover:bg-high-50 hover:text-high-700"><Trash2 size={13} /></button>
        </div></div>
    </motion.div> }

  return <Page className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
    <PageHeader eyebrow={tf('careCoordination', { n: referrals.length })} title={t('referralMgmtHeading')} description={t('trackHandoffs')} actions={<Button variant="primary" onClick={() => setCreating(true)}><Plus size={16} />{t('newReferral')}</Button>} />
    <Stagger className="grid grid-cols-3 gap-3">{COLS.map((c) => <StaggerItem key={c.status}><Card className="p-4 sm:p-5"><div className="flex items-center gap-2 text-sm text-ink-500"><span className={`size-2 rounded-full ${c.tone}`} />{t(c.key)}</div><div className="mt-1 text-2xl font-semibold tracking-tight sm:text-4xl"><Num value={referrals.filter((r) => r.status === c.status).length} /></div></Card></StaggerItem>)}</Stagger>
    <div className="flex flex-col gap-3 sm:flex-row"><div className="relative flex-1"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" /><input value={q} onChange={(e) => setQ(e.target.value)} className="field pl-10" placeholder={t('searchReferrals')} aria-label={t('searchReferrals')} /></div>
      <Segmented size="sm" value={view} onChange={setView} ariaLabel={t('viewMode')} options={[{ value: 'board', label: <span className="flex items-center gap-1.5"><Columns3 size={14} />{t('board')}</span> }, { value: 'table', label: <span className="flex items-center gap-1.5"><List size={14} />{t('table')}</span> }]} /></div>

    {view === 'board' ? <div className="grid gap-4 md:grid-cols-3">
      {COLS.map((c) => { const items = list.filter((r) => r.status === c.status)
        return <div key={c.status} onDragOver={(e) => { e.preventDefault(); setOver(c.status) }} onDragLeave={() => setOver(null)} onDrop={() => { const r = referrals.find((x) => x.id === drag); if (r) move(r, c.status); setDrag(null); setOver(null) }}
          className={cn('rounded-panel border-2 border-dashed p-3 transition-colors', over === c.status ? 'border-brand-300 bg-brand-50/50' : 'border-transparent bg-ink-50/60')}>
          <div className="flex items-center justify-between px-2 pb-3 pt-1"><span className="flex items-center gap-2 text-sm font-semibold"><span className={`size-2 rounded-full ${c.tone}`} />{t(c.key)}</span><span className="tnum text-xs text-ink-400">{items.length}</span></div>
          <div className="flex min-h-24 flex-col gap-2"><AnimatePresence initial={false}>{items.map((r) => <CardItem key={r.id} r={r} />)}</AnimatePresence>{!items.length && <p className="px-2 py-6 text-center text-xs text-ink-400">{t('dropHere')}</p>}</div>
        </div> })}
    </div> : <Card className="overflow-hidden">{list.length === 0 ? <EmptyState icon={<Send size={20} />} title={t('noReferrals')} /> : <div className="scroll-thin overflow-x-auto"><table className="w-full min-w-[720px] text-sm">
      <thead className="bg-ink-50/60 text-xs text-ink-500"><tr><th className="px-5 py-3 text-left font-medium">{t('colPatient')}</th><th className="px-5 py-3 text-left font-medium">{t('facility')}</th><th className="px-5 py-3 text-left font-medium">{t('colRisk')}</th><th className="px-5 py-3 text-left font-medium">{t('colReferredOn')}</th><th className="px-5 py-3 text-left font-medium">{t('colStatus')}</th></tr></thead>
      <tbody>{list.map((r) => { const row = byId.get(r.patientId)!; return <tr key={r.id} className="border-t border-ink-100">
        <td className="px-5 py-3"><button onClick={() => navigate(`/doctor/patients/${row.p.id}`)} className="flex items-center gap-3 text-left"><Avatar name={L(row.p.name)} id={row.p.id} size={30} /><span className="font-semibold hover:underline">{L(row.p.name)}</span>{r.urgent && <Flame size={13} className="text-accent-600" />}</button></td>
        <td className="px-5 py-3 text-ink-600">{tf('districtHospital', { district: district(r.facilityDistrict) })}</td>
        <td className="px-5 py-3"><RiskPill risk={row.d.risk} /></td><td className="px-5 py-3 text-ink-500">{fmtDate(r.createdAt, lang)}</td>
        <td className="px-5 py-3"><select value={r.status} onChange={(e) => move(r, e.target.value as ReferralStatus)} className="field h-9 w-40" aria-label={t('colStatus')}>{COLS.map((c) => <option key={c.status} value={c.status}>{t(c.key)}</option>)}</select></td>
      </tr> })}</tbody></table></div>}</Card>}
    <NewReferral open={creating} onClose={() => setCreating(false)} />
  </Page>
}

function NewReferral({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, tf, L, district } = useLang()
  const rows = useRows(); const referrals = useStore((s) => s.referrals); const add = useStore((s) => s.addReferral)
  const eligible = rows.filter((r) => r.d.risk !== 'Low' && !referrals.some((x) => x.patientId === r.p.id && x.status !== 'Completed')).sort((a, b) => b.d.score - a.d.score)
  const [pid, setPid] = useState(''); const [urgent, setUrgent] = useState(false); const [note, setNote] = useState(''); const [err, setErr] = useState('')
  const sel = rows.find((r) => r.p.id === pid)
  const submit = () => { if (!sel) { setErr(t('errSelectPatient')); return } add({ patientId: sel.p.id, status: 'Pending', facilityDistrict: sel.p.district, urgent, note }); notify(tf('referralCreatedFor', { name: L(sel.p.name) })); setPid(''); setNote(''); setUrgent(false); setErr(''); onClose() }
  return <Modal open={open} onClose={onClose} label={t('newReferral')} className="max-w-lg">
    <h2 className="text-2xl font-semibold tracking-tight">{t('newReferral')}</h2><p className="mt-1 text-sm text-ink-500">{t('newReferralCopy')}</p>
    <div className="mt-6 space-y-4">
      <FieldLabel label={t('colPatient')} error={err}><select className="field" value={pid} aria-invalid={!!err} onChange={(e) => { setPid(e.target.value); setErr('') }}><option value="">{t('selectPatient')}</option>{eligible.map((r) => <option key={r.p.id} value={r.p.id}>{L(r.p.name)} · {r.d.score}/100 · {district(r.p.district)}</option>)}</select></FieldLabel>
      {sel && <div className="flex items-center gap-3 rounded-xl bg-ink-50/70 p-3 text-sm"><Hospital size={16} className="text-brand-600" />{tf('districtHospital', { district: district(sel.p.district) })}<RiskPill risk={sel.d.risk} className="ml-auto" /></div>}
      <FieldLabel label={t('clinicalNote')}><textarea className="field h-24 py-2" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('notePlaceholder')} /></FieldLabel>
      <div className="flex items-center justify-between rounded-xl border border-ink-100 p-3"><span className="flex items-center gap-2 text-sm font-medium"><Flame size={16} className="text-accent-600" />{t('markUrgent')}</span><Switch checked={urgent} onChange={setUrgent} label={t('markUrgent')} /></div>
    </div>
    <div className="mt-6 flex justify-end gap-2"><Button onClick={onClose}>{t('cancel')}</Button><Button variant="primary" onClick={submit}><Send size={15} />{t('sendReferral')}</Button></div>
  </Modal>
}

export function DoctorSettings() {
  const { t } = useLang()
  return <Page className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
    <PageHeader eyebrow={t('clinicalPortal')} title={t('settings')} description={t('settingsCopy')} />
    <Reveal><Card className="divide-y divide-ink-100">
      <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center"><Globe2 size={18} className="text-ink-400" /><div className="flex-1"><div className="text-sm font-semibold">{t('language')}</div><div className="text-xs text-ink-500">{t('languageHint')}</div></div><LanguageSwitch size="md" /></div>
      <div className="flex items-center gap-4 p-5"><Database size={18} className="text-ink-400" /><div className="flex-1"><div className="text-sm font-semibold">{t('restoreDemo')}</div><div className="text-xs text-ink-500">{t('restoreDemoHint')}</div></div><RestoreButton /></div>
      <div className="flex items-center gap-4 p-5"><MonitorSmartphone size={18} className="text-ink-400" /><div className="flex-1"><div className="text-sm font-semibold">{t('reducedMotion')}</div><div className="text-xs text-ink-500">{t('reducedMotionHint')}</div></div><Check size={16} className="text-low-700" /></div>
      <div className="flex items-center gap-4 p-5"><Info size={18} className="text-ink-400" /><div className="flex-1"><div className="text-sm font-semibold">{t('aboutPrototype')}</div><div className="text-xs text-ink-500">{t('fiction')}</div></div></div>
    </Card></Reveal>
  </Page>
}
