import type {Point} from './protocol.ts'

export function normalizeAngle(angle: number) {
  const wrapped = ((angle + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI
  return wrapped === -Math.PI && angle > 0 ? Math.PI : wrapped
}
export function pointerAngle(target: Point, head: Point) {
  return Math.hypot(target.x - head.x, target.y - head.y) < 0.001 ? null : Math.atan2(target.y - head.y, target.x - head.x)
}
export function turnAngle(angle: number, direction: number, seconds: number) {
  return normalizeAngle(angle + direction * 3 * Math.max(0, Math.min(seconds, 0.1)))
}
