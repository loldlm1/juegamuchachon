import type {Running, Point} from './protocol.ts'

// Interpolate geometry only, one snapshot behind. Scores, food and clock remain authoritative.
export function interpolate(previous: Running, current: Running, progress: number, release?: string): Running {
  // A stale same-life pair must not replay its full old pose when snapshots resume.
  // Saved releases retain their presentation; the compatible patch opts in explicitly.
  if ((release === '0.5.1' || release === '0.5.2') && current.elapsed_ms - previous.elapsed_ms > 200) return current
  const t = Math.max(0, Math.min(1, progress))
  const blend = (a: Point, b: Point): Point => ({x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t})
  return {...current, players: current.players.map(player => {
    const before = previous.players.find(p => p.user_id === player.user_id)
    if (!before || before.deaths !== player.deaths || (before.protected_ms && player.protected_ms === 0)) return player
    return {...player, ...blend(before, player), body: player.body.map((point, i) => blend(before.body[i] || point, point))}
  })}
}
export function remainingTime(elapsed: number, duration = 300000) {
  return `Tiempo restante: ${((duration - elapsed) / 1000).toFixed(1).replace('.', ',')} s`
}
