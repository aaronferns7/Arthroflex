'use client'

import { useMemo } from 'react'
import { useStore } from '@/lib/store'
import { derive, type Derived, type Patient } from '@/lib/data'

export type Row = { p: Patient; d: Derived }

/** Patients with their derived score/risk/status, newest first. */
export function useRows(): Row[] {
  const patients = useStore((s) => s.patients)
  return useMemo(() => patients.map((p) => ({ p, d: derive(p) })).sort((a, b) => b.p.screenedAt.localeCompare(a.p.screenedAt)), [patients])
}

/** Searchable text across all three scripts, so a query typed in any script matches. */
export const searchable = (p: Patient, districtNames: string) => `${p.name.en} ${p.name.hi} ${p.name.mr} ${p.village.en} ${p.village.hi} ${p.village.mr} ${districtNames} ${p.id}`.toLowerCase()
