'use client'

/**
 * Stylised lateral view of a knee joint (patient facing left). The tibia/fibula group rotates around the joint
 * pivot by the flexion angle, the patella glides along the trochlea, and tendons follow. Three view modes:
 * anatomy, sensor (IMU pods + angle arc) and load (heat over the joint, coloured by risk).
 */
import { useId } from 'react'
import { useReducedMotion } from 'motion/react'
import type { Risk } from '@/lib/scoring'

export type KneeMode = 'anatomy' | 'sensor' | 'load'
const PIVOT = { x: 200, y: 262 }
const rad = (d: number) => (d * Math.PI) / 180
/** Rotate a point around the pivot counter-clockwise on screen (posterior swing) by `deg`. */
const swing = (x: number, y: number, deg: number) => {
  const a = rad(-deg); const dx = x - PIVOT.x; const dy = y - PIVOT.y
  return { x: PIVOT.x + dx * Math.cos(a) - dy * Math.sin(a), y: PIVOT.y + dx * Math.sin(a) + dy * Math.cos(a) }
}

export function Knee({ angle, mode = 'anatomy', risk = 'Moderate', zoom = 1, showHotspot = true, className, label }: { angle: number; mode?: KneeMode; risk?: Risk; zoom?: number; showHotspot?: boolean; className?: string; label?: string }) {
  const id = useId().replace(/:/g, '')
  const reduce = useReducedMotion()
  const a = Math.max(0, Math.min(150, angle))
  const pat = swing(130, 236, a * 0.45)
  const tub = swing(168, 352, a)
  const aclTib = swing(192, 298, a)
  const heat = risk === 'High' ? 'var(--color-high-500)' : risk === 'Moderate' ? 'var(--color-moderate-500)' : 'var(--color-low-500)'
  const r = 92
  const arcEnd = { x: PIVOT.x + r * Math.sin(rad(a)), y: PIVOT.y + r * Math.cos(rad(a)) }
  const mid = { x: PIVOT.x + (r + 26) * Math.sin(rad(a / 2)), y: PIVOT.y + (r + 26) * Math.cos(rad(a / 2)) }

  return <svg viewBox="0 0 400 520" className={className} role="img" aria-label={label ?? `Knee flexion ${Math.round(a)} degrees`}>
    <defs>
      <linearGradient id={`bone-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fbf7f1" /><stop offset="0.55" stopColor="#efe5d7" /><stop offset="1" stopColor="#d8c8b2" /></linearGradient>
      <linearGradient id={`boneShade-${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset="0.75" stopColor="#7a6650" stopOpacity="0" /><stop offset="1" stopColor="#7a6650" stopOpacity="0.22" /></linearGradient>
      <linearGradient id={`cart-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9eff3" /><stop offset="1" stopColor="#a9d7df" /></linearGradient>
      <radialGradient id={`heat-${id}`}><stop offset="0" stopColor={heat} stopOpacity="0.75" /><stop offset="0.5" stopColor={heat} stopOpacity="0.28" /><stop offset="1" stopColor={heat} stopOpacity="0" /></radialGradient>
      <linearGradient id={`skin-${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f2733d" stopOpacity="0.07" /><stop offset="1" stopColor="#f2733d" stopOpacity="0.02" /></linearGradient>
      <filter id={`glow-${id}`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      <linearGradient id={`fadeG-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.14" stopColor="#fff" stopOpacity="1" /><stop offset="0.84" stopColor="#fff" stopOpacity="1" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      <mask id={`fade-${id}`} maskUnits="userSpaceOnUse" x="-100" y="0" width="600" height="520"><rect x="-100" y="0" width="600" height="520" fill={`url(#fadeG-${id})`} /></mask>
      <filter id={`soft-${id}`} x="-60%" y="-30%" width="220%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#0e2a30" floodOpacity="0.12" /></filter>
    </defs>

    <g mask={`url(#fade-${id})`}><g style={{ transform: `scale(${zoom})`, transformOrigin: '200px 262px', transformBox: 'view-box', transition: reduce ? 'none' : 'transform 500ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
      {/* soft-tissue silhouette */}
      <path d="M118 0 L282 0 C286 90 292 170 296 230 C300 270 286 300 262 312 L138 312 C112 300 98 268 104 228 C110 170 114 90 118 0Z" fill={`url(#skin-${id})`} stroke="#f2733d" strokeOpacity="0.12" />
      <g transform={`rotate(${-a} ${PIVOT.x} ${PIVOT.y})`}>
        <path d="M132 300 L268 300 C274 340 262 380 258 430 L252 520 L150 520 L144 430 C140 380 126 340 132 300Z" fill={`url(#skin-${id})`} stroke="#f2733d" strokeOpacity="0.12" />
      </g>

      {/* quadriceps tendon */}
      <path d={`M176 150 Q ${pat.x - 18} ${pat.y - 60} ${pat.x} ${pat.y - 22}`} fill="none" stroke="#e8b9a4" strokeWidth="9" strokeLinecap="round" opacity="0.9" />

      {/* tibia + fibula group */}
      <g transform={`rotate(${-a} ${PIVOT.x} ${PIVOT.y})`} filter={`url(#soft-${id})`}>
        <path d="M252 350 C258 352 262 356 262 362 L256 520 L246 520 L244 362 C244 356 248 351 252 350Z" fill={`url(#bone-${id})`} stroke="#cdbba3" strokeWidth="1" />
        <path d="M138 300 C150 292 176 294 200 296 C224 294 250 292 262 300 C268 312 260 330 246 342 C236 352 232 380 230 420 L226 520 L180 520 L176 420 C172 380 166 352 156 342 C142 330 132 312 138 300Z" fill={`url(#bone-${id})`} stroke="#cdbba3" strokeWidth="1" />
        <path d="M138 300 C150 292 176 294 200 296 C224 294 250 292 262 300 C268 312 260 330 246 342 C236 352 232 380 230 420 L226 520 L180 520 L176 420 C172 380 166 352 156 342 C142 330 132 312 138 300Z" fill={`url(#boneShade-${id})`} />
        {/* menisci */}
        <path d="M142 298 C160 288 186 290 198 293 L198 299 C182 297 160 297 142 302Z" fill={`url(#cart-${id})`} />
        <path d="M204 293 C222 290 246 288 258 298 L258 302 C244 298 222 297 204 299Z" fill={`url(#cart-${id})`} />
        {mode === 'sensor' && <g>
          <rect x="176" y="404" width="48" height="28" rx="9" fill="#0e2a30" />
          <rect x="182" y="410" width="22" height="16" rx="4" fill="#087f83" />
          <circle cx="214" cy="418" r="3.5" fill="#63c2bd"><animate attributeName="opacity" values="1;0.2;1" dur="1.2s" repeatCount="indefinite" /></circle>
          <rect x="170" y="412" width="6" height="12" rx="2" fill="#33474c" /><rect x="224" y="412" width="6" height="12" rx="2" fill="#33474c" />
        </g>}
      </g>

      {/* femur */}
      <g filter={`url(#soft-${id})`}>
        <path d="M168 0 L232 0 C236 80 238 150 250 195 C262 225 268 250 256 272 C246 290 222 292 206 282 C198 278 190 280 182 284 C162 294 140 286 134 266 C128 244 142 222 152 196 C162 150 166 80 168 0Z" fill={`url(#bone-${id})`} stroke="#cdbba3" strokeWidth="1" />
        <path d="M168 0 L232 0 C236 80 238 150 250 195 C262 225 268 250 256 272 C246 290 222 292 206 282 C198 278 190 280 182 284 C162 294 140 286 134 266 C128 244 142 222 152 196 C162 150 166 80 168 0Z" fill={`url(#boneShade-${id})`} />
        <path d="M140 270 C150 288 172 290 184 282 M206 282 C222 291 246 288 256 270" fill="none" stroke={`url(#cart-${id})`} strokeWidth="6" strokeLinecap="round" />
        <path d="M186 150 C190 200 200 240 206 262" fill="none" stroke="#d8c8b2" strokeWidth="1.5" opacity="0.6" />
      </g>
      {mode === 'sensor' && <g>
        <rect x="176" y="104" width="48" height="28" rx="9" fill="#0e2a30" />
        <rect x="182" y="110" width="22" height="16" rx="4" fill="#087f83" />
        <circle cx="214" cy="118" r="3.5" fill="#63c2bd"><animate attributeName="opacity" values="1;0.2;1" dur="1.2s" begin="0.3s" repeatCount="indefinite" /></circle>
        <rect x="170" y="112" width="6" height="12" rx="2" fill="#33474c" /><rect x="224" y="112" width="6" height="12" rx="2" fill="#33474c" />
      </g>}

      {/* ACL — the highlighted structure */}
      <line x1="206" y1="266" x2={aclTib.x} y2={aclTib.y} stroke="#f2733d" strokeWidth="7" strokeLinecap="round" filter={`url(#glow-${id})`} opacity={mode === 'load' ? 0.5 : 0.95} />

      {/* patella + patellar tendon */}
      <path d={`M${pat.x} ${pat.y + 22} L ${tub.x} ${tub.y}`} stroke="#e8b9a4" strokeWidth="9" strokeLinecap="round" />
      <ellipse cx={pat.x} cy={pat.y} rx="15" ry="25" transform={`rotate(${12 - a * 0.45} ${pat.x} ${pat.y})`} fill={`url(#bone-${id})`} stroke="#cdbba3" />

      {mode === 'load' && <circle cx="200" cy="286" r="78" fill={`url(#heat-${id})`}><animate attributeName="r" values="70;84;70" dur="2.6s" repeatCount="indefinite" /></circle>}

      {mode === 'sensor' && <g>
        <line x1={PIVOT.x} y1={PIVOT.y} x2={PIVOT.x} y2={PIVOT.y + r + 10} stroke="#0e2a30" strokeOpacity="0.25" strokeDasharray="4 5" />
        <path d={`M ${PIVOT.x} ${PIVOT.y + r} A ${r} ${r} 0 ${a > 180 ? 1 : 0} 0 ${arcEnd.x} ${arcEnd.y}`} fill="none" stroke="#087f83" strokeWidth="3" strokeLinecap="round" />
        <g transform={`translate(${mid.x} ${mid.y})`}><rect x="-26" y="-14" width="52" height="28" rx="14" fill="#fff" stroke="#cdeeec" /><text textAnchor="middle" dy="5" fontSize="15" fontWeight="600" fill="#0a666b" style={{ fontVariantNumeric: 'tabular-nums' }}>{Math.round(a)}°</text></g>
      </g>}

      {showHotspot && mode !== 'sensor' && <g>
        <circle cx="200" cy="281" r="14" fill="none" stroke="#fff" strokeWidth="2.5" />
        <circle cx="200" cy="281" r="14" fill="#f2733d" opacity="0.35"><animate attributeName="r" values="12;26" dur="2s" repeatCount="indefinite" /><animate attributeName="opacity" values="0.5;0" dur="2s" repeatCount="indefinite" /></circle>
        <circle cx="200" cy="281" r="4" fill="#fff" />
      </g>}
    </g></g>
  </svg>
}
