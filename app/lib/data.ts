/**
 * Seeded mock dataset. Everything is generated from a fixed seed so the demo looks the same on every load,
 * and every screen derives its numbers from these records (no separately typed totals).
 */
import { DISTRICTS, type Localized } from '@/lib/maharashtra'
import { scorePatient, markersOf, type Occupation, type PainLevel, type SquatBand, type StiffBand, type MotionReadings, type ScoreResult, type Risk, type MarkerKey } from '@/lib/scoring'

export type Patient = {
  id: string; name: Localized; sex: 'F' | 'M'; age: number; phone: string
  village: Localized; district: string; occupation: Occupation
  heightCm: number; weightKg: number
  squatting: SquatBand; stiffness: StiffBand; injury: boolean; pain: PainLevel
  motion: MotionReadings
  /** ISO timestamp of the screening */ screenedAt: string
  synced: boolean; reviewed: boolean
  /** Flexion samples (degrees) from the captured motion run, used for the mini curve */ trace?: number[]
}
export type ReferralStatus = 'Pending' | 'In review' | 'Completed'
export type Referral = { id: string; patientId: string; createdAt: string; status: ReferralStatus; facilityDistrict: string; urgent: boolean; note: string }
export type Derived = ScoreResult & { markers: MarkerKey[]; status: PatientStatus }
export type PatientStatus = 'Saved Offline' | 'Needs review' | 'Reviewed' | 'Follow-up' | 'Routine'

/** Mulberry32 — small deterministic PRNG. */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const loc = (en: string, mr: string, hi = mr): Localized => ({ en, mr, hi })

const VILLAGES: Record<string, Localized[]> = {
  beed: [loc('Georai', 'गेवराई'), loc('Majalgaon', 'माजलगाव'), loc('Ashti', 'आष्टी')],
  kolhapur: [loc('Radhanagari', 'राधानगरी'), loc('Kagal', 'कागल')],
  gadchiroli: [loc('Etapalli', 'एटापल्ली'), loc('Aheri', 'अहेरी')],
  yavatmal: [loc('Pusad', 'पुसद'), loc('Wani', 'वणी')],
  solapur: [loc('Karmala', 'करमाळा', 'करमाला'), loc('Pandharpur', 'पंढरपूर', 'पंढरपुर')],
  latur: [loc('Nilanga', 'निलंगा'), loc('Ausa', 'औसा')],
  nanded: [loc('Kinwat', 'किनवट'), loc('Hadgaon', 'हदगाव', 'हदगांव')],
  jalna: [loc('Ambad', 'अंबड'), loc('Partur', 'परतूर', 'परतुर')],
  satara: [loc('Wai', 'वाई'), loc('Koregaon', 'कोरेगाव', 'कोरेगांव')],
  nashik: [loc('Niphad', 'निफाड'), loc('Sinnar', 'सिन्नर')],
  ahilyanagar: [loc('Sangamner', 'संगमनेर'), loc('Rahuri', 'राहुरी')],
  amravati: [loc('Achalpur', 'अचलपूर', 'अचलपुर'), loc('Daryapur', 'दर्यापूर', 'दर्यापुर')],
  parbhani: [loc('Gangakhed', 'गंगाखेड'), loc('Sailu', 'सेलू')],
  nandurbar: [loc('Navapur', 'नवापूर', 'नवापुर'), loc('Shahada', 'शहादा')],
  dharashiv: [loc('Tuljapur', 'तुळजापूर', 'तुलजापुर'), loc('Kalamb', 'कळंब', 'कलंब')],
}
const FIRST_F = [loc('Sunita', 'सुनीता'), loc('Lata', 'लता'), loc('Asha', 'आशा'), loc('Shobha', 'शोभा'), loc('Vandana', 'वंदना'), loc('Meena', 'मीना'), loc('Savita', 'सविता'), loc('Jyoti', 'ज्योती', 'ज्योति'), loc('Pushpa', 'पुष्पा'), loc('Usha', 'उषा'), loc('Sarika', 'सारिका'), loc('Anita', 'अनिता'), loc('Rani', 'राणी', 'रानी'), loc('Chhaya', 'छाया')]
const FIRST_M = [loc('Ramesh', 'रमेश'), loc('Suresh', 'सुरेश'), loc('Vitthal', 'विठ्ठल'), loc('Shankar', 'शंकर'), loc('Prakash', 'प्रकाश'), loc('Santosh', 'संतोष'), loc('Maruti', 'मारुती', 'मारुति'), loc('Tukaram', 'तुकाराम'), loc('Anil', 'अनिल'), loc('Vijay', 'विजय'), loc('Bhausaheb', 'भाऊसाहेब'), loc('Dnyaneshwar', 'ज्ञानेश्वर')]
const SURNAMES = [loc('Patil', 'पाटील', 'पाटिल'), loc('More', 'मोरे'), loc('Kale', 'काळे', 'काले'), loc('Pawar', 'पवार'), loc('Kamble', 'कांबळे', 'कांबले'), loc('Bhosale', 'भोसले'), loc('Chavan', 'चव्हाण'), loc('Wagh', 'वाघ'), loc('Mane', 'माने'), loc('Salunkhe', 'साळुंखे', 'सालुंखे'), loc('Atram', 'आत्राम'), loc('Valvi', 'वळवी', 'वलवी'), loc('Jagtap', 'जगताप'), loc('Sonawane', 'सोनवणे')]
const join = (a: Localized, b: Localized): Localized => ({ en: `${a.en} ${b.en}`, mr: `${a.mr} ${b.mr}`, hi: `${a.hi} ${b.hi}` })

