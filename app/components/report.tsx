'use client'

import { useState } from 'react'
import { motion, useMotionValueEvent, useScroll, AnimatePresence } from 'motion/react'
import { ArrowLeft, Check, CheckCheck, FileText, Printer, Send, Share2, ShieldCheck, Sparkles, Activity, Camera, UserSearch } from 'lucide-react'
import { useLang, type Key } from '@/lib/i18n'
import { navigate } from '@/lib/router'
import { useStore, type Role } from '@/lib/store'
import { derive } from '@/lib/data'
import { fmtBmi, fmtDate, fmtDeg } from '@/lib/format'
import { Avatar, Bar, Button, Card, Gauge, RiskPill, Pill, riskColorVar } from '@/components/ui'
import { Reveal, Page } from '@/components/motion'
import { Knee, type KneeMode } from '@/components/knee'
import { Sparkline } from '@/components/charts'
import { notify } from '@/components/shell'
import type { Contributor } from '@/lib/scoring'

const SQUAT: Record<string, Key> = { lt1h: 'lessThan1Hour', h1to2: 'oneToTwoHours', gt2h: 'moreThan2Hours', lt15: 'lessThan15Min', m15to30: 'min15to30', gt30: 'moreThan30Min' }

export function ContributorBars({ items, delay = 0 }: { items: Contributor[]; delay?: number }) {
  const { t } = useLang()
  const total = items.reduce((a, c) => a + c.points, 0)
  return <div className="space-y-4">{[...items].sort((a, b) => b.points - a.points).map((c, i) => <div key={c.key}>
    <div className="mb-1.5 flex items-baseline justify-between text-sm"><span className="text-ink-700">{t(c.key)}</span><span className="tnum font-semibold text-ink-900">+{c.points} <span className="text-xs font-normal text-ink-400">{t('pts')}</span></span></div>
    <Bar value={c.points} max={c.max} color={i === 0 && total > 0 ? 'var(--color-accent-500)' : 'var(--color-brand-500)'} delay={delay + i * 0.08} />
  </div>)}</div>
}

function Fact({ label, value, tone }: { label: string; value: React.ReactNode; tone?: string }) {
  return <div className="rounded-xl bg-ink-50/70 px-3.5 py-3"><div className="text-xs text-ink-500">{label}</div><div className={`tnum mt-0.5 text-base font-semibold ${tone ?? 'text-ink-900'}`}>{value}</div></div>
}

