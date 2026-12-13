'use client'

import { useRef, useState, type ReactNode } from 'react'
import { motion, useMotionValueEvent, useScroll, useTransform, useSpring, useReducedMotion, AnimatePresence } from 'motion/react'
import { ArrowDown, ArrowRight, Check, ClipboardList, Cpu, Languages, ShieldCheck, Sparkles, Stethoscope, TabletSmartphone, Activity, MapPin, Bluetooth } from 'lucide-react'
import { useLang, type Key } from '@/lib/i18n'
import { navigate } from '@/lib/router'
import { useStore, type Role } from '@/lib/store'
import { regionTotals } from '@/lib/data'
import { DISTRICTS } from '@/lib/maharashtra'
import { Knee } from '@/components/knee'
import { Avatar, Button, Gauge, Num, Pill, RiskPill, ease } from '@/components/ui'
import { Parallax, Reveal, ScrollProgress, ScrollWords, useSmoothScroll } from '@/components/motion'
import { Brand, LanguageSwitch } from '@/components/shell'
import { LiveTrace } from '@/components/charts'

export function Welcome() {
  const { t } = useLang()
  const setRole = useStore((s) => s.setRole)
  useSmoothScroll()
  const enter = (role: Role) => { setRole(role); navigate(role === 'field' ? '/field' : '/doctor') }
  const heroRef = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const angle = useSpring(useTransform(scrollYProgress, [0, 1], [6, 118]), { stiffness: 120, damping: 20 })
  const [kneeAngle, setKneeAngle] = useState(6)
  useMotionValueEvent(angle, 'change', (v) => setKneeAngle(v))
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0])
  const lift = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, -80])
  const totals = regionTotals()
  const words = `${t('welcomeHeadline')} ${t('welcomeHeadlineAccent')}`.split(' ')
  const accentFrom = t('welcomeHeadline').split(' ').length

  return <div className="relative overflow-x-clip bg-canvas">
    <ScrollProgress />
    <header className="glass fixed inset-x-0 top-0 z-50 border-b border-ink-100/60">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6"><Brand />
        <nav className="ml-8 hidden gap-6 text-sm text-ink-500 md:flex">{([['howItWorks', '#how'], ['forTeams', '#roles']] as [Key, string][]).map(([k, h]) => <a key={k} href={h} onClick={(e) => { e.preventDefault(); document.querySelector(h)?.scrollIntoView({ behavior: 'smooth' }) }} className="hover:text-ink-900">{t(k)}</a>)}</nav>
        <div className="ml-auto flex items-center gap-2"><LanguageSwitch className="hidden sm:inline-flex" /><Button size="sm" variant="primary" onClick={() => document.querySelector('#roles')?.scrollIntoView({ behavior: 'smooth' })}>{t('enterWorkspace')}</Button></div>
      </div>
      <div className="flex justify-center pb-2 sm:hidden"><LanguageSwitch /></div>
    </header>

    {/* HERO */}
    <section ref={heroRef} className="relative min-h-[100svh] pt-28 sm:pt-24">
      <div className="pointer-events-none absolute inset-0"><div className="absolute -left-40 top-20 size-[520px] rounded-full bg-brand-100/60 blur-3xl" /><div className="absolute -right-40 top-40 size-[520px] rounded-full bg-accent-100/50 blur-3xl" /><div className="grid-paper absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" /></div>
      <motion.div style={{ opacity: fade, y: lift }} className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:min-h-[calc(100svh-6rem)] lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }}><Pill tone="brand"><Sparkles size={12} />{t('brandSubtitle')}</Pill></motion.div>
          <h1 className="mt-6 text-6xl font-semibold leading-[1.02] tracking-tight sm:text-8xl">
            {words.map((w, i) => <span key={i} className="inline-block overflow-hidden pb-2 align-bottom"><motion.span className={`inline-block ${i >= accentFrom ? 'text-brand-600' : ''}`} initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ duration: 0.9, ease, delay: 0.15 + i * 0.08 }}>{w}&nbsp;</motion.span></span>)}
          </h1>
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.7, ease }} className="mt-6 max-w-xl text-lg text-ink-500">{t('ruralMaharashtra')}</motion.p>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75, duration: 0.7, ease }} className="mt-8 flex flex-wrap gap-3">
            <Button variant="primary" size="lg" onClick={() => enter('field')}><TabletSmartphone size={18} />{t('fieldWorker')}<ArrowRight size={16} /></Button>
            <Button size="lg" onClick={() => enter('doctor')}><Stethoscope size={18} />{t('doctor')}</Button>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="mt-10 flex items-center gap-2 text-xs font-medium text-ink-500"><ShieldCheck size={15} className="text-low-700" />{t('fiction')}</motion.div>
        </div>
        <div className="relative mx-auto h-[440px] w-full max-w-md sm:h-[560px]">
          <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.1, ease, delay: 0.2 }} className="absolute inset-0"><Knee angle={kneeAngle} mode="anatomy" className="h-full w-full drop-shadow-xl" /></motion.div>
          <Floating className="right-0 top-10 sm:-right-6" delay={0.9}><div className="text-xs text-ink-500">{t('liveAngle')}</div><div className="tnum text-2xl font-semibold">{Math.round(kneeAngle)}°</div></Floating>
          <Floating className="left-0 top-1/3 sm:-left-10" delay={1.05}><div className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-lg bg-brand-50 text-brand-700"><Bluetooth size={15} /></span><div><div className="text-xs text-ink-500">ESP32 + MPU6050</div><div className="text-sm font-semibold">100 Hz</div></div></div></Floating>
          <Floating className="bottom-12 right-2 sm:-right-4" delay={1.2}><div className="text-xs text-ink-500">{t('oaRiskScore')}</div><div className="flex items-center gap-2"><span className="tnum text-2xl font-semibold">86</span><RiskPill risk="High" /></div></Floating>
        </div>
      </motion.div>
      <motion.button style={{ opacity: fade }} onClick={() => document.querySelector('#story')?.scrollIntoView({ behavior: 'smooth' })} className="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-xs text-ink-400"><span>{t('scrollToExplore')}</span><motion.span animate={{ y: [0, 6, 0] }} transition={{ duration: 1.6, repeat: Infinity }}><ArrowDown size={16} /></motion.span></motion.button>
    </section>

    {/* STATEMENT */}
    <section id="story" className="mx-auto max-w-5xl px-4 py-32 sm:px-6 sm:py-48">
      <div className="eyebrow mb-6 text-brand-700">{t('theProblem')}</div>
      <ScrollWords text={t('statement')} className="text-4xl font-semibold leading-tight tracking-tight sm:text-6xl" />
    </section>

    <Chapters />

    {/* NUMBERS */}
    <section className="relative overflow-hidden bg-ink-900 py-24 text-white sm:py-32">
      <div className="absolute -left-20 top-0 size-96 rounded-full bg-brand-500/20 blur-3xl" /><div className="absolute -right-20 bottom-0 size-96 rounded-full bg-accent-500/15 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal><h2 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-6xl">{t('builtForScale')}</h2></Reveal>
        <div className="mt-16 grid grid-cols-2 gap-8 lg:grid-cols-4">
          {([[DISTRICTS.length, 'statDistricts'], [totals.screened, 'statScreenings'], [3, 'statLanguages'], [10, 'statSeconds']] as [number, Key][]).map(([v, k], i) => <Reveal key={k} delay={i * 0.08}><InViewNum value={v} className="text-6xl font-semibold tracking-tight sm:text-8xl" /><div className="mt-2 text-sm text-white/60">{t(k)}</div></Reveal>)}
        </div>
        <p className="mt-12 text-xs text-white/40">{t('fiction')}</p>
      </div>
    </section>

    {/* ROLES */}
    <section id="roles" className="mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32">
      <Reveal className="max-w-2xl"><div className="eyebrow text-brand-700">{t('welcome')}</div><h2 className="mt-3 text-4xl font-semibold tracking-tight sm:text-6xl">{t('chooseRole')}</h2></Reveal>
      <div className="mt-12 grid gap-6 md:grid-cols-2">
        <RoleCard onClick={() => enter('field')} icon={<TabletSmartphone size={22} />} title={t('fieldWorker')} copy={t('conduct')} points={['roleFieldA', 'roleFieldB', 'roleFieldC']} tone="from-brand-600 to-brand-800" />
        <RoleCard onClick={() => enter('doctor')} icon={<Stethoscope size={22} />} title={t('doctor')} copy={t('review')} points={['roleDocA', 'roleDocB', 'roleDocC']} tone="from-ink-800 to-ink-900" delay={0.1} />
      </div>
    </section>

    <footer className="border-t border-ink-100 py-10"><div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 text-xs text-ink-400 sm:flex-row sm:items-center sm:justify-between sm:px-6"><Brand /><span className="flex items-center gap-2"><ShieldCheck size={14} />{t('fiction')} · {t('screeningIndicatorNote')}</span></div></footer>
  </div>
}

