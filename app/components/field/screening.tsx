'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight, Battery, Bluetooth, Camera, Check, Home, Languages, Minus, Pause, Play, Plus, RotateCcw, Search, Send, Printer, FileText, ShieldCheck, Sparkles, Volume2, Wheat, Sprout, Trees, HardHat, Tractor, Scissors, Activity, Radio, Signal, Loader2, X } from 'lucide-react'
import { useLang, LANGUAGE_NAMES, type Key } from '@/lib/i18n'
import { navigate } from '@/lib/router'
import { useStore, type Draft } from '@/lib/store'
import { DISTRICTS } from '@/lib/maharashtra'
import { derive, makeTrace, seedFromId, type Patient } from '@/lib/data'
import { bmiOf, PAIN_LEVELS, OCCUPATIONS, type Occupation, type PainLevel, type MotionReadings } from '@/lib/scoring'
import { profileFor, useImuCapture, CAPTURE_SECONDS, BENDS, IMU_RATE_HZ } from '@/lib/imu'
import { speak, stopSpeaking } from '@/lib/speech'
import { fmtBmi, fmtDeg } from '@/lib/format'
import { useRows, searchable } from '@/lib/hooks'
import { cn } from '@/lib/utils'
import { Avatar, Button, Card, FieldLabel, Gauge, LiveDot, Num, RiskPill, Segmented, Sheet, Pill, ease, spring } from '@/components/ui'
import { Knee, type KneeMode } from '@/components/knee'
import { LiveTrace } from '@/components/charts'
import { ContributorBars } from '@/components/report'
import { notify } from '@/components/shell'

const STEPS: Key[] = ['stepPatient', 'stepHistory', 'stepPain', 'stepMotion', 'stepAI', 'stepResult', 'stepCarePlan']
const OCC_ICON: Record<Occupation, typeof Wheat> = { 'farm-labourer': Wheat, 'sugarcane-cutter': Scissors, farmer: Sprout, 'forest-gatherer': Trees, 'construction-worker': HardHat, homemaker: Home }
const OCC_KEY: Record<Occupation, Key> = { 'farm-labourer': 'ergoFarmLabourer', 'sugarcane-cutter': 'ergoSugarcane', farmer: 'ergoFarmer', 'forest-gatherer': 'ergoForest', 'construction-worker': 'ergoConstruction', homemaker: 'ergoHomemaker' }

/** Build a Patient record from the in-progress draft. */
export function patientFromDraft(draft: Draft, existing?: Patient): Patient {
  const name = draft.name.trim(); const village = draft.village.trim()
  const motion: MotionReadings = draft.motion ?? { flexion: 120, extension: 3, symmetry: 88, smoothness: 80, gait: 86, videoAngle: 118, confidence: 94 }
  return {
    id: draft.patientId ?? `p-new-${Date.now().toString(36)}`,
    name: existing && existing.name.en === name ? existing.name : { en: name, hi: name, mr: name },
    village: existing && existing.village.en === village ? existing.village : { en: village, hi: village, mr: village },
    sex: draft.sex, age: Number(draft.age), phone: draft.phone, district: draft.district, occupation: draft.occupation,
    heightCm: Number(draft.heightCm), weightKg: Number(draft.weightKg), squatting: draft.squatting, stiffness: draft.stiffness, injury: draft.injury, pain: draft.pain,
    motion, screenedAt: new Date().toISOString(), synced: false, reviewed: false,
    trace: draft.trace.length ? draft.trace : makeTrace(motion, seedFromId(name + draft.age)),
  }
}