const DAY = 86_400_000
/** Reference "now" for seeded dates: the start of today, so dates read as recent whenever the demo runs. */
export const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d }
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()
const daysAgo = (n: number, hour = 10, minute = 0) => { const d = new Date(today().getTime() - n * DAY); d.setHours(hour, minute, 0, 0); return d.toISOString() }

export type TraceInput = { flexion: number; extension: number; symmetry: number; smoothness: number }

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

/**
 * Flexion trace (degrees) for 5 knee bends, shaped by the patient's own readings:
 * - `flexion` sets the best peak and `extension` the floor the knee returns to;
 * - low `smoothness` adds a guarded mid-range "catch", uneven rep timing, pauses, tremor and incomplete returns;
 * - low `symmetry` makes alternate bends weaker; fatigue lowers later peaks more for stiffer knees.
 * Seeded, so a patient always shows the same curve.
 */
export function makeTrace(m: TraceInput, seed: number, samples = 120) {
  const r = rng(seed)
  const reps = 5
  const irr = clamp01((96 - m.smoothness) / 50) // 0 = fluid, 1 = very guarded
  const asym = clamp01((99 - m.symmetry) / 22)
  const fatigue = 0.008 + irr * 0.03
  const strongRep = Math.floor(r() * 2) * 2 // the rep that reaches the measured peak
  // per-rep timing, peak, floor, pause and noise phases
  const widths = Array.from({ length: reps }, () => 1 + (r() - 0.5) * 0.7 * irr)
  const total = widths.reduce((a, b) => a + b, 0)
  const repInfo = widths.map((w, k) => ({
    w: w / total,
    peak: k === strongRep ? m.flexion : m.flexion * (1 - fatigue * Math.abs(k - strongRep)) * (k % 2 ? 1 - 0.14 * asym : 1) * (1 - r() * 0.07 * irr),
    floor: m.extension + (k ? r() * irr * 9 : 0),
    pause: 0.04 + irr * 0.22 * r(),
    catchAt: 0.45 + r() * 0.2,
    ph1: r() * Math.PI * 2, ph2: r() * Math.PI * 2,
  }))
  const out: number[] = []
  for (let i = 0; i < samples; i++) {
    let x = i / (samples - 1)
    let k = 0
    while (k < reps - 1 && x > repInfo[k].w) { x -= repInfo[k].w; k++ }
    const rep = repInfo[k]
    const nextFloor = repInfo[Math.min(reps - 1, k + 1)].floor
    const u = clamp01(x / rep.w)
    // active part of the rep, then a rest at the floor (longer for guarded knees)
    const active = 1 - rep.pause
    const v = u < active ? u / active : 1
    let b = (1 - Math.cos(v * Math.PI * 2)) / 2
    // guarded "catch": the knee hesitates on the way up and down
    const h = 0.95 * irr
    const warp = (y: number) => (h * Math.sin(2 * Math.PI * (y - rep.catchAt + 0.5))) / (2 * Math.PI)
    b = clamp01(b + warp(b) - warp(0))
    const floor = v < 0.5 ? rep.floor : rep.floor + (nextFloor - rep.floor) * (v - 0.5) * 2
    const wobble = (Math.sin(u * 9 + rep.ph1) * 0.6 + Math.sin(u * 23 + rep.ph2) * 0.4) * irr * 5 * Math.sin(Math.PI * b)
    const jitter = (r() - 0.5) * (0.8 + irr * 3)
    out.push(Math.round((floor + b * (rep.peak - floor) + wobble + jitter) * 10) / 10)
  }
  return out
}

/** Stable seed from a patient id, so regenerated curves never change between visits. */
export const seedFromId = (id: string) => { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return h >>> 0 }

