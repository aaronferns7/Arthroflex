'use client'

import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Cloud, CloudOff, CloudUpload, Lock, Settings, Wifi, WifiOff, Mic, Globe2, BadgeCheck, MapPin } from 'lucide-react'
import { useLang } from '@/lib/i18n'
import { useStore } from '@/lib/store'
import { useRows } from '@/lib/hooks'
import { fmtRelative, fmtTime } from '@/lib/format'
import { Avatar, Button, Card, Num, RiskPill, Switch, Pill, EmptyState } from '@/components/ui'
import { Page, Reveal, Stagger, StaggerItem } from '@/components/motion'
import { PageHeader, LanguageSwitch, notify } from '@/components/shell'

export function SyncCenter() {
  const { t, tf, L, lang, district } = useLang()
  const rows = useRows()
  const online = useStore((s) => s.online); const setOnline = useStore((s) => s.setOnline)
  const syncOne = useStore((s) => s.syncOne); const finishSync = useStore((s) => s.finishSync)
  const lastSyncAt = useStore((s) => s.lastSyncAt); const syncedToday = useStore((s) => s.syncedToday)
  const pending = rows.filter((r) => !r.p.synced)
  const [active, setActive] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const cancel = useRef(false)
  const run = async () => {
    if (!online) { notify(t('offlineCannotSync')); return }
    setBusy(true); cancel.current = false
    for (const r of pending) { if (cancel.current) break; setActive(r.p.id); await new Promise((res) => setTimeout(res, 900)); syncOne(r.p.id) }
    setActive(null); setBusy(false); finishSync(); notify(t('allRecordsSynced'))
  }

  return <Page className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
    <PageHeader eyebrow={t('offlineFirst')} title={t('syncCenterTitle')} description={t('workStaysSafe')}
      actions={<div className="flex items-center gap-3 rounded-xl border border-ink-100 bg-surface px-3 py-2 text-sm">{online ? <Wifi size={16} className="text-low-700" /> : <WifiOff size={16} className="text-moderate-700" />}<span>{online ? t('internetConnected') : t('offlineMode')}</span><Switch checked={online} onChange={(v) => { setOnline(v); notify(v ? t('backOnline') : t('nowOffline')) }} label={t('simulateConnection')} /></div>} />

    <Reveal><div className="relative overflow-hidden rounded-panel bg-ink-900 p-6 text-white sm:p-8">
      <div className="absolute -right-16 -top-16 size-72 rounded-full bg-brand-500/25 blur-3xl" /><div className="absolute -bottom-24 left-10 size-64 rounded-full bg-accent-500/20 blur-3xl" />
      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
        <div className="relative grid size-16 place-items-center rounded-2xl bg-white/10">
          {busy ? <motion.span animate={{ y: [4, -4, 4] }} transition={{ duration: 1.2, repeat: Infinity }}><CloudUpload size={28} /></motion.span> : online ? <Cloud size={28} /> : <CloudOff size={28} />}
        </div>
        <div className="flex-1"><div className="text-2xl font-semibold tracking-tight">{busy ? tf('syncingN', { n: pending.length }) : pending.length ? tf('waitingN', { n: pending.length }) : t('allCaughtUp')}</div>
          <div className="mt-1 flex items-center gap-2 text-sm text-white/60"><Lock size={14} />{busy ? t('validatingRecords') : t('encryptedOnDevice')}</div></div>
        <Button variant="outline" size="lg" className="border-white/20 bg-white text-ink-900 hover:bg-white/90" disabled={busy || !pending.length} onClick={run}>{busy ? t('syncing') : t('syncNow')}<Cloud size={16} /></Button>
      </div>
    </div></Reveal>

    <Stagger className="grid gap-4 sm:grid-cols-3">
      {[[t('pending'), pending.length, t('offlineRecords')], [t('syncedToday'), syncedToday, t('allRecordsSafe')], [t('lastSyncLabel'), null, fmtRelative(lastSyncAt, lang)]].map(([l, v, s], i) => <StaggerItem key={i}><Card className="p-5"><div className="text-sm text-ink-500">{l}</div><div className="mt-1 text-4xl font-semibold tracking-tight">{v === null ? fmtTime(lastSyncAt, lang) : <Num value={v as number} />}</div><div className="mt-1 text-xs text-ink-400">{s}</div></Card></StaggerItem>)}
    </Stagger>

    <Card className="p-2">
      <div className="px-4 pb-2 pt-4 text-sm font-semibold">{t('syncQueue')}</div>
      {pending.length === 0 ? <EmptyState icon={<Check size={20} />} title={t('allCaughtUp')} /> :
        <ul><AnimatePresence initial={false}>{pending.map(({ p, d }) => <motion.li key={p.id} layout exit={{ opacity: 0, x: 60, height: 0 }} transition={{ duration: 0.35 }} className="overflow-hidden">
          <div className="flex items-center gap-3 rounded-xl px-4 py-3">
            <Avatar name={L(p.name)} id={p.id} size={36} />
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{L(p.name)}</div><div className="truncate text-xs text-ink-500">{L(p.village)}, {district(p.district)} · {fmtRelative(p.screenedAt, lang)}</div>
              {active === p.id && <div className="mt-2 h-1 overflow-hidden rounded-full bg-ink-100"><motion.div className="h-full bg-brand-500" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 0.85 }} /></div>}</div>
            <RiskPill risk={d.risk} />
            <Pill tone={active === p.id ? 'brand' : 'neutral'}>{active === p.id ? t('uploading') : t('statusSavedOffline')}</Pill>
          </div>
        </motion.li>)}</AnimatePresence></ul>}
    </Card>
  </Page>
}