export function PatientReport({ id, role }: { id: string; role: Role }) {
  const { t, tf, L, lang, district, occupation, pain, sex, status } = useLang()
  const patient = useStore((s) => s.patients.find((p) => p.id === id))
  const referrals = useStore((s) => s.referrals)
  const addReferral = useStore((s) => s.addReferral); const markReviewed = useStore((s) => s.markReviewed)
  const [compact, setCompact] = useState(false)
  const [mode, setMode] = useState<KneeMode>('load')
  const { scrollY } = useScroll()
  useMotionValueEvent(scrollY, 'change', (v) => setCompact(v > 260))
  const back = role === 'field' ? '/field/patients' : '/doctor/patients'
  if (!patient) return <Page className="mx-auto max-w-3xl px-6 py-20 text-center"><UserSearch className="mx-auto text-ink-300" size={40} /><p className="mt-4 text-ink-500">{t('noPatientsFound')}</p><Button className="mt-6" onClick={() => navigate(back)}>{t('backToPatients')}</Button></Page>
  const d = derive(patient)
  const referral = referrals.find((r) => r.patientId === patient.id && r.status !== 'Completed')
  const level = d.risk
  const summary = { High: t('combinedRiskText'), Moderate: t('combinedRiskModerate'), Low: t('combinedRiskLow') }[level]
  const interpretation = { High: t('clinicalEvalShort'), Moderate: t('interpModerate'), Low: t('interpLow') }[level]
  const nextTitle = { High: t('referForEvaluation'), Moderate: t('nextModerate'), Low: t('nextLow') }[level]
  const nextCopy = { High: t('discussWithClinician'), Moderate: t('nextModerateCopy'), Low: t('nextLowCopy') }[level]
  const refer = () => { addReferral({ patientId: patient.id, status: 'Pending', facilityDistrict: patient.district, urgent: d.score >= 85, note: '' }); notify(tf('referralCreatedFor', { name: L(patient.name) })) }

  return <Page className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:px-6">
    {/* condensed sticky bar */}
    <AnimatePresence>{compact && <motion.div initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} className="glass fixed inset-x-0 top-16 z-20 border-b border-ink-100 lg:left-64 no-print">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 sm:px-6"><Avatar name={L(patient.name)} id={patient.id} size={32} /><span className="truncate text-sm font-semibold">{L(patient.name)}</span><RiskPill risk={d.risk} /><span className="tnum ml-auto text-sm font-semibold">{d.score}<span className="text-xs font-normal text-ink-400">/100</span></span></div>
    </motion.div>}</AnimatePresence>

    <button onClick={() => navigate(back)} className="no-print mb-6 inline-flex items-center gap-2 text-sm font-medium text-ink-500 hover:text-ink-900"><ArrowLeft size={16} />{t('backToPatients')}</button>

    <Reveal><div className="relative overflow-hidden rounded-panel border border-ink-100 bg-surface shadow-lift">
      <div className="grid gap-8 p-6 sm:p-8 md:grid-cols-[1fr_auto] md:items-center">
        <div className="min-w-0">
          <div className="eyebrow">{t('screeningReport')}</div>
          <div className="mt-3 flex items-center gap-4"><Avatar name={L(patient.name)} id={patient.id} size={56} /><div className="min-w-0"><h1 className="truncate text-4xl font-semibold tracking-tight">{L(patient.name)}</h1><p className="text-sm text-ink-500">{tf('ageYears', { n: patient.age })} · {sex(patient.sex === 'F' ? 'Female' : 'Male')} · {occupation(patient.occupation)}</p></div></div>
          <p className="mt-4 text-sm text-ink-500">{tf('completedScreening', { date: fmtDate(patient.screenedAt, lang, { day: 'numeric', month: 'long', year: 'numeric' }), place: `${L(patient.village)}, ${district(patient.district)}` })}</p>
          <div className="mt-4 flex flex-wrap gap-2"><RiskPill risk={d.risk} size="md" /><Pill>{status(d.status)}</Pill>{referral && <Pill tone="brand"><Send size={12} />{t('referralActive')}</Pill>}</div>
          <div className="no-print mt-6 flex flex-wrap gap-2">
            {role === 'doctor' && d.risk === 'High' && <Button variant={patient.reviewed ? 'soft' : 'primary'} onClick={() => { markReviewed(patient.id, !patient.reviewed); notify(patient.reviewed ? t('reviewUndone') : t('patientMarkedReviewed')) }}>{patient.reviewed ? <CheckCheck size={16} /> : <Check size={16} />}{patient.reviewed ? t('reviewed') : t('markReviewed')}</Button>}
            {!referral && d.risk !== 'Low' && <Button variant={role === 'field' ? 'primary' : 'outline'} onClick={refer}><Send size={16} />{t('createReferral')}</Button>}
            <Button onClick={() => window.print()}><Printer size={16} />{t('printSlip')}</Button>
            <Button onClick={() => notify(tf('sentToPhone', { phone: patient.phone }))}><Share2 size={16} />{t('sendPhone')}</Button>
          </div>
        </div>
        <div className="flex justify-center"><Gauge value={d.score} risk={d.risk} size={190} label={t('oaRiskScore')} /></div>
      </div>
    </div></Reveal>

    <div className="mt-6 grid gap-4 lg:grid-cols-3">
      <Reveal className="lg:col-span-2"><Card className="h-full p-6">
        <div className="flex items-center justify-between"><div className="eyebrow">{t('sensorKinematics')}</div><Pill tone="brand"><Activity size={12} />ESP32 + MPU6050</Pill></div>
        <div className="mt-4 grid gap-6 sm:grid-cols-[180px_1fr]">
          <div className="relative mx-auto h-56 w-44 rounded-2xl bg-gradient-to-b from-ink-50 to-surface">
            <Knee angle={patient.motion.flexion * 0.6} mode={mode} risk={d.risk} className="h-full w-full" />
            <div className="absolute inset-x-2 bottom-2 flex justify-center gap-1 rounded-xl bg-surface/80 p-1 backdrop-blur no-print">{(['load', 'sensor', 'anatomy'] as KneeMode[]).map((m) => <button key={m} onClick={() => setMode(m)} className={`rounded-lg px-2 py-1 text-xs font-medium ${mode === m ? 'bg-ink-900 text-white' : 'text-ink-500'}`}>{t(m === 'load' ? 'modeLoad' : m === 'sensor' ? 'modeSensor' : 'modeAnatomy')}</button>)}</div>
          </div>
          <div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Fact label={t('maxFlexion')} value={fmtDeg(patient.motion.flexion)} tone={patient.motion.flexion < 115 ? 'text-high-700' : undefined} />
              <Fact label={t('extension')} value={fmtDeg(patient.motion.extension)} />
              <Fact label={t('symmetry')} value={`${patient.motion.symmetry}%`} />
              <Fact label={t('smoothness')} value={`${patient.motion.smoothness}/100`} />
            </div>
            <div className="mt-4 rounded-2xl border border-ink-100 p-3"><div className="mb-1 flex justify-between text-xs text-ink-500"><span>{t('flexionCurve')}</span><span>0–150°</span></div><div className="h-24">{patient.trace && <Sparkline values={patient.trace} max={150} color={riskColorVar[d.risk]} />}</div></div>
          </div>
        </div>
      </Card></Reveal>
      <Reveal delay={0.05}><Card className="h-full p-6">
        <div className="eyebrow">{t('riskContributors')}</div>
        <p className="mt-1 text-sm text-ink-500">{tf('scoreBuiltFrom', { score: d.score })}</p>
        <div className="mt-5"><ContributorBars items={d.contributors} /></div>
      </Card></Reveal>
    </div>

    <div className="mt-4 grid gap-4 md:grid-cols-3">
      <Reveal><Card className="h-full p-6"><div className="eyebrow">{t('patientScreeningSummary')}</div>
        <div className="mt-4 grid grid-cols-2 gap-2"><Fact label={t('age')} value={tf('ageYears', { n: patient.age })} /><Fact label={t('bmi')} value={fmtBmi(d.bmi)} tone={d.bmi >= 25 ? 'text-moderate-700' : undefined} /><Fact label={t('heightCm')} value={patient.heightCm} /><Fact label={t('weightKg')} value={patient.weightKg} /></div>
        <div className="mt-4 text-xs text-ink-500">{t('phoneNumber')}</div><div className="tnum text-sm font-medium">{patient.phone}</div>
      </Card></Reveal>
      <Reveal delay={0.05}><Card className="h-full p-6"><div className="eyebrow">{t('relevantRiskHistory')}</div>
        <dl className="mt-4 divide-y divide-ink-100 text-sm">
          {[[t('primaryOccupation'), occupation(patient.occupation)], [t('squattingPerDay'), t(SQUAT[patient.squatting])], [t('morningStiffness'), t(SQUAT[patient.stiffness])], [t('previousInjury'), patient.injury ? t('yes') : t('no')], [t('painWhileWalking'), pain(patient.pain)]].map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="text-ink-500">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}
        </dl>
      </Card></Reveal>
      <Reveal delay={0.1}><Card className="h-full p-6"><div className="flex items-center justify-between"><div className="eyebrow">{t('videoMediapipe')}</div><Camera size={16} className="text-ink-400" /></div>
        <div className="mt-4 grid grid-cols-2 gap-2"><Fact label={t('kneeFlexionAngle')} value={fmtDeg(patient.motion.videoAngle)} /><Fact label={t('gaitSymmetry')} value={`${patient.motion.gait}%`} tone={patient.motion.gait < 85 ? 'text-high-700' : undefined} /><Fact label={t('poseConfidence')} value={`${patient.motion.confidence}%`} /><Fact label={t('movementConsistency')} value={patient.motion.smoothness >= 85 ? t('excellent') : t('good')} /></div>
      </Card></Reveal>
    </div>

    <Reveal><Card className="mt-4 p-6 sm:p-8" style={{ borderColor: 'color-mix(in srgb, ' + riskColorVar[d.risk] + ' 30%, transparent)' }}>
      <div className="grid gap-8 md:grid-cols-3">
        <div><div className="eyebrow">{t('combinedRisk')}</div><p className="mt-3 text-sm text-ink-600">{summary}</p>
          <div className="mt-4 flex flex-wrap gap-2">{d.markers.length ? d.markers.map((m) => <span key={m} className="inline-flex items-center gap-1.5 rounded-full bg-ink-50 px-3 py-1 text-xs font-medium text-ink-700"><Sparkles size={12} className="text-accent-500" />{t(m)}</span>) : <span className="text-sm text-ink-500">{t('noMarkers')}</span>}</div></div>
        <div><div className="eyebrow">{t('clinicalInterpretation')}</div><h3 className="mt-3 text-lg font-semibold">{interpretation}</h3><p className="mt-1 text-sm text-ink-500">{t('decisionSupportNote')}</p></div>
        <div><div className="eyebrow">{t('recommendedNextSteps')}</div><h3 className="mt-3 text-lg font-semibold">{nextTitle}</h3><p className="mt-1 text-sm text-ink-500">{nextCopy}</p></div>
      </div>
      <p className="mt-6 flex items-center gap-2 border-t border-ink-100 pt-4 text-xs text-ink-400"><ShieldCheck size={14} />{t('screeningIndicatorNote')} <FileText size={14} className="ml-auto" />{patient.id.toUpperCase()}</p>
    </Card></Reveal>
  </Page>
}