function Floating({ children, className, delay }: { children: ReactNode; className?: string; delay: number }) {
  return <motion.div initial={{ opacity: 0, y: 16, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay, duration: 0.7, ease }} className={`absolute rounded-2xl border border-ink-100 bg-surface/90 px-4 py-3 shadow-lift backdrop-blur ${className}`}>
    <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay }}>{children}</motion.div>
  </motion.div>
}

function InViewNum({ value, className }: { value: number; className?: string }) {
  const [shown, setShown] = useState(0)
  return <motion.div onViewportEnter={() => setShown(value)} viewport={{ once: true }} className={className}><Num value={shown} /></motion.div>
}

function RoleCard({ onClick, icon, title, copy, points, tone, delay = 0 }: { onClick: () => void; icon: ReactNode; title: string; copy: string; points: Key[]; tone: string; delay?: number }) {
  const { t } = useLang()
  return <Reveal delay={delay}><motion.button whileHover={{ y: -6 }} whileTap={{ scale: 0.99 }} onClick={onClick} className={`group relative w-full overflow-hidden rounded-panel bg-gradient-to-br ${tone} p-8 text-left text-white shadow-float sm:p-10`}>
    <div className="absolute -right-16 -top-16 size-64 rounded-full bg-white/10 blur-2xl transition-transform duration-700 group-hover:scale-125" />
    <span className="relative grid size-12 place-items-center rounded-2xl bg-white/15">{icon}</span>
    <h3 className="relative mt-8 text-4xl font-semibold tracking-tight">{title}</h3><p className="relative mt-2 text-white/70">{copy}</p>
    <ul className="relative mt-8 space-y-2.5">{points.map((p) => <li key={p} className="flex items-center gap-2.5 text-sm text-white/85"><Check size={15} className="text-accent-300" />{t(p)}</li>)}</ul>
    <span className="relative mt-10 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-ink-900">{t('enterWorkspace')}<ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></span>
  </motion.button></Reveal>
}