// The six original demo patients, now with one consistent set of measurements each.
const ORIGINAL: Omit<Patient, 'trace'>[] = [
  { id: 'p-sushila', name: loc('Sushila Jadhav', 'सुशीला जाधव'), sex: 'F', age: 62, phone: '+91 98765 43210', village: VILLAGES.beed[0], district: 'beed', occupation: 'farm-labourer', heightCm: 158, weightKg: 68, squatting: 'gt2h', stiffness: 'gt30', injury: false, pain: 'Severe', motion: { flexion: 98, extension: 4, symmetry: 79, smoothness: 64, gait: 71, videoAngle: 96, confidence: 94 }, screenedAt: hoursAgo(1.2), synced: false, reviewed: false },
  { id: 'p-ganesh', name: loc('Ganesh Shinde', 'गणेश शिंदे'), sex: 'M', age: 54, phone: '+91 94221 30817', village: VILLAGES.beed[1], district: 'beed', occupation: 'sugarcane-cutter', heightCm: 168, weightKg: 74, squatting: 'h1to2', stiffness: 'm15to30', injury: false, pain: 'Moderate', motion: { flexion: 109, extension: 3, symmetry: 84, smoothness: 72, gait: 82, videoAngle: 107, confidence: 95 }, screenedAt: daysAgo(1, 11, 5), synced: true, reviewed: false },
  { id: 'p-kavita', name: loc('Kavita Pawar', 'कविता पवार'), sex: 'F', age: 47, phone: '+91 97302 55164', village: VILLAGES.kolhapur[0], district: 'kolhapur', occupation: 'farmer', heightCm: 155, weightKg: 56, squatting: 'lt1h', stiffness: 'lt15', injury: false, pain: 'Mild', motion: { flexion: 126, extension: 2, symmetry: 95, smoothness: 90, gait: 94, videoAngle: 124, confidence: 96 }, screenedAt: daysAgo(2, 15, 20), synced: true, reviewed: false },
  { id: 'p-mangal', name: loc('Mangal Madavi', 'मंगल मडावी'), sex: 'F', age: 59, phone: '+91 88051 72930', village: VILLAGES.gadchiroli[0], district: 'gadchiroli', occupation: 'forest-gatherer', heightCm: 152, weightKg: 58, squatting: 'gt2h', stiffness: 'gt30', injury: true, pain: 'Severe', motion: { flexion: 101, extension: 5, symmetry: 80, smoothness: 66, gait: 74, videoAngle: 99, confidence: 92 }, screenedAt: daysAgo(1, 10, 15), synced: true, reviewed: false },
  { id: 'p-rekha', name: loc('Rekha Deshmukh', 'रेखा देशमुख'), sex: 'F', age: 39, phone: '+91 90110 48273', village: VILLAGES.yavatmal[0], district: 'yavatmal', occupation: 'farmer', heightCm: 160, weightKg: 63, squatting: 'h1to2', stiffness: 'm15to30', injury: false, pain: 'Moderate', motion: { flexion: 115, extension: 3, symmetry: 88, smoothness: 78, gait: 86, videoAngle: 113, confidence: 94 }, screenedAt: daysAgo(3, 12, 30), synced: true, reviewed: false },
  { id: 'p-dattatray', name: loc('Dattatray Gaikwad', 'दत्तात्रय गायकवाड'), sex: 'M', age: 66, phone: '+91 95791 26608', village: VILLAGES.solapur[0], district: 'solapur', occupation: 'farmer', heightCm: 165, weightKg: 76, squatting: 'gt2h', stiffness: 'gt30', injury: true, pain: 'Severe', motion: { flexion: 104, extension: 5, symmetry: 82, smoothness: 68, gait: 76, videoAngle: 102, confidence: 93 }, screenedAt: hoursAgo(2.6), synced: false, reviewed: false },
]

const PAINS: PainLevel[] = ['No pain', 'Mild', 'Moderate', 'Severe', 'Extreme']
const OCC: Occupation[] = ['farm-labourer', 'sugarcane-cutter', 'farmer', 'forest-gatherer', 'construction-worker', 'homemaker']

