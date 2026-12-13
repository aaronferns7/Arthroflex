'use client'

/**
 * Simulated ESP32 + MPU6050 knee IMU. Produces a 100 Hz flexion-angle stream for a 10-second, 5-bend capture,
 * plus derived live metrics. Rendering throttles to animation frames; the sample clock is time-based.
 */
import { useEffect, useRef, useState } from 'react'
import { rng } from '@/lib/data'
import type { MotionReadings } from '@/lib/scoring'

export const IMU_RATE_HZ = 100
export const CAPTURE_SECONDS = 10
export const BENDS = 5

export type ImuProfile = { peak: number; extension: number; asymmetry: number; tremor: number }
export type ImuFrame = { t: number; angle: number; gyro: number; accel: [number, number, number] }

/** Patient-like profile for the simulation, derived from age/pain so different patients move differently. */
export function profileFor(age: number, painIndex: number, seed = 1): ImuProfile {
  const r = rng(seed)
  const peak = Math.round(138 - Math.max(0, age - 40) * 0.55 - painIndex * 5 - r() * 6)
  return { peak: Math.max(85, peak), extension: Math.round(1 + painIndex * 0.9 + r() * 1.5), asymmetry: 3 + painIndex * 3.5 + r() * 3, tremor: 0.6 + painIndex * 0.45 }
}

const angleAt = (t: number, p: ImuProfile, noise: () => number) => {
  const period = CAPTURE_SECONDS / BENDS
  const phase = ((t % period) / period) * Math.PI * 2
  const rep = Math.floor(t / period)
  const fatigue = 1 - rep * 0.012
  const bend = (1 - Math.cos(phase)) / 2
  return p.extension + bend * (p.peak * fatigue - p.extension) + (noise() - 0.5) * p.tremor * 2
}

export function useImuCapture(profile: ImuProfile, opts: { running: boolean; onComplete: (r: MotionReadings, trace: number[]) => void; seed?: number }) {
  const [angle, setAngle] = useState(profile.extension + 8)
  const [elapsed, setElapsed] = useState(0)
  const [samples, setSamples] = useState<number[]>([])
  const [frame, setFrame] = useState<ImuFrame>({ t: 0, angle: 0, gyro: 0, accel: [0, 0, 9.81] })
  const startRef = useRef(0)
  const bufRef = useRef<number[]>([])
  const doneRef = useRef(opts.onComplete)
  doneRef.current = opts.onComplete

  useEffect(() => {
    let raf = 0
    const noise = rng(opts.seed ?? 42)
    if (!opts.running) {
      // idle: a slow, small "breathing" movement so the knee never looks frozen
      const t0 = performance.now()
      const idle = (now: number) => { const t = (now - t0) / 1000; setAngle(profile.extension + 10 + Math.sin(t * 0.9) * 6); raf = requestAnimationFrame(idle) }
      raf = requestAnimationFrame(idle)
      return () => cancelAnimationFrame(raf)
    }
    startRef.current = performance.now(); bufRef.current = []; setSamples([])
    let lastSample = 0; let prev = profile.extension
    const tick = (now: number) => {
      const t = Math.min(CAPTURE_SECONDS, (now - startRef.current) / 1000)
      // emit every sample due since the last frame (100 Hz clock)
      while (lastSample <= t * IMU_RATE_HZ) { bufRef.current.push(angleAt(lastSample / IMU_RATE_HZ, profile, noise)); lastSample++ }
      const a = bufRef.current[bufRef.current.length - 1] ?? profile.extension
      const gyro = (a - prev) * 60; prev = a
      const rad = (a * Math.PI) / 180
      setAngle(a); setElapsed(t); setSamples(bufRef.current.slice(-400))
      setFrame({ t, angle: a, gyro, accel: [Number((9.81 * Math.sin(rad)).toFixed(2)), Number((0.3 * Math.sin(t * 3)).toFixed(2)), Number((9.81 * Math.cos(rad)).toFixed(2))] })
      if (t >= CAPTURE_SECONDS) { doneRef.current(summarise(bufRef.current, profile, noise), downsample(bufRef.current, 120)); return }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [opts.running, profile, opts.seed])

  const period = CAPTURE_SECONDS / BENDS
  return { angle, elapsed, samples, frame, reps: Math.min(BENDS, Math.floor((elapsed + period * 0.5) / period)), progress: elapsed / CAPTURE_SECONDS }
}

function downsample(buf: number[], n: number) { if (buf.length <= n) return buf.map((v) => Math.round(v * 10) / 10); return Array.from({ length: n }, (_, i) => Math.round(buf[Math.floor((i / n) * buf.length)] * 10) / 10) }

function summarise(buf: number[], p: ImuProfile, noise: () => number): MotionReadings {
  const max = Math.max(...buf); const min = Math.min(...buf)
  let jerk = 0; for (let i = 2; i < buf.length; i++) jerk += Math.abs(buf[i] - 2 * buf[i - 1] + buf[i - 2])
  const smoothness = Math.round(Math.max(40, Math.min(98, 100 - (jerk / buf.length) * 9)))
  const symmetry = Math.round(100 - p.asymmetry)
  const gait = Math.round(100 - p.asymmetry * 1.15 - noise() * 2)
  return { flexion: Math.round(max), extension: Math.max(0, Math.round(min)), symmetry, smoothness, gait, videoAngle: Math.round(max - 1 - noise() * 2), confidence: Math.round(91 + noise() * 7) }
}
