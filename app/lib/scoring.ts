/**
 * Mock OA risk scoring used by the prototype. It is deterministic and transparent so every number on screen
 * (score, band, contributor bars, "why flagged") is derived from the same inputs. NOT a validated clinical model.
 */
export type Risk = 'Low' | 'Moderate' | 'High'
export type PainLevel = 'No pain' | 'Mild' | 'Moderate' | 'Severe' | 'Extreme'
export type SquatBand = 'lt1h' | 'h1to2' | 'gt2h'
export type StiffBand = 'lt15' | 'm15to30' | 'gt30'
export type Occupation = 'farm-labourer' | 'sugarcane-cutter' | 'farmer' | 'forest-gatherer' | 'construction-worker' | 'homemaker'

export type MotionReadings = {
  /** Peak knee flexion, degrees (IMU) */ flexion: number
  /** Extension lag, degrees (IMU) */ extension: number
  /** Left/right symmetry from the IMU, % */ symmetry: number
  /** Movement smoothness score, 0–100 */ smoothness: number
  /** Gait symmetry from camera pose, % */ gait: number
  /** Knee flexion angle from camera pose, degrees */ videoAngle: number
  /** Pose-estimation confidence, % */ confidence: number
}

export type ScoreInput = {
  age: number; heightCm: number; weightKg: number; occupation: Occupation
  squatting: SquatBand; stiffness: StiffBand; injury: boolean; pain: PainLevel; motion: MotionReadings
}

export type ContributorKey = 'factorPain' | 'factorROM' | 'factorGait' | 'factorOccupational' | 'factorPersonal'
export type Contributor = { key: ContributorKey; points: number; max: number }
export type ScoreResult = { score: number; risk: Risk; contributors: Contributor[]; bmi: number }

export const RISK_THRESHOLDS = { moderate: 40, high: 70 } as const
export const PAIN_LEVELS: PainLevel[] = ['No pain', 'Mild', 'Moderate', 'Severe', 'Extreme']
export const OCCUPATIONS: Occupation[] = ['farm-labourer', 'sugarcane-cutter', 'farmer', 'forest-gatherer', 'construction-worker', 'homemaker']

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const OCC_LOAD: Record<Occupation, number> = { 'farm-labourer': 8, 'sugarcane-cutter': 10, 'construction-worker': 8, farmer: 6, 'forest-gatherer': 6, homemaker: 4 }
const SQUAT_PTS: Record<SquatBand, number> = { lt1h: 0, h1to2: 4, gt2h: 8 }
const STIFF_PTS: Record<StiffBand, number> = { lt15: 0, m15to30: 4, gt30: 8 }
const PAIN_PTS: Record<PainLevel, number> = { 'No pain': 0, Mild: 4, Moderate: 9, Severe: 14, Extreme: 18 }

export const bmiOf = (heightCm: number, weightKg: number) => {
  const m = heightCm / 100
  return m > 0 && weightKg > 0 ? Math.round((weightKg / (m * m)) * 10) / 10 : 0
}
export const riskOf = (score: number): Risk => score >= RISK_THRESHOLDS.high ? 'High' : score >= RISK_THRESHOLDS.moderate ? 'Moderate' : 'Low'

export function scorePatient(i: ScoreInput): ScoreResult {
  const bmi = bmiOf(i.heightCm, i.weightKg)
  const pain = PAIN_PTS[i.pain] + STIFF_PTS[i.stiffness]
  const rom = clamp((135 - i.motion.flexion) * 0.45, 0, 15) + clamp(i.motion.extension * 0.8, 0, 5)
  const gait = clamp((100 - (i.motion.gait + i.motion.symmetry) / 2) * 0.4, 0, 10)
  const occ = OCC_LOAD[i.occupation] + SQUAT_PTS[i.squatting]
  const personal = clamp((i.age - 40) * 0.6, 0, 15) + clamp((bmi - 23) * 1.6, 0, 10) + (i.injury ? 6 : 0)
  const contributors: Contributor[] = [
    { key: 'factorPain', points: pain, max: 26 },
    { key: 'factorROM', points: rom, max: 20 },
    { key: 'factorGait', points: gait, max: 10 },
    { key: 'factorOccupational', points: occ, max: 18 },
    { key: 'factorPersonal', points: personal, max: 31 },
  ].map((c) => ({ ...c, points: Math.round(c.points) })) as Contributor[]
  const score = clamp(Math.round(pain + rom + gait + occ + personal), 0, 100)
  return { score, risk: riskOf(score), contributors, bmi }
}

/** Marker rules shown on reports; derived from the same inputs as the score. */
export type MarkerKey = 'reducedFlexion' | 'mildGait' | 'morningStiffness' | 'squattingExposure' | 'priorInjury' | 'highBmi'
export function markersOf(i: ScoreInput): MarkerKey[] {
  const out: MarkerKey[] = []
  if (i.motion.flexion < 115) out.push('reducedFlexion')
  if (i.motion.gait < 85) out.push('mildGait')
  if (i.stiffness === 'gt30') out.push('morningStiffness')
  if (i.squatting === 'gt2h') out.push('squattingExposure')
  if (i.injury) out.push('priorInjury')
  if (bmiOf(i.heightCm, i.weightKg) >= 25) out.push('highBmi')
  return out
}