function generatePatients(count: number): Omit<Patient, 'trace'>[] {
  const r = rng(20261213)
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)]
  const districts = Object.keys(VILLAGES)
  return Array.from({ length: count }, (_, i) => {
    const sex: 'F' | 'M' = r() < 0.62 ? 'F' : 'M'
    const severity = r() ** 1.35 // latent severity drives correlated findings (skewed towards milder cases)
    const age = Math.round(38 + severity * 26 + r() * 8)
    const district = districts[i % districts.length]
    const heightCm = Math.round(sex === 'F' ? 148 + r() * 14 : 158 + r() * 16)
    const bmiTarget = 20.5 + severity * 7 + r() * 2
    const weightKg = Math.round(bmiTarget * (heightCm / 100) ** 2)
    const flexion = Math.round(136 - severity * 38 - r() * 6)
    const gait = Math.round(97 - severity * 26 - r() * 4)
    return {
      id: `p-${(i + 1).toString().padStart(3, '0')}`,
      name: join(sex === 'F' ? pick(FIRST_F) : pick(FIRST_M), pick(SURNAMES)),
      sex, age, phone: `+91 9${Math.floor(1000 + r() * 8999)} ${Math.floor(10000 + r() * 89999)}`,
      village: pick(VILLAGES[district]), district, occupation: pick(OCC), heightCm, weightKg,
      squatting: (severity > 0.6 ? 'gt2h' : severity > 0.3 ? 'h1to2' : 'lt1h') as SquatBand,
      stiffness: (severity + r() * 0.2 > 0.7 ? 'gt30' : severity > 0.35 ? 'm15to30' : 'lt15') as StiffBand,
      injury: r() < severity * 0.35,
      pain: PAINS[Math.min(4, Math.floor(severity * 4 + r() * 1.2))],
      motion: { flexion, extension: Math.round(1 + severity * 5), symmetry: Math.min(99, gait + Math.round(r() * 8)), smoothness: Math.round(94 - severity * 34), gait, videoAngle: flexion - Math.round(1 + r() * 3), confidence: Math.round(90 + r() * 8) },
      screenedAt: daysAgo(1 + Math.floor(r() ** 1.6 * 45), 9 + Math.floor(r() * 8), Math.floor(r() * 60)),
      synced: true, reviewed: r() < 0.25,
    }
  })
}

export function seedPatients(): Patient[] {
  return [...ORIGINAL, ...generatePatients(34)].map((p, i) => ({ ...p, trace: makeTrace(p.motion, seedFromId(p.id)) }))
}

export function derive(p: Patient): Derived {
  const input = { age: p.age, heightCm: p.heightCm, weightKg: p.weightKg, occupation: p.occupation, squatting: p.squatting, stiffness: p.stiffness, injury: p.injury, pain: p.pain, motion: p.motion }
  const s = scorePatient(input)
  const status: PatientStatus = !p.synced ? 'Saved Offline' : s.risk === 'High' ? (p.reviewed ? 'Reviewed' : 'Needs review') : s.risk === 'Moderate' ? 'Follow-up' : 'Routine'
  return { ...s, markers: markersOf(input), status }
}

export function seedReferrals(patients: Patient[]): Referral[] {
  const high = patients.filter((p) => derive(p).risk === 'High').sort((a, b) => b.screenedAt.localeCompare(a.screenedAt))
  const statuses: ReferralStatus[] = ['Pending', 'In review', 'Completed', 'In review', 'Pending', 'Completed']
  return high.slice(1, 9).map((p, i) => ({
    id: `r-${(i + 1).toString().padStart(3, '0')}`, patientId: p.id,
    createdAt: new Date(new Date(p.screenedAt).getTime() + DAY * 0.2).toISOString(),
    status: statuses[i % statuses.length], facilityDistrict: p.district, urgent: derive(p).score >= 85, note: '',
  }))
}

/* ---------- Region-level aggregates (doctor portal) ---------- */
export type RiskCounts = { screened: number; high: number; moderate: number; low: number }
export const sumCounts = (rows: RiskCounts[]): RiskCounts => rows.reduce((a, d) => ({ screened: a.screened + d.screened, high: a.high + d.high, moderate: a.moderate + d.moderate, low: a.low + d.low }), { screened: 0, high: 0, moderate: 0, low: 0 })

/** Region totals = sum of the 36 districts + screenings recorded in this session. */
export function regionTotals(sessionPatients: Patient[] = [], districtId = 'all'): RiskCounts {
  const base = sumCounts(DISTRICTS.filter((d) => districtId === 'all' || d.id === districtId))
  const extra = sessionPatients.filter((p) => districtId === 'all' || p.district === districtId)
  for (const p of extra) { const r = derive(p).risk; base.screened++; if (r === 'High') base.high++; else if (r === 'Moderate') base.moderate++; else base.low++ }
  return base
}

/**
 * Weekly screening counts for the last 52 weeks. The 52 values sum exactly to `total`, so any period view
 * (4, 13 or 52 weeks) is a consistent slice of the region totals.
 */
export function weeklySeries(total: number, seed = 7): number[] {
  const r = rng(seed)
  const raw = Array.from({ length: 52 }, (_, i) => (0.55 + (i / 51) * 0.9) * (1 + 0.18 * Math.sin(i / 3.2)) * (0.85 + r() * 0.3))
  const sum = raw.reduce((a, b) => a + b, 0)
  const scaled = raw.map((v) => Math.floor((v / sum) * total))
  let rest = total - scaled.reduce((a, b) => a + b, 0)
  for (let i = scaled.length - 1; rest > 0; i = (i - 1 + scaled.length) % scaled.length, rest--) scaled[i]++
  return scaled
}

export const RISK_ORDER: Risk[] = ['High', 'Moderate', 'Low']