export function Screening() {
  const { t } = useLang()
  const step = useStore((s) => s.step); const setStep = useStore((s) => s.setStep)
  const [dir, setDir] = useState(1)
  const go = (n: number) => { setDir(n > step ? 1 : -1); setStep(n); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const reduce = useReducedMotion()
  const body = [<Registration key="0" next={() => go(1)} />, <History key="1" next={() => go(2)} />, <PainStep key="2" next={() => go(3)} />, <MotionStep key="3" next={() => go(4)} />, <Analysis key="4" next={() => go(5)} />, <Result key="5" next={() => go(6)} />, <CarePlan key="6" />][step]

  return <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
    <div className="flex items-center justify-between gap-3">
      <button onClick={() => step === 0 ? navigate('/field') : go(step - 1)} className="inline-flex items-center gap-2 text-sm font-medium text-ink-500 hover:text-ink-900"><ArrowLeft size={16} />{t('back')}</button>
      <Pill tone="live">{t('offlineMode')}</Pill>
    </div>

    {/* stepper */}
    <div className="relative mt-6" aria-label={t('progress')}>
      <div className="absolute left-4 right-4 top-4 h-0.5 rounded-full bg-ink-100" />
      <motion.div className="absolute left-4 top-4 h-0.5 rounded-full bg-brand-600" animate={{ width: `calc((100% - 2rem) * ${step / (STEPS.length - 1)})` }} transition={{ duration: 0.6, ease }} />
      <ol className="relative flex justify-between">
        {STEPS.map((s, i) => <li key={s} className="flex flex-col items-center gap-2">
          <motion.button disabled={i > step} onClick={() => i < step && go(i)} animate={{ scale: i === step ? 1.12 : 1 }} transition={spring.snappy}
            className={cn('grid size-8 place-items-center rounded-full border-2 text-xs font-semibold transition-colors', i < step ? 'border-brand-600 bg-brand-600 text-white' : i === step ? 'border-brand-600 bg-surface text-brand-700 shadow-[0_0_0_6px_var(--color-brand-50)]' : 'border-ink-200 bg-surface text-ink-400')}
            aria-current={i === step ? 'step' : undefined} aria-label={t(s)}>{i < step ? <Check size={14} /> : i + 1}</motion.button>
          <span className={cn('hidden text-xs font-medium sm:block', i <= step ? 'text-ink-800' : 'text-ink-400')}>{t(s)}</span>
        </li>)}
      </ol>
    </div>

    <div className="mt-10">
      <AnimatePresence mode="wait" custom={dir} initial={false}>
        <motion.div key={step} custom={dir} initial={reduce ? { opacity: 0 } : { opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, x: dir * -40 }} transition={{ duration: 0.35, ease }}>{body}</motion.div>
      </AnimatePresence>
    </div>
  </div>
}

function StepHead({ kicker, title, copy, className }: { kicker: string; title: string; copy?: ReactNode; className?: string }) {
  return <div className={cn('mb-8 max-w-2xl', className)}><div className="eyebrow text-brand-700">{kicker}</div><h1 className="mt-2 text-4xl font-semibold tracking-tight">{title}</h1>{copy && <p className="mt-2 text-base text-ink-500">{copy}</p>}</div>
}

/* ---------- 1. Registration ---------- */
function Registration({ next }: { next: () => void }) {
  const { t, district } = useLang()
  const draft = useStore((s) => s.draft); const update = useStore((s) => s.updateDraft); const load = useStore((s) => s.loadPatientIntoDraft)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [picker, setPicker] = useState(false)
  const bmi = bmiOf(Number(draft.heightCm), Number(draft.weightKg))
  const validate = () => {
    const e: Record<string, string> = {}
    if (draft.name.trim().length < 2) e.name = t('errName')
    const age = Number(draft.age); if (!age || age < 18 || age > 100) e.age = t('errAge')
    if (draft.phone.replace(/\D/g, '').length < 10) e.phone = t('errPhone')
    if (draft.village.trim().length < 2) e.village = t('errVillage')
    const h = Number(draft.heightCm); if (!h || h < 120 || h > 210) e.heightCm = t('errHeight')
    const w = Number(draft.weightKg); if (!w || w < 30 || w > 160) e.weightKg = t('errWeight')
    setErrors(e)
    if (!Object.keys(e).length) { if (!draft.patientId) update({ patientId: `p-new-${Date.now().toString(36)}` }); next() }
  }
  const fillDemo = () => { update({ name: 'Sunanda Gholap', age: '58', sex: 'F', phone: '+91 98220 41736', village: 'Georai', district: 'beed', heightCm: '154', weightKg: '66' }); setErrors({}) }
  const f = (k: keyof Draft) => ({ value: String(draft[k] ?? ''), 'aria-invalid': !!errors[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { update({ [k]: e.target.value } as Partial<Draft>); if (errors[k]) setErrors((x) => ({ ...x, [k]: '' })) } })
  const pos = Math.min(100, Math.max(0, ((bmi - 15) / 25) * 100))

  return <div className="mx-auto max-w-3xl">
    <StepHead kicker={t('step1Kicker')} title={t('step1Title')} copy={t('step1Copy')} />
    <Card className="p-6 sm:p-8">
      <div className="mb-6 flex flex-wrap gap-2">
        <Button size="sm" variant="soft" onClick={() => setPicker(true)}><Search size={14} />{t('useExistingPatient')}</Button>
        <Button size="sm" variant="ghost" onClick={fillDemo}><Sparkles size={14} />{t('fillDemo')}</Button>
        {draft.patientId?.startsWith('p-') && !draft.patientId.startsWith('p-new') && <Pill tone="brand">{t('rescreening')}</Pill>}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <FieldLabel label={t('patientName')} error={errors.name} className="sm:col-span-2"><input className="field" autoComplete="off" {...f('name')} /></FieldLabel>
        <FieldLabel label={t('age')} error={errors.age}><input className="field" inputMode="numeric" {...f('age')} /></FieldLabel>
        <FieldLabel label={t('biologicalSex')}><Segmented value={draft.sex} onChange={(v) => update({ sex: v })} options={[{ value: 'F', label: t('sexFemale') }, { value: 'M', label: t('sexMale') }]} className="h-11 w-full" /></FieldLabel>
        <FieldLabel label={t('phoneNumber')} error={errors.phone}><input className="field" inputMode="tel" {...f('phone')} placeholder="+91" /></FieldLabel>
        <FieldLabel label={t('villageLocality')} error={errors.village}><input className="field" {...f('village')} /></FieldLabel>
        <FieldLabel label={t('district')} className="sm:col-span-2"><select className="field" {...f('district')}>{[...DISTRICTS].sort((a, b) => a.name.en.localeCompare(b.name.en)).map((d) => <option key={d.id} value={d.id}>{district(d.id)}</option>)}</select></FieldLabel>
        <FieldLabel label={t('heightCm')} error={errors.heightCm}><input className="field" inputMode="numeric" {...f('heightCm')} /></FieldLabel>
        <FieldLabel label={t('weightKg')} error={errors.weightKg}><input className="field" inputMode="numeric" {...f('weightKg')} /></FieldLabel>
      </div>
      <div className="mt-6 rounded-2xl bg-ink-50/70 p-5">
        <div className="flex items-baseline justify-between"><span className="text-sm text-ink-500">{t('bmiAuto')}</span><span className="text-2xl font-semibold">{bmi ? <Num value={bmi} decimals={1} /> : '–'} {bmi > 0 && <span className={cn('ml-1 text-sm font-medium', bmi >= 25 ? 'text-moderate-700' : 'text-low-700')}>{bmi >= 25 ? t('bmiHigh') : t('bmiHealthy')}</span>}</span></div>
        <div className="relative mt-4 h-2 rounded-full bg-gradient-to-r from-low-500 via-moderate-500 to-high-500">
          {bmi > 0 && <motion.span className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-ink-900 shadow-lift" animate={{ left: `${pos}%` }} transition={spring.gentle} />}
        </div>
        <div className="mt-2 flex justify-between text-xs text-ink-400"><span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span></div>
      </div>
      <div className="mt-8 flex justify-end"><Button variant="primary" size="lg" onClick={validate}>{t('continueBtn')}<ArrowRight size={18} /></Button></div>
    </Card>
    <PatientPicker open={picker} onClose={() => setPicker(false)} onPick={(id) => { load(id); setErrors({}); setPicker(false) }} />
  </div>
}

function PatientPicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (id: string) => void }) {
  const { t, L, district } = useLang()
  const rows = useRows(); const [q, setQ] = useState('')
  const list = rows.filter((r) => searchable(r.p, district(r.p.district)).includes(q.toLowerCase()))
  return <Sheet open={open} onClose={onClose} title={t('useExistingPatient')}>
    <div className="p-6"><h2 className="pr-10 text-2xl font-semibold tracking-tight">{t('useExistingPatient')}</h2>
      <div className="relative mt-4"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} className="field pl-10" placeholder={t('searchPatients')} aria-label={t('searchPatients')} /></div>
      <ul className="mt-4 space-y-1">{list.map(({ p, d }) => <li key={p.id}><button onClick={() => onPick(p.id)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-ink-50"><Avatar name={L(p.name)} id={p.id} size={36} /><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{L(p.name)}</div><div className="truncate text-xs text-ink-500">{L(p.village)}, {district(p.district)}</div></div><RiskPill risk={d.risk} /></button></li>)}</ul>
    </div>
  </Sheet>
}

/* ---------- 2. History ---------- */
function History({ next }: { next: () => void }) {
  const { t, tf, occupation } = useLang()
  const draft = useStore((s) => s.draft); const update = useStore((s) => s.updateDraft)
  return <div className="mx-auto max-w-3xl">
    <StepHead kicker={t('step2Kicker')} title={t('step2Title')} copy={tf('step2Copy', { name: draft.name.split(' ')[0] || t('patient') })} />
    <Card className="p-6 sm:p-8">
      <div className="text-sm font-semibold text-ink-800">{t('primaryOccupation')}</div>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {OCCUPATIONS.map((o) => { const I = OCC_ICON[o]; const on = draft.occupation === o
          return <motion.button key={o} whileTap={{ scale: 0.97 }} onClick={() => update({ occupation: o })} aria-pressed={on} className={cn('relative flex flex-col items-start gap-3 rounded-2xl border p-4 text-left transition-colors', on ? 'border-brand-600 bg-brand-50/60' : 'border-ink-200 hover:border-ink-300')}>
            <span className={cn('grid size-10 place-items-center rounded-xl', on ? 'bg-brand-600 text-white' : 'bg-ink-50 text-ink-500')}><I size={18} /></span>
            <span className="text-sm font-medium text-ink-800">{occupation(o)}</span>
            <AnimatePresence>{on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute right-3 top-3 grid size-5 place-items-center rounded-full bg-brand-600 text-white"><Check size={12} /></motion.span>}</AnimatePresence>
          </motion.button> })}
      </div>
      <div className="my-8 h-px bg-ink-100" />
      <div className="grid gap-6">
        <Question label={t('squattingPerDay')}><Segmented className="w-full" value={draft.squatting} onChange={(v) => update({ squatting: v })} options={[{ value: 'lt1h', label: t('lessThan1Hour') }, { value: 'h1to2', label: t('oneToTwoHours') }, { value: 'gt2h', label: t('moreThan2Hours') }]} /></Question>
        <Question label={t('morningStiffness')}><Segmented className="w-full" value={draft.stiffness} onChange={(v) => update({ stiffness: v })} options={[{ value: 'lt15', label: t('lessThan15Min') }, { value: 'm15to30', label: t('min15to30') }, { value: 'gt30', label: t('moreThan30Min') }]} /></Question>
        <Question label={t('previousInjury')}><Segmented className="w-full sm:w-64" value={draft.injury ? 'y' : 'n'} onChange={(v) => update({ injury: v === 'y' })} options={[{ value: 'n', label: t('no') }, { value: 'y', label: t('yes') }]} /></Question>
      </div>
      <div className="mt-8 flex justify-end"><Button variant="primary" size="lg" onClick={next}>{t('continueBtn')}<ArrowRight size={18} /></Button></div>
    </Card>
  </div>
}
const Question = ({ label, children }: { label: string; children: ReactNode }) => <div className="grid gap-2 sm:grid-cols-[200px_1fr] sm:items-center"><span className="text-sm font-medium text-ink-700">{label}</span>{children}</div>

/* ---------- 3. Pain ---------- */
function Face({ level, active }: { level: number; active: boolean }) {
  const mouth = 8 - level * 4 // positive = smile
  const color = ['var(--color-low-500)', '#7cbf6a', 'var(--color-moderate-500)', '#ea7a3c', 'var(--color-high-500)'][level]
  return <svg viewBox="0 0 48 48" className="size-12 sm:size-14" aria-hidden>
    <circle cx="24" cy="24" r="21" fill={active ? color : 'var(--color-ink-50)'} stroke={active ? 'none' : 'var(--color-ink-200)'} />
    <circle cx="17" cy="20" r="2.4" fill={active ? '#fff' : 'var(--color-ink-400)'} /><circle cx="31" cy="20" r="2.4" fill={active ? '#fff' : 'var(--color-ink-400)'} />
    {level >= 3 && <path d={`M13 ${15 - (level - 3)} l7 2 M35 ${15 - (level - 3)} l-7 2`} stroke={active ? '#fff' : 'var(--color-ink-400)'} strokeWidth="2" strokeLinecap="round" />}
    <path d={`M15 32 Q24 ${32 + mouth} 33 32`} fill="none" stroke={active ? '#fff' : 'var(--color-ink-400)'} strokeWidth="2.6" strokeLinecap="round" />
  </svg>
}
function PainStep({ next }: { next: () => void }) {
  const { lang, setLang, t, pain } = useLang()
  const draft = useStore((s) => s.draft); const update = useStore((s) => s.updateDraft)
  const [speaking, setSpeaking] = useState(false); const [missing, setMissing] = useState(false)
  const q = t('painQuestion')
  useEffect(() => () => stopSpeaking(), [])
  const play = () => { setMissing(false); speak(q, lang, () => setSpeaking(true), () => setSpeaking(false), () => { setSpeaking(false); setMissing(true) }) }
  return <div className="mx-auto max-w-3xl">
    <StepHead kicker={t('step3Kicker')} title={t('step3Title')} copy={t('step3Copy')} />
    <Card className="p-6 sm:p-8">
      <h2 className="text-2xl font-semibold tracking-tight">{q}</h2>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button variant={speaking ? 'brand' : 'soft'} onClick={speaking ? () => { stopSpeaking(); setSpeaking(false) } : play}>
          {speaking ? <span className="flex h-4 items-end gap-0.5">{[0, 1, 2, 3].map((i) => <motion.span key={i} className="w-0.5 rounded bg-white" animate={{ height: ['30%', '100%', '40%'] }} transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.12 }} />)}</span> : <Volume2 size={16} />}
          {speaking ? t('stop') : t('playQuestion')} <span className="opacity-60">{LANGUAGE_NAMES[lang]}</span>
        </Button>
        <Button variant="ghost" onClick={() => setLang(lang === 'en' ? 'hi' : lang === 'hi' ? 'mr' : 'en')}><Languages size={16} />{t('switchLanguage')}</Button>
      </div>
      {missing && <p className="mt-2 text-xs text-ink-500">{t('voiceMissing')}</p>}
      <div className="mt-8 grid grid-cols-5 gap-2 sm:gap-3" role="radiogroup" aria-label={q}>
        {PAIN_LEVELS.map((v, i) => { const on = draft.pain === v
          return <motion.button key={v} role="radio" aria-checked={on} whileHover={{ y: -3 }} whileTap={{ scale: 0.94 }} onClick={() => update({ pain: v as PainLevel })} className={cn('flex flex-col items-center gap-2 rounded-2xl border px-1 py-4 transition-colors', on ? 'border-ink-900 bg-surface shadow-lift' : 'border-ink-100 hover:border-ink-200')}>
            <motion.span animate={{ scale: on ? 1.08 : 1 }} transition={spring.snappy}><Face level={i} active={on} /></motion.span>
            <span className={cn('text-center text-xs font-medium sm:text-sm', on ? 'text-ink-900' : 'text-ink-500')}>{pain(v)}</span>
          </motion.button> })}
      </div>
      <div className="mt-8 flex justify-end"><Button variant="primary" size="lg" onClick={next}>{t('continueMotion')}<ArrowRight size={18} /></Button></div>
    </Card>
  </div>
}

/* ---------- 4. Motion (IMU + camera) ---------- */
type Phase = 'idle' | 'pairing' | 'ready' | 'calibrating' | 'capturing' | 'done'
function MotionStep({ next }: { next: () => void }) {
  const { t, tf } = useLang()
  const draft = useStore((s) => s.draft); const update = useStore((s) => s.updateDraft)
  const [phase, setPhase] = useState<Phase>(draft.motion ? 'done' : 'idle')
  const [mode, setMode] = useState<KneeMode>('sensor')
  const [zoom, setZoom] = useState(1)
  const [battery] = useState(() => 78 + Math.floor(Math.random() * 18))
  const profile = useMemo(() => profileFor(Number(draft.age) || 55, PAIN_LEVELS.indexOf(draft.pain), Number(draft.age) * 7 + PAIN_LEVELS.indexOf(draft.pain)), [draft.age, draft.pain])
  const imu = useImuCapture(profile, { running: phase === 'capturing', seed: Number(draft.age) || 3, onComplete: (motion, trace) => { update({ motion, trace }); setPhase('done') } })
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const pair = () => { setPhase('pairing'); timers.current.push(window.setTimeout(() => setPhase('ready'), 1600)) }
  const start = () => { setPhase('calibrating'); timers.current.push(window.setTimeout(() => setPhase('capturing'), 1200)) }
  const rerun = () => { update({ motion: null, trace: [] }); setPhase('ready') }
  const m = draft.motion
  const live = phase === 'capturing'
  const connected = ['ready', 'calibrating', 'capturing', 'done'].includes(phase)
  const displayAngle = phase === 'done' && m ? m.flexion * 0.5 : imu.angle

  return <div>
    <StepHead kicker={t('step4Kicker')} title={t('step4Title')} copy={t('step4Copy')} />
    <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
      {/* knee viewer */}
      <Card className="relative flex flex-col overflow-hidden p-0">
        <div className="grid-paper absolute inset-0 opacity-50" />
        <div className="relative flex items-start justify-between p-5">
          <div><div className="text-sm font-semibold">{draft.name || t('patient')}</div><div className="text-xs text-ink-500">{t('rightKnee')} · {phase === 'done' ? t('captureComplete') : live ? t('assessmentRunning') : t('sensorReadyCapture')}</div></div>
          <Pill tone={live ? 'accent' : connected ? 'live' : 'neutral'}>{live ? <><Radio size={12} />{t('recording')}</> : connected ? t('connected') : t('notConnected')}</Pill>
        </div>
        <div className="relative mx-auto h-[380px] w-full max-w-sm flex-1 sm:min-h-[440px]">
          <Knee angle={displayAngle} mode={mode} zoom={zoom} risk={m ? derive(patientFromDraft(draft)).risk : 'Moderate'} className="h-full w-full" />
          <AnimatePresence>{mode !== 'sensor' && <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="absolute right-0 top-1/2 flex items-center gap-2 rounded-xl border border-ink-100 bg-surface/95 px-3 py-2 text-xs shadow-lift backdrop-blur sm:-right-4">
            <span><span className="block font-semibold text-ink-900">{t('medialCompartment')}</span><span className="text-ink-500">{t(mode === 'load' ? 'loadDistribution' : 'aclHighlighted')}</span></span>
          </motion.div>}</AnimatePresence>
        </div>
        <div className="relative flex items-center justify-between p-4">
          <Segmented size="sm" value={mode} onChange={setMode} ariaLabel={t('viewMode')} options={[{ value: 'sensor', label: t('modeSensor') }, { value: 'anatomy', label: t('modeAnatomy') }, { value: 'load', label: t('modeLoad') }]} />
          <div className="flex gap-1 rounded-xl border border-ink-100 bg-surface p-1">
            <button aria-label={t('zoomIn')} onClick={() => setZoom((z) => Math.min(1.8, z + 0.2))} className="grid size-8 place-items-center rounded-lg hover:bg-ink-50"><Plus size={15} /></button>
            <button aria-label={t('zoomOut')} onClick={() => setZoom((z) => Math.max(0.8, z - 0.2))} className="grid size-8 place-items-center rounded-lg hover:bg-ink-50"><Minus size={15} /></button>
            <button aria-label={t('resetView')} onClick={() => setZoom(1)} className="grid size-8 place-items-center rounded-lg hover:bg-ink-50"><RotateCcw size={14} /></button>
          </div>
        </div>
        {/* live angle readout */}
        <div className="pointer-events-none absolute left-5 top-20 rounded-2xl bg-ink-900 px-4 py-3 text-white shadow-lift">
          <div className="text-xs text-white/60">{t('liveAngle')}</div>
          <div className="tnum font-mono text-4xl font-semibold">{Math.round(displayAngle)}°</div>
        </div>
      </Card>

      <div className="space-y-4">
        {/* device */}
        <Card className="p-5">
          <div className="flex items-center justify-between"><div className="flex items-center gap-3"><span className={cn('grid size-10 place-items-center rounded-xl', connected ? 'bg-brand-50 text-brand-700' : 'bg-ink-50 text-ink-400')}><Bluetooth size={18} /></span><div><div className="text-sm font-semibold">ESP32 + MPU6050</div><div className="text-xs text-ink-500">{phase === 'pairing' ? t('searchingDevice') : connected ? 'AF-KNEE-0427' : t('notConnected')}</div></div></div>
            {phase === 'idle' && <Button size="sm" variant="primary" onClick={pair}><Bluetooth size={14} />{t('pairSensor')}</Button>}
            {phase === 'pairing' && <Loader2 size={18} className="animate-spin text-brand-600" />}
            {connected && <LiveDot />}
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2 text-center">
            {[[t('sampling'), connected ? `${IMU_RATE_HZ} Hz` : '–', Activity], [t('battery'), connected ? `${battery}%` : '–', Battery], [t('signal'), connected ? t('excellent') : '–', Signal], [t('camera'), connected ? t('ready') : '–', Camera]].map(([l, v, I]) => { const Icon = I as typeof Activity
              return <div key={l as string} className="rounded-xl bg-ink-50/70 px-1 py-2.5"><Icon size={14} className="mx-auto text-ink-400" /><div className="mt-1 text-xs text-ink-500">{l as string}</div><div className="tnum text-sm font-semibold">{v as string}</div></div> })}
          </div>
        </Card>

        {/* live trace */}
        <Card className="p-5">
          <div className="flex items-center justify-between"><div><div className="eyebrow">{t('liveReadings')}</div><div className="text-sm font-semibold">{t('flexionCurve')}</div></div><span className="tnum text-sm text-ink-500">{live || phase === 'done' ? `${Math.min(CAPTURE_SECONDS, imu.elapsed || (phase === 'done' ? CAPTURE_SECONDS : 0)).toFixed(1)} / ${CAPTURE_SECONDS}s` : `0.0 / ${CAPTURE_SECONDS}s`}</span></div>
          <div className="mt-3 h-36 rounded-xl bg-ink-50/50">{phase === 'done' && m ? <LiveTrace samples={draft.trace} window={draft.trace.length} /> : <LiveTrace samples={imu.samples} />}</div>
          <div className="mt-3 flex items-center gap-2"><span className="text-xs text-ink-500">{t('repetitions')}</span>
            {Array.from({ length: BENDS }, (_, i) => <motion.span key={i} animate={{ scale: (phase === 'done' || i < imu.reps) ? 1 : 0.8, backgroundColor: (phase === 'done' || i < imu.reps) ? 'var(--color-brand-600)' : 'var(--color-ink-100)' }} className="size-3 rounded-full" />)}
            <span className="tnum ml-auto font-mono text-xs text-ink-400">{live ? `ω ${imu.frame.gyro.toFixed(0)}°/s · a ${imu.frame.accel.join(' / ')}` : ''}</span></div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-ink-100"><motion.div className="h-full bg-accent-500" animate={{ width: `${(phase === 'done' ? 1 : imu.progress) * 100}%` }} transition={{ duration: 0.1 }} /></div>
        </Card>

        {/* results / camera */}
        <Card className="p-5">
          <div className="flex items-center justify-between"><div className="text-sm font-semibold">{t('kneeKinematics')}</div><span className="text-xs text-ink-500">{t('cameraPose')}</span></div>
          <div className="mt-3 grid grid-cols-[1fr_110px] gap-3">
            <div className="grid grid-cols-2 gap-2">
              {[[t('maxFlexion'), m ? fmtDeg(m.flexion) : live ? fmtDeg(Math.max(...imu.samples, 0)) : '–'], [t('extension'), m ? fmtDeg(m.extension) : '–'], [t('symmetry'), m ? `${m.symmetry}%` : '–'], [t('gaitSymmetry'), m ? `${m.gait}%` : '–']].map(([l, v]) => <div key={l} className="rounded-xl bg-ink-50/70 px-3 py-2"><div className="text-xs text-ink-500">{l}</div><div className="tnum text-lg font-semibold">{v}</div></div>)}
            </div>
            <PoseCam angle={displayAngle} active={connected} confidence={m?.confidence} />
          </div>
        </Card>

        <div className="flex flex-wrap justify-end gap-2">
          {phase === 'ready' && <Button variant="primary" size="lg" onClick={start}><Play size={16} fill="currentColor" />{t('beginAssessment')}</Button>}
          {phase === 'calibrating' && <Button variant="primary" size="lg" disabled><Loader2 size={16} className="animate-spin" />{t('calibrating')}</Button>}
          {phase === 'capturing' && <Button size="lg" onClick={() => setPhase('ready')}><Pause size={16} />{t('stopCapture')}</Button>}
          {phase === 'done' && <><Button size="lg" onClick={rerun}><RotateCcw size={16} />{t('rerun')}</Button><Button variant="primary" size="lg" onClick={next}>{t('runAnalysis')}<ArrowRight size={18} /></Button></>}
          {phase === 'idle' && <p className="text-sm text-ink-500">{t('pairFirst')}</p>}
        </div>
        {live && <p className="text-right text-xs text-ink-500">{tf('performBendsCount', { n: BENDS })}</p>}
      </div>
    </div>
  </div>
}

function PoseCam({ angle, active, confidence }: { angle: number; active: boolean; confidence?: number }) {
  const { t } = useLang()
  const hip = { x: 40, y: 22 }; const knee = { x: 52, y: 62 }
  const a = (angle * Math.PI) / 180; const len = 40
  const ankle = { x: knee.x - Math.sin(a - 0.3) * len * -1 * 0.2 + Math.sin(a) * len * 0.9, y: knee.y + Math.cos(a) * len }
  return <div className="relative overflow-hidden rounded-xl bg-ink-900">
    <svg viewBox="0 0 110 120" className="h-full w-full">
      <defs><pattern id="scan" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6 L6 0" stroke="#ffffff" strokeOpacity="0.04" /></pattern></defs>
      <rect width="110" height="120" fill="url(#scan)" />
      {active && <g>
        <line x1={hip.x} y1={hip.y} x2={knee.x} y2={knee.y} stroke="#63c2bd" strokeWidth="3" strokeLinecap="round" />
        <line x1={knee.x} y1={knee.y} x2={ankle.x} y2={ankle.y} stroke="#63c2bd" strokeWidth="3" strokeLinecap="round" />
        <line x1={ankle.x} y1={ankle.y} x2={ankle.x - 12} y2={ankle.y + 3} stroke="#63c2bd" strokeWidth="3" strokeLinecap="round" />
        {[hip, knee, ankle].map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={i === 1 ? 4.5 : 3.5} fill={i === 1 ? '#f2733d' : '#fff'} />)}
        <rect x="4" y="4" width="102" height="112" rx="6" fill="none" stroke="#63c2bd" strokeOpacity="0.35" strokeDasharray="3 4" />
      </g>}
    </svg>
    <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-ink-900 to-transparent px-2 pb-4 pt-1.5 text-center text-xs text-white/80">{active ? `${t('poseConfidence')} ${confidence ?? 93}%` : t('camera')}</div>
  </div>
}

/* ---------- 5. AI analysis ---------- */
function Analysis({ next }: { next: () => void }) {
  const { t } = useLang()
  const items: Key[] = ['patientHistory', 'painMobility', 'kneeMotion', 'gaitPattern', 'riskFactors']
  const [done, setDone] = useState(0)
  useEffect(() => { if (done >= items.length) return; const id = window.setTimeout(() => setDone((d) => d + 1), 750); return () => clearTimeout(id) }, [done, items.length])
  const complete = done >= items.length
  return <Card className="relative mx-auto max-w-2xl overflow-hidden p-8 text-center sm:p-12">
    <div className="relative mx-auto grid size-36 place-items-center">
      {[0, 1, 2].map((i) => <motion.span key={i} className="absolute inset-0 rounded-full border border-brand-300" animate={complete ? { scale: 1, opacity: 0.4 } : { scale: [0.6, 1.25], opacity: [0.7, 0] }} transition={complete ? {} : { duration: 2.4, repeat: Infinity, delay: i * 0.8 }} />)}
      <motion.div className="grid size-24 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-ink-900 text-white shadow-float" animate={{ rotate: complete ? 0 : 360 }} transition={complete ? spring.gentle : { duration: 8, repeat: Infinity, ease: 'linear' }}>
        <AnimatePresence mode="wait">{complete ? <motion.span key="c" initial={{ scale: 0 }} animate={{ scale: 1 }}><Check size={40} /></motion.span> : <motion.span key="s" exit={{ scale: 0 }}><Sparkles size={36} /></motion.span>}</AnimatePresence>
      </motion.div>
    </div>
    <div className="eyebrow mt-8 text-brand-700">{t('aiScreening')}</div>
    <h1 className="mt-2 text-4xl font-semibold tracking-tight">{complete ? t('analysisComplete') : t('readingFullPicture')}</h1>
    <p className="mt-2 text-ink-500">{t('combiningSignals')}</p>
    <ul className="mx-auto mt-8 max-w-sm space-y-3 text-left">
      {items.map((k, i) => <li key={k} className="flex items-center gap-3">
        <motion.span animate={{ backgroundColor: i < done ? 'var(--color-brand-600)' : 'var(--color-ink-100)', scale: i === done ? 1.15 : 1 }} className="grid size-6 shrink-0 place-items-center rounded-full text-white">{i < done ? <Check size={13} /> : i === done ? <Loader2 size={12} className="animate-spin text-ink-500" /> : null}</motion.span>
        <span className={cn('flex-1 text-sm', i < done ? 'text-ink-900' : 'text-ink-400')}>{t(k)}</span>
        <span className="h-1 w-20 overflow-hidden rounded-full bg-ink-100"><motion.span className="block h-full bg-brand-500" initial={{ width: 0 }} animate={{ width: i < done ? '100%' : i === done ? '60%' : 0 }} transition={{ duration: 0.7 }} /></span>
      </li>)}
    </ul>
    <div className="mt-10 flex justify-center gap-2">
      {!complete && <Button variant="ghost" onClick={() => setDone(items.length)}>{t('skip')}</Button>}
      <Button variant="primary" size="lg" disabled={!complete} onClick={next}>{t('viewScreeningResult')}<ArrowRight size={18} /></Button>
    </div>
    <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-ink-400"><ShieldCheck size={13} />{t('screeningIndicatorNote')}</p>
  </Card>
}

/* ---------- 6. Result ---------- */
function Result({ next }: { next: () => void }) {
  const { t, tf } = useLang()
  const draft = useStore((s) => s.draft); const save = useStore((s) => s.savePatient); const addReferral = useStore((s) => s.addReferral)
  const existing = useStore((s) => s.patients.find((p) => p.id === draft.patientId))
  const patient = useMemo(() => patientFromDraft(draft, existing), [draft, existing])
  const d = derive(patient)
  const [referred, setReferred] = useState(false)
  const first = draft.name.split(' ')[0] || t('patient')
  const title = { High: t('elevatedRisk'), Moderate: t('moderateIndicators'), Low: t('lowIndicators') }[d.risk]
  const copy = { High: t('clinicalEvaluation'), Moderate: t('interpModerate'), Low: t('interpLow') }[d.risk]
  return <div>
    <StepHead kicker={t('step6Kicker')} title={tf('clearNextStep', { name: first })} copy={t('followUpFactors')} />
    <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
      <Card className="flex flex-col items-center p-8 text-center">
        <Gauge value={d.score} risk={d.risk} size={220} stroke={16} label={t('oaRiskScore')} />
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1 }} className="mt-4"><RiskPill risk={d.risk} size="md" /><h2 className="mt-3 text-2xl font-semibold tracking-tight">{title}</h2><p className="mt-1 text-sm text-ink-500">{copy}</p></motion.div>
      </Card>
      <Card className="p-6 sm:p-8">
        <div className="eyebrow">{t('riskContributors')}</div>
        <p className="mt-1 text-sm text-ink-500">{tf('scoreBuiltFrom', { score: d.score })}</p>
        <div className="mt-5"><ContributorBars items={d.contributors} delay={0.4} /></div>
        <div className="mt-6 border-t border-ink-100 pt-5"><div className="text-sm font-semibold">{t('keyMarkers')}</div>
          <div className="mt-3 flex flex-wrap gap-2">{d.markers.length ? d.markers.map((mk, i) => <motion.span key={mk} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.8 + i * 0.08 }} className="inline-flex items-center gap-1.5 rounded-full bg-ink-50 px-3 py-1 text-xs font-medium text-ink-700"><Check size={12} className="text-brand-600" />{t(mk)}</motion.span>) : <span className="text-sm text-ink-500">{t('noMarkers')}</span>}</div></div>
      </Card>
    </div>
    <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-between">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => { save(patient); notify(t('reportGenerated')) }}><FileText size={16} />{t('generateReport')}</Button>
        {d.risk !== 'Low' && <Button disabled={referred} onClick={() => { save(patient); addReferral({ patientId: patient.id, status: 'Pending', facilityDistrict: patient.district, urgent: d.score >= 85, note: '' }); setReferred(true); notify(tf('referralCreatedFor', { name: draft.name })) }}>{referred ? <Check size={16} /> : <Send size={16} />}{referred ? t('referralSent') : t('generateReferral')}</Button>}
      </div>
      <Button variant="primary" size="lg" onClick={next}>{t('viewCarePlan')}<ArrowRight size={18} /></Button>
    </div>
  </div>
}

