'use client'

/**
 * Frontend "backend": one persisted store for patients, referrals, sync state and the in-progress screening.
 * Persisted to localStorage so the demo survives a refresh; Settings → "Restore demo data" resets it.
 */
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { makeTrace, seedFromId, seedPatients, seedReferrals, type Patient, type Referral, type ReferralStatus } from '@/lib/data'
import type { MotionReadings, Occupation, PainLevel, SquatBand, StiffBand } from '@/lib/scoring'

export type Role = 'field' | 'doctor'
export type Draft = {
  patientId: string | null
  name: string; age: string; sex: 'F' | 'M'; phone: string; village: string; district: string; heightCm: string; weightKg: string
  occupation: Occupation; squatting: SquatBand; stiffness: StiffBand; injury: boolean; pain: PainLevel
  motion: MotionReadings | null; trace: number[]
}
export const emptyDraft = (): Draft => ({
  patientId: null, name: '', age: '', sex: 'F', phone: '', village: '', district: 'beed', heightCm: '', weightKg: '',
  occupation: 'farm-labourer', squatting: 'h1to2', stiffness: 'm15to30', injury: false, pain: 'Moderate', motion: null, trace: [],
})

export type Notice = { id: string; kind: 'referral' | 'sync' | 'screening'; patientId?: string; at: string; read: boolean }

type State = {
  role: Role | null
  patients: Patient[]
  referrals: Referral[]
  lastSyncAt: string
  syncedToday: number
  online: boolean
  draft: Draft
  step: number
  notices: Notice[]
  voicePrompts: boolean
  setRole: (role: Role | null) => void
  setOnline: (online: boolean) => void
  updateDraft: (patch: Partial<Draft>) => void
  setStep: (step: number) => void
  resetScreening: () => void
  loadPatientIntoDraft: (id: string) => void
  savePatient: (p: Patient) => void
  markReviewed: (id: string, reviewed?: boolean) => void
  syncOne: (id: string) => void
  finishSync: () => void
  addReferral: (r: Omit<Referral, 'id' | 'createdAt'>) => Referral
  setReferralStatus: (id: string, status: ReferralStatus) => void
  removeReferral: (id: string) => void
  restoreReferral: (r: Referral) => void
  markNoticesRead: () => void
  setVoicePrompts: (v: boolean) => void
  resetDemo: () => void
}

const initialData = () => {
  const patients = seedPatients()
  const now = new Date()
  const lastSync = new Date(now.getTime() - 2.5 * 3600_000)
  return {
    patients,
    referrals: seedReferrals(patients),
    lastSyncAt: lastSync.toISOString(),
    syncedToday: 9,
    notices: [] as Notice[],
  }
}

export const useStore = create<State>()(persist((set, get) => ({
  role: null,
  online: true,
  draft: emptyDraft(),
  step: 0,
  voicePrompts: true,
  ...initialData(),
  setRole: (role) => set({ role }),
  setOnline: (online) => set({ online }),
  updateDraft: (patch) => set((s) => ({ draft: { ...s.draft, ...patch } })),
  setStep: (step) => set({ step }),
  resetScreening: () => set({ draft: emptyDraft(), step: 0 }),
  loadPatientIntoDraft: (id) => {
    const p = get().patients.find((x) => x.id === id); if (!p) return
    set((s) => ({ draft: { ...s.draft, patientId: p.id, name: p.name.en, age: String(p.age), sex: p.sex, phone: p.phone, village: p.village.en, district: p.district, heightCm: String(p.heightCm), weightKg: String(p.weightKg), occupation: p.occupation, squatting: p.squatting, stiffness: p.stiffness, injury: p.injury, pain: p.pain } }))
  },
  savePatient: (p) => set((s) => {
    const exists = s.patients.some((x) => x.id === p.id)
    const notice: Notice = { id: `n-${Date.now()}`, kind: 'screening', patientId: p.id, at: new Date().toISOString(), read: false }
    return { patients: exists ? s.patients.map((x) => x.id === p.id ? p : x) : [p, ...s.patients], notices: [notice, ...s.notices].slice(0, 20) }
  }),
  markReviewed: (id, reviewed = true) => set((s) => ({ patients: s.patients.map((p) => p.id === id ? { ...p, reviewed } : p) })),
  syncOne: (id) => set((s) => ({ patients: s.patients.map((p) => p.id === id ? { ...p, synced: true } : p), syncedToday: s.syncedToday + 1 })),
  finishSync: () => set((s) => ({ lastSyncAt: new Date().toISOString(), notices: [{ id: `n-${Date.now()}`, kind: 'sync' as const, at: new Date().toISOString(), read: false }, ...s.notices].slice(0, 20) })),
  addReferral: (r) => {
    const referral: Referral = { ...r, id: `r-${Date.now().toString(36)}`, createdAt: new Date().toISOString() }
    set((s) => ({ referrals: [referral, ...s.referrals.filter((x) => x.patientId !== r.patientId || x.status === 'Completed')], notices: [{ id: `n-${Date.now()}`, kind: 'referral' as const, patientId: r.patientId, at: referral.createdAt, read: false }, ...s.notices].slice(0, 20) }))
    return referral
  },
  setReferralStatus: (id, status) => set((s) => ({ referrals: s.referrals.map((r) => r.id === id ? { ...r, status } : r) })),
  removeReferral: (id) => set((s) => ({ referrals: s.referrals.filter((r) => r.id !== id) })),
  restoreReferral: (r) => set((s) => ({ referrals: [r, ...s.referrals] })),
  markNoticesRead: () => set((s) => ({ notices: s.notices.map((n) => ({ ...n, read: true })) })),
  setVoicePrompts: (voicePrompts) => set({ voicePrompts }),
  resetDemo: () => set({ ...initialData(), draft: emptyDraft(), step: 0, online: true }),
}), {
  name: 'arthroflex-demo-v2',
  storage: createJSONStorage(() => localStorage),
  // v1: flexion curves are now generated from each patient's own readings; rebuild curves saved by older versions
  version: 1,
  migrate: (persisted, from) => {
    const s = persisted as Partial<State>
    if (from < 1 && s.patients) s.patients = s.patients.map((p) => ({ ...p, trace: makeTrace(p.motion, seedFromId(p.id)) }))
    return s as State
  },
  partialize: (s) => ({ role: s.role, patients: s.patients, referrals: s.referrals, lastSyncAt: s.lastSyncAt, syncedToday: s.syncedToday, notices: s.notices, voicePrompts: s.voicePrompts, draft: s.draft, step: s.step, online: s.online }),
}))
