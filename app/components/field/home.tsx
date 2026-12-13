'use client'

import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Activity, ArrowRight, Cloud, AlertTriangle, Users, Sparkles } from 'lucide-react'
import { useLang } from '@/lib/i18n'
import { navigate } from '@/lib/router'
import { useRows } from '@/lib/hooks'
import { useStore } from '@/lib/store'
import { today } from '@/lib/data'
import { fmtWeekday, fmtRelative, fmtDate } from '@/lib/format'
import { Avatar, Button, Card, CardHeader, Num, RiskPill, Pill } from '@/components/ui'
import { Reveal, Stagger, StaggerItem, Page } from '@/components/motion'
import { Knee } from '@/components/knee'
import { Bars } from '@/components/charts'

export function FieldHome() {
  const { t, tf, L, lang, district } = useLang()
  const rows = useRows()
  const resetScreening = useStore((s) => s.resetScreening)
  const start = today().getTime()
  const todays = rows.filter((r) => new Date(r.p.screenedAt).getTime() >= start)
  const attention = rows.filter((r) => r.d.status === 'Needs review' || (r.d.risk === 'High' && !r.p.synced))
  const unsynced = rows.filter((r) => !r.p.synced)
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'greetMorning' : hour < 17 ? 'greetAfternoon' : 'greetEvening'
  const [angle, setAngle] = useState(20)
  useEffect(() => { let raf = 0; const t0 = performance.now(); const loop = (n: number) => { const s = (n - t0) / 1000; setAngle(28 + Math.sin(s * 0.8) * 26); raf = requestAnimationFrame(loop) }; raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf) }, [])
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(start - (6 - i) * 86_400_000); const next = d.getTime() + 86_400_000
    return { label: fmtDate(d.toISOString(), lang, { weekday: 'short' }), value: rows.filter((r) => { const x = new Date(r.p.screenedAt).getTime(); return x >= d.getTime() && x < next }).length } })
  const begin = () => { resetScreening(); navigate('/field/screening') }

  return <Page className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
    <Reveal><div className="eyebrow">{fmtWeekday(new Date(), lang)} · {t('phcName')}</div>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-6xl">{tf(greet, { name: t('workerFirstName') })}</h1>
      <p className="mt-2 text-base text-ink-500">{t('fieldHomeDescription')}</p></Reveal>

    <Reveal delay={0.05}>
      <div className="relative overflow-hidden rounded-panel border border-ink-100 bg-gradient-to-br from-surface via-brand-50/60 to-accent-50/60 shadow-lift">
        <div className="grid-paper absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_70%_40%,black,transparent_70%)]" />
        <div className="relative grid items-center gap-6 p-6 sm:p-10 md:grid-cols-[1.1fr_0.9fr]">
          <div>
            <Pill tone="accent"><Sparkles size={12} />{t('todayFocus')}</Pill>
            <h2 className="mt-4 text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">{t('screenOneMore')} <span className="text-brand-600">{t('healthierKnees')}</span></h2>
            <p className="mt-4 max-w-md text-base text-ink-600">{t('guidedCheck')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="primary" size="lg" onClick={begin}>{t('startScreening')}<ArrowRight size={18} /></Button>
              <Button size="lg" onClick={() => navigate('/field/patients')}>{t('viewRecords')}</Button>
            </div>
          </div>
          <div className="relative mx-auto h-72 w-64 sm:h-96 sm:w-80">
            <motion.div className="absolute inset-0 animate-breathe"><Knee angle={angle} mode="sensor" className="h-full w-full" /></motion.div>
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }} className="absolute -right-2 top-8 rounded-2xl border border-ink-100 bg-surface/90 px-3 py-2 shadow-lift backdrop-blur sm:-right-6">
              <div className="text-xs text-ink-500">{t('liveAngle')}</div><div className="text-2xl font-semibold"><Num value={Math.round(angle)} suffix="°" /></div>
            </motion.div>
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.7 }} className="absolute -left-2 bottom-10 rounded-2xl border border-ink-100 bg-surface/90 px-3 py-2 shadow-lift backdrop-blur sm:-left-8">
              <div className="flex items-center gap-2 text-xs text-ink-500"><Activity size={12} className="text-brand-600" />{t('tenSec')}</div><div className="text-sm font-semibold">{t('motionCheck')}</div>
            </motion.div>
          </div>
        </div>
      </div>
    </Reveal>

    <section>
      <div className="mb-4 flex items-end justify-between"><h2 className="text-2xl font-semibold tracking-tight">{t('todaysActivity')}</h2></div>
      <Stagger className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: Users, label: t('patientsScreened'), value: todays.length, sub: t('screenedToday'), tone: 'text-brand-700 bg-brand-50', to: '/field/patients' },
          { icon: AlertTriangle, label: t('needsAttention'), value: attention.length, sub: t('highRiskCases'), tone: 'text-high-700 bg-high-50', to: '/field/patients?risk=High' },
          { icon: Cloud, label: t('waitingToSync'), value: unsynced.length, sub: t('savedOnDevice'), tone: 'text-accent-700 bg-accent-50', to: '/field/sync' },
        ].map((k) => <StaggerItem key={k.label}>
          <motion.button whileHover={{ y: -3 }} onClick={() => navigate(k.to)} className="group w-full rounded-card border border-ink-100 bg-surface p-5 text-left shadow-soft transition-shadow hover:shadow-lift">
            <div className="flex items-center justify-between"><span className={`grid size-10 place-items-center rounded-xl ${k.tone}`}><k.icon size={18} /></span><ArrowRight size={16} className="text-ink-300 transition-transform group-hover:translate-x-1" /></div>
            <div className="mt-5 text-sm text-ink-500">{k.label}</div>
            <div className="mt-1 text-4xl font-semibold tracking-tight"><Num value={k.value} /></div>
            <div className="mt-1 text-xs text-ink-400">{k.sub}</div>
          </motion.button>
        </StaggerItem>)}
      </Stagger>
    </section>

    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <Reveal><Card className="p-5 sm:p-6">
        <CardHeader eyebrow={t('recentScreenings')} title={t('latestPatients')} action={<Button size="sm" variant="ghost" onClick={() => navigate('/field/patients')}>{t('viewAll')}<ArrowRight size={14} /></Button>} />
        <ul className="mt-4 divide-y divide-ink-100">
          {rows.slice(0, 5).map(({ p, d }, i) => <motion.li key={p.id} initial={{ opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
            <button onClick={() => navigate(`/field/patients/${p.id}`)} className="flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left transition-colors hover:bg-ink-50">
              <Avatar name={L(p.name)} id={p.id} />
              <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{L(p.name)}</div><div className="truncate text-xs text-ink-500">{L(p.village)}, {district(p.district)} · {fmtRelative(p.screenedAt, lang)}</div></div>
              <RiskPill risk={d.risk} />
              <span className="tnum w-9 text-right text-sm font-semibold">{d.score}</span>
            </button>
          </motion.li>)}
        </ul>
      </Card></Reveal>
      <Reveal delay={0.08}><Card className="p-5 sm:p-6">
        <CardHeader eyebrow={t('last7Days')} title={t('myScreenings')} />
        <div className="mt-4"><Bars data={week} unit={t('screened')} height={230} /></div>
      </Card></Reveal>
    </div>
  </Page>
}