/* ---------- 7. Care plan ---------- */
function CarePlan() {
  const { t, tf, occupation } = useLang()
  const draft = useStore((s) => s.draft); const save = useStore((s) => s.savePatient); const reset = useStore((s) => s.resetScreening)
  const existing = useStore((s) => s.patients.find((p) => p.id === draft.patientId))
  const patient = useMemo(() => patientFromDraft(draft, existing), [draft, existing])
  const d = derive(patient)
  const [open, setOpen] = useState<number | null>(0)
  const exercises: { k: Key; dose: Key }[] = d.risk === 'High' ? [{ k: 'exQuadSets', dose: 'doseGentle' }, { k: 'exHeelSlides', dose: 'doseGentle' }, { k: 'exLegRaises', dose: 'doseGentle' }] : [{ k: 'exQuadSets', dose: 'exerciseDose' }, { k: 'exLegRaises', dose: 'exerciseDose' }, { k: 'exHeelSlides', dose: 'exerciseDose' }]
  const finish = () => { save(patient); notify(t('screeningCompleted')); const id = patient.id; reset(); navigate(`/field/patients/${id}`) }
  return <div>
    <StepHead kicker={t('step7Kicker')} title={tf('carePlanTitle', { name: draft.name.split(' ')[0] || t('patient') })} copy={t('carePlanCopy')} />
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-6"><div className="eyebrow">{t('movement')}</div><h3 className="mt-1 text-lg font-semibold">{t('gentleExercises')}</h3>
        <ul className="mt-4 space-y-2">{exercises.map((x, i) => <li key={x.k} className="overflow-hidden rounded-2xl border border-ink-100">
          <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center gap-4 p-4 text-left hover:bg-ink-50/60"><span className="tnum grid size-10 place-items-center rounded-xl bg-brand-50 text-sm font-semibold text-brand-700">0{i + 1}</span><span className="flex-1"><span className="block text-sm font-semibold">{t(x.k)}</span><span className="text-xs text-ink-500">{t(x.dose)}</span></span><motion.span animate={{ rotate: open === i ? 90 : 0 }}><ArrowRight size={16} className="text-ink-400" /></motion.span></button>
          <AnimatePresence initial={false}>{open === i && <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} transition={{ duration: 0.3, ease }}><div className="flex items-center gap-4 px-4 pb-4"><div className="h-28 w-24 shrink-0 rounded-xl bg-ink-50"><ExerciseLoop kind={i} /></div><p className="text-sm text-ink-600">{t(`${x.k}How` as Key)}</p></div></motion.div>}</AnimatePresence>
        </li>)}</ul>
      </Card>
      <div className="space-y-4">
        <Card className="p-6"><div className="eyebrow">{t('livelihoodErgonomics')}</div><h3 className="mt-1 text-lg font-semibold">{tf('forOccupation', { occupation: occupation(draft.occupation) })}</h3><p className="mt-2 text-sm text-ink-600">{t(OCC_KEY[draft.occupation])}</p>
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2.5 text-sm text-brand-800"><ShieldCheck size={16} />{t('preventionGuidance')}</div></Card>
        <Card className="p-6"><div className="eyebrow">{t('shareWithPatient')}</div><h3 className="mt-1 text-lg font-semibold">{t('deliverCarePlan')}</h3>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[[Send, t('sendPhone'), () => notify(tf('sentToPhone', { phone: draft.phone }))], [Printer, t('printSlip'), () => window.print()], [FileText, t('generateReport'), () => { save(patient); notify(t('reportGeneratedShort')) }]].map(([I, l, fn]) => { const Icon = I as typeof Send
              return <motion.button key={l as string} whileTap={{ scale: 0.96 }} onClick={fn as () => void} className="flex flex-col items-center gap-2 rounded-2xl border border-ink-100 p-4 text-xs font-medium text-ink-700 hover:border-ink-200 hover:bg-ink-50"><Icon size={18} className="text-brand-600" />{l as string}</motion.button> })}
          </div></Card>
      </div>
    </div>
    <div className="mt-6 flex justify-end"><Button variant="primary" size="lg" onClick={finish}>{t('saveFinish')}<Check size={18} /></Button></div>
  </div>
}

/** Simple looping stick-figure demo for each exercise. */
function ExerciseLoop({ kind }: { kind: number }) {
  const reduce = useReducedMotion()
  const anim = reduce ? {} : kind === 0 ? { rotate: [0, -4, 0] } : kind === 1 ? { rotate: [0, -35, 0] } : { rotate: [0, 50, 0] }
  return <svg viewBox="0 0 100 120" className="h-full w-full">
    <line x1="10" y1="96" x2="90" y2="96" stroke="var(--color-ink-200)" strokeWidth="2" />
    <circle cx="18" cy="80" r="7" fill="var(--color-ink-300)" />
    <line x1="25" y1="84" x2="50" y2="90" stroke="var(--color-ink-400)" strokeWidth="5" strokeLinecap="round" />
    <motion.g style={{ originX: '50px', originY: '90px' }} animate={anim} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
      <line x1="50" y1="90" x2="86" y2="90" stroke="var(--color-brand-600)" strokeWidth="5" strokeLinecap="round" />
      <circle cx="68" cy="90" r="3.5" fill="var(--color-accent-500)" />
    </motion.g>
  </svg>
}
