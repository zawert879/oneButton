import { type PagePoint } from '../types'
import { numberOf } from './siqValue'

const MIN_RADIUS = 0.02
const MAX_RADIUS = 1

const isShare = (value: number | null): value is number => value !== null && value >= 0 && value <= 1

export function parseAnswerPoint(answer: string | undefined, deviation: string | null): PagePoint | null {
  const parts = (answer ?? '').split(',')
  if (parts.length !== 2 && parts.length !== 3) {
    return null
  }

  const [x, y] = parts.map(part => numberOf(part))
  if (!isShare(x) || !isShare(y)) {
    return null
  }

  return { x, y, radius: Math.min(MAX_RADIUS, Math.max(MIN_RADIUS, numberOf(deviation) ?? 0)) }
}
