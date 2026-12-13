'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Command } from 'cmdk'
import { toast } from 'sonner'
import { Activity, AlertTriangle, Bell, Cloud, Home, LineChart, LogOut, MapPin, Plus, Search, Send, Settings, UserRound, Users, Command as CmdIcon, ArrowRight, CloudOff } from 'lucide-react'
import { LANGS, LANGUAGE_NAMES, useLang, type Key, type Lang } from '@/lib/i18n'
import { navigate, useRoute } from '@/lib/router'
import { useStore, type Role } from '@/lib/store'
import { useRows } from '@/lib/hooks'
import { fmtRelative } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Avatar, Button, LiveDot, Modal, spring } from '@/components/ui'

type NavItem = { to: string; label: Key; icon: typeof Home; badge?: number }

export function Brand({ compact = false, onClick }: { compact?: boolean; onClick?: () => void }) {
  const { t } = useLang()
  return <button onClick={onClick} className="flex items-center gap-2.5 text-left">
    <span className="relative grid size-9 place-items-center rounded-xl bg-ink-900 text-white shadow-soft">
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 12h4l2-5 3 10 2-6 2 3h5" /></svg>
      <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-white bg-accent-500" />
    </span>
    {!compact && <span className="leading-tight"><span className="block text-base font-semibold tracking-tight text-ink-900">ArthroFlex</span><span className="block text-xs text-ink-500">{t('brandSubtitle')}</span></span>}
  </button>
}

