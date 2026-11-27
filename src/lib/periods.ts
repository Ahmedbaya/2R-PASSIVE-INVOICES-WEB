import type { Dictionary } from '../i18n/translations'

export type PresetKey = 'thisMonth' | 'lastMonth' | 'thisQuarter' | 'thisYear' | 'all'

export const PRESETS: { key: PresetKey; label: keyof Dictionary }[] = [
  { key: 'thisMonth', label: 'presetThisMonth' },
  { key: 'lastMonth', label: 'presetLastMonth' },
  { key: 'thisQuarter', label: 'presetThisQuarter' },
  { key: 'thisYear', label: 'presetThisYear' },
  { key: 'all', label: 'presetAll' }
]

const pad = (n: number): string => String(n).padStart(2, '0')
const iso = (y: number, m: number, d: number): string => `${y}-${pad(m)}-${pad(d)}`
const lastDay = (y: number, m: number): number => new Date(y, m, 0).getDate()

export function presetRange(key: PresetKey): [string, string] {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth() + 1
  switch (key) {
    case 'thisMonth':
      return [iso(y, m, 1), iso(y, m, lastDay(y, m))]
    case 'lastMonth': {
      const py = m === 1 ? y - 1 : y
      const pm = m === 1 ? 12 : m - 1
      return [iso(py, pm, 1), iso(py, pm, lastDay(py, pm))]
    }
    case 'thisQuarter': {
      const qs = Math.floor((m - 1) / 3) * 3 + 1
      return [iso(y, qs, 1), iso(y, qs + 2, lastDay(y, qs + 2))]
    }
    case 'thisYear':
      return [iso(y, 1, 1), iso(y, 12, 31)]
    default:
      return ['', '']
  }
}