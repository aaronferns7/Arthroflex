'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig } from 'motion/react'
import { Toaster } from 'sonner'
import { useRoute, navigate } from '@/lib/router'
import { useStore } from '@/lib/store'
import { Welcome } from '@/components/welcome'
import { Workspace } from '@/components/shell'
import { FieldHome } from '@/components/field/home'
import { FieldPatients } from '@/components/field/patients'
import { Screening } from '@/components/field/screening'
import { SyncCenter, FieldProfile } from '@/components/field/sync'
import { PatientReport } from '@/components/report'
import { DoctorOverview, PriorityCases } from '@/components/doctor/overview'
import { PatientRegistry } from '@/components/doctor/registry'
import { ScreeningAnalytics, DistrictMap } from '@/components/doctor/analytics'
import { Referrals, DoctorSettings } from '@/components/doctor/referrals'

function Screen({ parts }: { parts: string[] }) {
  const [area, section, id] = parts
  if (area === 'field') {
    if (section === 'patients' && id) return <PatientReport id={id} role="field" />
    if (section === 'patients') return <FieldPatients />
    if (section === 'screening') return <Screening />
    if (section === 'sync') return <SyncCenter />
    if (section === 'profile') return <FieldProfile />
    return <FieldHome />
  }
  if (section === 'patients' && id) return <PatientReport id={id} role="doctor" />
  if (section === 'patients') return <PatientRegistry />
  if (section === 'priority') return <PriorityCases />
  if (section === 'analytics') return <ScreeningAnalytics />
  if (section === 'map') return <DistrictMap />
  if (section === 'referrals') return <Referrals />
  if (section === 'settings') return <DoctorSettings />
  return <DoctorOverview />
}

export function App() {
  const [mounted, setMounted] = useState(false)
  const { path, parts } = useRoute()
  const role = useStore((s) => s.role); const setRole = useStore((s) => s.setRole)
  useEffect(() => setMounted(true), [])
  const area = parts[0] === 'field' || parts[0] === 'doctor' ? parts[0] : null
  // Keep the active role in sync with deep links (e.g. a shared #/doctor/... URL).
  useEffect(() => { if (mounted && area && role !== area) setRole(area) }, [mounted, area, role, setRole])
  useEffect(() => { if (mounted && !area && path !== '/') navigate('/', { replace: true }) }, [mounted, area, path])

  if (!mounted) return <div className="grid min-h-dvh place-items-center bg-canvas"><div className="size-10 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" /></div>
  return <MotionConfig reducedMotion="user">
    {area ? <Workspace role={area}>
      <AnimatePresence mode="wait" initial={false}><div key={path.split('?')[0]}><Screen parts={parts} /></div></AnimatePresence>
    </Workspace> : <Welcome />}
    <Toaster position="bottom-center" offset={96} toastOptions={{ className: 'font-sans', style: { borderRadius: 14, border: '1px solid var(--color-ink-100)', boxShadow: 'var(--shadow-lift)' } }} />
  </MotionConfig>
}