export function LanguageSwitch({ className, size = 'sm' }: { className?: string; size?: 'sm' | 'md' }) {
  const { lang, setLang, t } = useLang()
  return <div role="radiogroup" aria-label={t('selectLanguage')} className={cn('inline-flex rounded-xl bg-ink-50 p-1', className)}>
    {LANGS.map((l: Lang) => <button key={l} role="radio" aria-checked={lang === l} onClick={() => setLang(l)} className={cn('relative rounded-lg font-medium transition-colors', size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm', lang === l ? 'text-ink-900' : 'text-ink-500 hover:text-ink-800')}>
      {lang === l && <motion.span layoutId={`lang-${className ?? ''}-${size}`} className="absolute inset-0 rounded-lg bg-surface shadow-soft" transition={spring.snappy} />}
      <span className="relative">{LANGUAGE_NAMES[l]}</span>
    </button>)}
  </div>
}

function useNav(role: Role): NavItem[] {
  const rows = useRows()
  const unsynced = rows.filter((r) => !r.p.synced).length
  const priority = rows.filter((r) => r.d.status === 'Needs review').length
  const referrals = useStore((s) => s.referrals)
  return role === 'field'
    ? [{ to: '/field', label: 'overview', icon: Home }, { to: '/field/patients', label: 'patients', icon: Users }, { to: '/field/screening', label: 'newScreening', icon: Plus }, { to: '/field/sync', label: 'syncCenter', icon: Cloud, badge: unsynced }, { to: '/field/profile', label: 'profile', icon: UserRound }]
    : [{ to: '/doctor', label: 'overview', icon: Home }, { to: '/doctor/priority', label: 'priorityCases', icon: AlertTriangle, badge: priority }, { to: '/doctor/patients', label: 'patients', icon: Users }, { to: '/doctor/analytics', label: 'screeningAnalytics', icon: LineChart }, { to: '/doctor/map', label: 'districtMap', icon: MapPin }, { to: '/doctor/referrals', label: 'referrals', icon: Send, badge: referrals.filter((r) => r.status === 'Pending').length }, { to: '/doctor/settings', label: 'settings', icon: Settings }]
}

const isActive = (path: string, to: string) => to === '/field' || to === '/doctor' ? path === to : path.startsWith(to)

export function Workspace({ role, children }: { role: Role; children: ReactNode }) {
  const { t } = useLang()
  const { path } = useRoute()
  const nav = useNav(role)
  const [logout, setLogout] = useState(false)
  const [palette, setPalette] = useState(false)
  const online = useStore((s) => s.online)
  const setRole = useStore((s) => s.setRole)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((v) => !v) } }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey)
  }, [])

  const mobileNav = role === 'field' ? nav : nav.filter((n) => ['/doctor', '/doctor/priority', '/doctor/patients', '/doctor/analytics', '/doctor/referrals'].includes(n.to))

  return <div className="min-h-dvh bg-canvas">
    {/* Desktop sidebar */}
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-ink-100 bg-surface/80 px-4 py-5 backdrop-blur-xl lg:flex no-print">
      <div className="px-2"><Brand onClick={() => navigate(role === 'field' ? '/field' : '/doctor')} /></div>
      <div className="mt-6 flex items-center gap-3 rounded-2xl bg-ink-50/80 p-3">
        <Avatar name={role === 'field' ? t('workerName') : t('doctorName').replace(/^Dr\.?\s*/, '')} id={role} size={36} />
        <div className="min-w-0 leading-tight"><div className="truncate text-sm font-semibold text-ink-900">{role === 'field' ? t('workerName') : t('doctorName')}</div><div className="truncate text-xs text-ink-500">{role === 'field' ? t('workerRole') : t('doctorRole')}</div></div>
      </div>
      <nav className="mt-6 flex flex-col gap-0.5" aria-label={t('mainNavigation')}>
        {nav.map((n) => { const active = isActive(path, n.to); const I = n.icon
          return <button key={n.to} onClick={() => navigate(n.to)} aria-current={active ? 'page' : undefined} className={cn('relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors', active ? 'text-ink-900' : 'text-ink-500 hover:bg-ink-50 hover:text-ink-800')}>
            {active && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl bg-ink-50 ring-1 ring-ink-100" transition={spring.snappy} />}
            <I size={18} className="relative" /><span className="relative flex-1 text-left">{t(n.label)}</span>
            {!!n.badge && <span className={cn('tnum relative rounded-full px-2 text-xs font-semibold', n.to.includes('priority') ? 'bg-high-50 text-high-700' : 'bg-brand-50 text-brand-700')}>{n.badge}</span>}
          </button> })}
      </nav>
      <div className="mt-auto space-y-3">
        <div className="rounded-2xl border border-ink-100 p-3 text-xs text-ink-500">
          <div className="flex items-center gap-2 font-medium text-ink-800">{online ? <LiveDot /> : <CloudOff size={14} className="text-moderate-700" />}{online ? t('dataSystems') : t('offlineMode')}</div>
          <div className="mt-1">{t('fiction')}</div>
        </div>
        <button onClick={() => setLogout(true)} className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-ink-500 hover:bg-high-50 hover:text-high-700"><LogOut size={18} />{t('logout')}</button>
      </div>
    </aside>

    {/* Top bar */}
    <header className="glass sticky top-0 z-20 border-b border-ink-100/70 lg:pl-64 no-print">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <div className="lg:hidden"><Brand compact onClick={() => navigate(role === 'field' ? '/field' : '/doctor')} /></div>
        <button onClick={() => setPalette(true)} className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border border-ink-100 bg-surface/70 px-3 text-sm text-ink-400 transition-colors hover:border-ink-200 sm:max-w-md">
          <Search size={16} /><span className="truncate">{t('searchAnything')}</span><kbd className="ml-auto hidden items-center gap-0.5 rounded-md border border-ink-100 bg-ink-50 px-1.5 py-0.5 text-xs text-ink-500 sm:inline-flex"><CmdIcon size={11} />K</kbd>
        </button>
        <div className="ml-auto flex items-center gap-1.5">
          <LanguageSwitch className="hidden md:inline-flex" />
          <Notifications />
          <button onClick={() => setLogout(true)} aria-label={t('openLogoutConfirm')} className="rounded-full ring-2 ring-transparent transition hover:ring-ink-100"><Avatar name={role === 'field' ? t('workerName') : t('doctorName').replace(/^Dr\.?\s*/, '')} id={role} size={36} /></button>
        </div>
      </div>
      <div className="flex justify-center pb-2 md:hidden"><LanguageSwitch size="sm" /></div>
    </header>

    <main className="pb-28 lg:pb-12 lg:pl-64">
      {!online && <div className="mx-4 mt-4 flex items-center gap-2 rounded-xl bg-moderate-50 px-4 py-2.5 text-sm text-moderate-700 sm:mx-6"><CloudOff size={16} />{t('offlineBanner')}</div>}
      {children}
    </main>

    {/* Mobile tab bar */}
    <nav className="glass fixed inset-x-3 bottom-3 z-30 flex justify-around rounded-2xl border border-ink-100 p-1.5 shadow-lift lg:hidden no-print" aria-label={t('mainNavigation')}>
      {mobileNav.map((n) => { const active = isActive(path, n.to); const I = n.icon
        return <button key={n.to} onClick={() => navigate(n.to)} aria-current={active ? 'page' : undefined} className={cn('relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-xs font-medium', active ? 'text-ink-900' : 'text-ink-400')}>
          {active && <motion.span layoutId="tab-active" className="absolute inset-0 rounded-xl bg-ink-50" transition={spring.snappy} />}
          <span className="relative"><I size={20} />{!!n.badge && <span className="absolute -right-2 -top-1 size-2 rounded-full bg-accent-500" />}</span>
          <span className="relative max-w-full truncate">{t(n.label)}</span>
        </button> })}
    </nav>

    <CommandPalette open={palette} onClose={() => setPalette(false)} role={role} nav={nav} />
    <Modal open={logout} onClose={() => setLogout(false)} label={t('logoutTitle')}>
      <div className="grid size-12 place-items-center rounded-2xl bg-high-50 text-high-700"><LogOut size={20} /></div>
      <h2 className="mt-4 text-2xl font-semibold tracking-tight">{t('logoutTitle')}</h2>
      <p className="mt-1 text-sm text-ink-500">{t('logoutConfirmText')}</p>
      <div className="mt-6 flex justify-end gap-2"><Button onClick={() => setLogout(false)}>{t('cancel')}</Button><Button variant="danger" onClick={() => { setLogout(false); setRole(null); navigate('/') }}>{t('logout')}<LogOut size={16} /></Button></div>
    </Modal>
  </div>
}