export function FieldProfile() {
  const { t, district } = useLang()
  const voice = useStore((s) => s.voicePrompts); const setVoice = useStore((s) => s.setVoicePrompts)
  const rows = useRows()
  return <Page className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
    <PageHeader eyebrow={t('fieldWorkerAccount')} title={t('myProfile')} description={t('profileCopy')} />
    <Reveal><Card className="overflow-hidden">
      <div className="h-24 bg-gradient-to-r from-brand-600 via-brand-500 to-accent-500" />
      <div className="-mt-10 px-6 pb-6">
        <Avatar name={t('workerName')} id="field" size={80} className="ring-4 ring-white" />
        <h2 className="mt-3 text-2xl font-semibold tracking-tight">{t('workerName')}</h2><p className="text-sm text-ink-500">{t('workerRole')}</p>
        <div className="mt-5 grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-ink-50/70 p-3"><div className="text-xs text-ink-500">{t('workerId')}</div><div className="text-sm font-semibold">ASHA-2048</div></div>
          <div className="rounded-xl bg-ink-50/70 p-3"><div className="flex items-center gap-1 text-xs text-ink-500"><MapPin size={12} />{t('district')}</div><div className="text-sm font-semibold">{district('beed')}</div></div>
          <div className="rounded-xl bg-ink-50/70 p-3"><div className="text-xs text-ink-500">{t('screeningsDone')}</div><div className="tnum text-sm font-semibold">{rows.length}</div></div>
        </div>
      </div>
    </Card></Reveal>
    <Reveal delay={0.05}><Card className="divide-y divide-ink-100">
      <div className="flex items-center gap-4 p-5"><Globe2 size={18} className="text-ink-400" /><div className="flex-1"><div className="text-sm font-semibold">{t('language')}</div><div className="text-xs text-ink-500">{t('languageHint')}</div></div><LanguageSwitch /></div>
      <div className="flex items-center gap-4 p-5"><Mic size={18} className="text-ink-400" /><div className="flex-1"><div className="text-sm font-semibold">{t('voicePrompts')}</div><div className="text-xs text-ink-500">{t('voicePromptsHint')}</div></div><Switch checked={voice} onChange={(v) => { setVoice(v); notify(v ? t('voiceOn') : t('voiceOff')) }} label={t('voicePrompts')} /></div>
      <div className="flex items-center gap-4 p-5"><BadgeCheck size={18} className="text-ink-400" /><div className="flex-1"><div className="text-sm font-semibold">{t('training')}</div><div className="text-xs text-ink-500">{t('trainingHint')}</div></div><Pill tone="live">{t('certified')}</Pill></div>
      <div className="flex items-center gap-4 p-5"><Settings size={18} className="text-ink-400" /><div className="flex-1"><div className="text-sm font-semibold">{t('restoreDemo')}</div><div className="text-xs text-ink-500">{t('restoreDemoHint')}</div></div><RestoreButton /></div>
    </Card></Reveal>
  </Page>
}

export function RestoreButton() {
  const { t } = useLang(); const reset = useStore((s) => s.resetDemo)
  return <Button size="sm" onClick={() => { reset(); notify(t('demoRestored')) }}>{t('restore')}</Button>
}
