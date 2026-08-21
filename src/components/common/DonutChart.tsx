import React from 'react'

interface DonutSegment {
  label: string
  value: number
  color: string
  avatar?: string
}

interface DonutChartProps {
  segments: DonutSegment[]
  size?: number
  thickness?: number
  centerLabel?: string
  centerValue?: string
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const angleRad = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(angleRad), y: cy + r * Math.sin(angleRad) }
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  if (endAngle - startAngle >= 359.99) {
    // Full circle — draw two half arcs
    const mid = startAngle + 180
    const p1 = polarToCartesian(cx, cy, r, startAngle)
    const p2 = polarToCartesian(cx, cy, r, mid)
    return [
      'M', p1.x, p1.y,
      'A', r, r, 0, 1, 1, p2.x, p2.y,
      'A', r, r, 0, 1, 1, p1.x, p1.y,
    ].join(' ')
  }
  const start = polarToCartesian(cx, cy, r, endAngle)
  const end = polarToCartesian(cx, cy, r, startAngle)
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1'
  return [
    'M', start.x, start.y,
    'A', r, r, 0, largeArc, 0, end.x, end.y,
  ].join(' ')
}

export function DonutChart({ segments, size = 160, thickness = 20, centerLabel, centerValue }: DonutChartProps) {
  const total = segments.reduce((sum, s) => sum + s.value, 0)
  const cx = size / 2
  const cy = size / 2
  const r = (size - thickness) / 2

  let currentAngle = 0
  const arcs = segments.map((seg) => {
    const angle = total > 0 ? (seg.value / total) * 360 : 0
    const startAngle = currentAngle
    const endAngle = currentAngle + angle
    currentAngle = endAngle
    return { ...seg, startAngle, endAngle, percentage: total > 0 ? Math.round((seg.value / total) * 100) : 0 }
  })

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Background circle */}
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#2d2d3f" strokeWidth={thickness} />

          {/* Segments */}
          {arcs.map((arc, i) => {
            if (arc.value === 0) return null
            return (
              <path
                key={i}
                d={describeArc(cx, cy, r, arc.startAngle, arc.endAngle)}
                fill="none"
                stroke={arc.color}
                strokeWidth={thickness}
                strokeLinecap="round"
                className="transition-all duration-500"
              />
            )
          })}
        </svg>

        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {centerValue && (
            <span className="text-lg font-bold text-white">{centerValue}</span>
          )}
          {centerLabel && (
            <span className="text-[10px] text-surface-400">{centerLabel}</span>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex gap-4">
        {arcs.map((arc, i) => (
          <div key={i} className="flex items-center gap-1.5 text-xs">
            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: arc.color }} />
            <span className="text-surface-400">{arc.avatar} {arc.label}</span>
            <span className="font-medium text-white">{arc.value.toLocaleString()}</span>
            <span className="text-surface-500">({arc.percentage}%)</span>
          </div>
        ))}
      </div>
    </div>
  )
}