function Notifications() {
  const { t, tf, L, lang } = useLang()
  const [open, setOpen] = useState(false)
  const notices = useStore((s) => s.notices); const markRead = useStore((s) => s.markNoticesRead)
  const patients = useStore((s) => s.patients)
  const unread = notices.filter((n) => !n.read).length
  const label = (n: (typeof notices)[number]) => { const p = patients.find((x) => x.id === n.patientId); const name = p ? L(p.name) : ''
    return n.kind === 'sync' ? t('noticeSync') : n.kind === 'referral' ? tf('noticeReferral', { name }) : tf('noticeScreening', { name }) }
  return <div className="relative">
    <button onClick={() => { setOpen((v) => !v); if (!open) setTimeout(markRead, 1200) }} aria-label={t('notifications')} className="relative grid size-10 place-items-center rounded-xl text-ink-600 hover:bg-ink-50">
      <Bell size={18} />
      <AnimatePresence>{unread > 0 && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="tnum absolute right-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-accent-500 px-1 text-xs font-semibold leading-[18px] min-w-[18px] text-white">{unread}</motion.span>}</AnimatePresence>
    </button>
    <AnimatePresence>{open && <>
      <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
      <motion.div initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4 }} transition={spring.snappy} className="absolute right-0 top-12 z-50 w-80 origin-top-right rounded-2xl border border-ink-100 bg-surface p-2 shadow-float">
        <div className="px-3 py-2 text-sm font-semibold">{t('notifications')}</div>
        {notices.length === 0 ? <p className="px-3 pb-4 pt-1 text-sm text-ink-500">{t('noNotifications')}</p> :
          <ul className="max-h-80 overflow-y-auto scroll-thin">{notices.map((n) => <li key={n.id} className="flex gap-3 rounded-xl px-3 py-2.5 hover:bg-ink-50">
            <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.read ? 'bg-ink-200' : 'bg-accent-500')} />
            <div className="min-w-0"><p className="text-sm text-ink-800">{label(n)}</p><p className="text-xs text-ink-400">{fmtRelative(n.at, lang)}</p></div>
          </li>)}</ul>}
      </motion.div>
    </>}</AnimatePresence>
  </div>
}