/* ---------- Pinned scroll chapters ---------- */
const CHAPTERS: { k: Key; title: Key; copy: Key; icon: typeof ClipboardList }[] = [
  { k: 'chapter1Kicker', title: 'chapter1Title', copy: 'chapter1Copy', icon: ClipboardList },
  { k: 'chapter2Kicker', title: 'chapter2Title', copy: 'chapter2Copy', icon: Activity },
  { k: 'chapter3Kicker', title: 'chapter3Title', copy: 'chapter3Copy', icon: Cpu },
  { k: 'chapter4Kicker', title: 'chapter4Title', copy: 'chapter4Copy', icon: Stethoscope },
]
function Chapters() {
  const { t } = useLang()
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const [active, setActive] = useState(0)
  const [local, setLocal] = useState(0)
  useMotionValueEvent(scrollYProgress, 'change', (v) => { const x = Math.min(0.999, Math.max(0, v)) * CHAPTERS.length; setActive(Math.floor(x)); setLocal(x - Math.floor(x)) })
  const bar = useTransform(scrollYProgress, [0, 1], ['0%', '100%'])
  return <section id="how" ref={ref} className="relative" style={{ height: `${CHAPTERS.length * 100 + 40}vh` }}>
    <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-4 px-4 pt-24 sm:gap-10 sm:px-6 lg:grid-cols-2 lg:pt-16">
        <div>
          <div className="eyebrow text-brand-700">{t('howItWorks')}</div>
          <div className="mt-4 flex gap-1.5">{CHAPTERS.map((_, i) => <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-ink-100"><motion.span className="block h-full bg-brand-600" animate={{ width: i < active ? '100%' : i === active ? `${local * 100}%` : '0%' }} transition={{ duration: 0.1 }} /></span>)}</div>
          <div className="relative mt-6 min-h-[190px] sm:mt-10 sm:min-h-[260px]">
            <AnimatePresence mode="wait"><motion.div key={active} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }} transition={{ duration: 0.45, ease }}>
              {(() => { const C = CHAPTERS[active]; const I = C.icon; return <>
                <div className="flex items-center gap-3 text-sm font-medium text-ink-500"><span className="grid size-10 place-items-center rounded-xl bg-ink-900 text-white"><I size={18} /></span><span className="tnum">0{active + 1}</span>{t(C.k)}</div>
                <h3 className="mt-4 text-2xl font-semibold tracking-tight sm:mt-6 sm:text-6xl">{t(C.title)}</h3>
                <p className="mt-3 max-w-md text-sm text-ink-500 sm:mt-4 sm:text-lg">{t(C.copy)}</p>
              </> })()}
            </motion.div></AnimatePresence>
          </div>
        </div>
        <div className="relative mx-auto h-[min(420px,48svh)] w-full max-w-md sm:h-[520px]">
          <div className="absolute inset-0 rounded-[2rem] border border-ink-100 bg-surface shadow-float" />
          <div className="absolute inset-0 overflow-hidden rounded-[2rem]">
            <AnimatePresence mode="wait"><motion.div key={active} className="absolute inset-0 p-6" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.03 }} transition={{ duration: 0.5, ease }}>
              {active === 0 ? <VisualQuestionnaire p={local} /> : active === 1 ? <VisualMotion p={local} /> : active === 2 ? <VisualScore p={local} /> : <VisualReview p={local} />}
            </motion.div></AnimatePresence>
          </div>
          <motion.div style={{ height: bar }} className="absolute -right-4 top-0 hidden w-0.5 rounded-full bg-gradient-to-b from-brand-500 to-accent-500 lg:block" />
        </div>
      </div>
    </div>
  </section>
}