function CommandPalette({ open, onClose, role, nav }: { open: boolean; onClose: () => void; role: Role; nav: NavItem[] }) {
  const { t, L, district } = useLang()
  const rows = useRows()
  const go = (to: string) => { onClose(); navigate(to) }
  const patientRoute = (id: string) => role === 'field' ? `/field/patients/${id}` : `/doctor/patients/${id}`
  const list = useMemo(() => rows.slice(0, 60), [rows])
  return <AnimatePresence>{open && <div className="fixed inset-0 z-[70] grid place-items-start justify-items-center px-4 pt-[12vh]">
    <motion.div className="absolute inset-0 bg-ink-900/30 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
    <motion.div initial={{ opacity: 0, scale: 0.97, y: -8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} transition={spring.snappy} className="relative w-full max-w-xl overflow-hidden rounded-panel border border-ink-100 bg-surface shadow-float">
      <Command label={t('searchAnything')} onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
        <div className="flex items-center gap-3 border-b border-ink-100 px-4"><Search size={18} className="text-ink-400" /><Command.Input autoFocus placeholder={t('searchAnything')} className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-ink-400" /></div>
        <Command.List className="scroll-thin max-h-[50vh] overflow-y-auto p-2">
          <Command.Empty className="px-3 py-8 text-center text-sm text-ink-500">{t('noPatientsFound')}</Command.Empty>
          <Command.Group heading={t('goTo')} className="[&_[cmdk-group-heading]]:eyebrow [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2">
            {nav.map((n) => { const I = n.icon; return <Command.Item key={n.to} value={`${t(n.label)} ${n.to}`} onSelect={() => go(n.to)} className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink-700 data-[selected=true]:bg-ink-50 data-[selected=true]:text-ink-900"><I size={16} />{t(n.label)}<ArrowRight size={14} className="ml-auto text-ink-300" /></Command.Item> })}
            {role === 'field' && <Command.Item value={t('startScreening')} onSelect={() => go('/field/screening')} className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink-700 data-[selected=true]:bg-ink-50"><Activity size={16} />{t('startScreening')}</Command.Item>}
          </Command.Group>
          <Command.Group heading={t('patients')} className="[&_[cmdk-group-heading]]:eyebrow [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2">
            {list.map(({ p, d }) => <Command.Item key={p.id} value={`${p.name.en} ${p.name.hi} ${p.name.mr} ${p.village.en} ${district(p.district)} ${p.id}`} onSelect={() => go(patientRoute(p.id))} className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm data-[selected=true]:bg-ink-50">
              <Avatar name={L(p.name)} id={p.id} size={28} /><span className="min-w-0 flex-1 truncate text-ink-800">{L(p.name)} <span className="text-ink-400">· {L(p.village)}, {district(p.district)}</span></span>
              <span className={cn('tnum text-xs font-semibold', d.risk === 'High' ? 'text-high-700' : d.risk === 'Moderate' ? 'text-moderate-700' : 'text-low-700')}>{d.score}</span>
            </Command.Item>)}
          </Command.Group>
        </Command.List>
      </Command>
    </motion.div>
  </div>}</AnimatePresence>
}

export function PageHeader({ eyebrow, title, description, actions, className }: { eyebrow?: ReactNode; title: ReactNode; description?: ReactNode; actions?: ReactNode; className?: string }) {
  return <div className={cn('flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
    <div className="min-w-0">{eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}<h1 className="text-4xl font-semibold tracking-tight text-ink-900">{title}</h1>{description && <p className="mt-2 max-w-2xl text-base text-ink-500">{description}</p>}</div>
    {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
  </div>
}

export const notify = (msg: string, opts?: { undo?: () => void; undoLabel?: string }) => toast(msg, opts?.undo ? { action: { label: opts.undoLabel ?? 'Undo', onClick: opts.undo } } : undefined)