function VisualQuestionnaire({ p }: { p: number }) {
  const { t, pain, occupation } = useLang()
  const sel = Math.min(4, Math.floor(p * 5))
  return <div className="flex h-full flex-col">
    <div className="flex items-center justify-between"><Pill tone="live">{t('offlineMode')}</Pill><span className="flex items-center gap-1 text-xs text-ink-500"><Languages size={13} />हिन्दी · मराठी</span></div>
    <div className="mt-6 text-xs text-ink-500">{t('step3Kicker')}</div><div className="mt-1 text-2xl font-semibold tracking-tight">{t('painQuestion')}</div>
    <div className="mt-6 grid grid-cols-5 gap-2">{['No pain', 'Mild', 'Moderate', 'Severe', 'Extreme'].map((v, i) => <motion.div key={v} animate={{ scale: i === sel ? 1.06 : 1, backgroundColor: i === sel ? 'var(--color-ink-900)' : 'var(--color-ink-50)', color: i === sel ? '#fff' : 'var(--color-ink-500)' }} className="rounded-xl px-1 py-3 text-center text-xs font-medium">{pain(v)}</motion.div>)}</div>
    <div className="mt-6 space-y-2">{(['farm-labourer', 'sugarcane-cutter', 'farmer'] as const).map((o, i) => <motion.div key={o} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.1 }} className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${i === 0 ? 'border-brand-600 bg-brand-50/60' : 'border-ink-100'}`}>{occupation(o)}{i === 0 && <Check size={15} className="text-brand-600" />}</motion.div>)}</div>
    <div className="mt-auto h-1.5 overflow-hidden rounded-full bg-ink-100"><motion.div className="h-full bg-brand-600" animate={{ width: `${30 + p * 40}%` }} /></div>
  </div>
}
function VisualMotion({ p }: { p: number }) {
  const { t } = useLang()
  const ang = 8 + (1 - Math.cos(p * Math.PI * 4)) / 2 * 105
  const samples = Array.from({ length: Math.floor(p * 300) + 2 }, (_, i) => 8 + (1 - Math.cos((i / 300) * Math.PI * 4)) / 2 * 105)
  return <div className="flex h-full flex-col">
    <div className="flex items-center justify-between"><Pill tone="accent">● {t('recording')}</Pill><span className="tnum font-mono text-2xl font-semibold">{Math.round(ang)}°</span></div>
    <div className="relative mx-auto h-56 w-48 sm:h-72 sm:w-60"><Knee angle={ang} mode="sensor" className="h-full w-full" /></div>
    <div className="mt-auto h-24 rounded-xl bg-ink-50/60"><LiveTrace samples={samples} window={300} height={96} /></div>
  </div>
}
function VisualScore({ p }: { p: number }) {
  const { t } = useLang()
  const items: [Key, number][] = [['factorPain', 22], ['factorROM', 18], ['factorPersonal', 20], ['factorOccupational', 16], ['factorGait', 8]]
  return <div className="flex h-full flex-col items-center">
    <Gauge value={Math.round(Math.min(1, p * 1.6) * 84)} risk={p > 0.45 ? 'High' : 'Moderate'} size={190} label={t('oaRiskScore')} />
    <div className="mt-6 w-full space-y-3">{items.map(([k, v], i) => <div key={k}><div className="mb-1 flex justify-between text-xs"><span className="text-ink-600">{t(k)}</span><span className="tnum font-semibold">+{Math.round(v * Math.min(1, p * 1.8))}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-ink-100"><motion.div className="h-full rounded-full" style={{ background: i === 0 ? 'var(--color-accent-500)' : 'var(--color-brand-500)' }} animate={{ width: `${(v / 26) * 100 * Math.min(1, p * 1.8)}%` }} /></div></div>)}</div>
  </div>
}
function VisualReview({ p }: { p: number }) {
  const { t, district } = useLang()
  const people: [string, string, number, string][] = [['Sushila Jadhav', 'p-sushila', 86, 'beed'], ['Dattatray Gaikwad', 'p-dattatray', 84, 'solapur'], ['Mangal Madavi', 'p-mangal', 81, 'gadchiroli']]
  const done = Math.floor(p * 4)
  return <div className="flex h-full flex-col">
    <div className="flex items-center justify-between"><div className="text-sm font-semibold">{t('titlePriority')}</div><span className="flex items-center gap-1 text-xs text-ink-500"><MapPin size={12} />{t('districtMap')}</span></div>
    <div className="mt-6 space-y-3">{people.map(([n, id, s, d], i) => <motion.div key={id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.12 }} className="flex items-center gap-3 rounded-2xl border border-ink-100 p-3">
      <Avatar name={n} id={id} size={36} /><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{n}</div><div className="text-xs text-ink-500">{district(d)}</div></div>
      <AnimatePresence mode="wait">{i < done ? <motion.span key="ok" initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex items-center gap-1 rounded-full bg-low-50 px-2.5 py-1 text-xs font-medium text-low-700"><Check size={12} />{t('referralSent')}</motion.span> : <motion.span key="s" className="tnum rounded-lg bg-high-50 px-2 py-1 text-sm font-semibold text-high-700">{s}</motion.span>}</AnimatePresence>
    </motion.div>)}</div>
    <div className="mt-auto rounded-2xl bg-ink-900 p-4 text-white"><div className="text-xs text-white/60">{t('referrals')}</div><div className="tnum text-2xl font-semibold">{done >= 3 ? 3 : done} / 3</div></div>
  </div>
}
