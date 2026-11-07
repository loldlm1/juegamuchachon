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
// The immersive camera uses one world scale on both axes. The short side stays
// close enough to read the player's snake, while the long side reveals more arena.
export const viewportWorldSpan = 520
function cssScale(canvas: HTMLCanvasElement, rect: {width: number, height: number}) {
  return canvas.dataset?.cameraSpan === String(viewportWorldSpan)
    ? Math.min(rect.width, rect.height) / viewportWorldSpan : rect.width / 880
}
export function worldPoint(canvas: HTMLCanvasElement, clientX: number, clientY: number, center?: Point): Point {
  const rect = canvas.getBoundingClientRect()
  center ??= {x: Number(canvas.dataset?.cameraX || 0), y: Number(canvas.dataset?.cameraY || 0)}
  if (canvas.dataset?.viewport === 'immersive') {
    const scale = cssScale(canvas, rect)
    if (!(scale > 0)) return {...center}
    return {x: center.x + (clientX - rect.left - rect.width / 2) / scale,
      y: center.y + (clientY - rect.top - rect.height / 2) / scale}
  }
  return {x: center.x + ((clientX - rect.left) / rect.width - 0.5) * 880,
    y: center.y + ((clientY - rect.top) / rect.height - 0.5) * 880}
}
/** @deprecated Frozen Canvas renderer; see docs/agents/game-clients.md. */
export function draw(canvas: HTMLCanvasElement, state: Running, ownId: string, names: Record<string, string>) {
  const context = canvas.getContext('2d')
  if (!context) return false
  const own = state.players.find(player => String(player.user_id) === ownId)
  const center = state.rules_version && own ? own : {x: 0, y: 0}
  canvas.dataset.cameraX = String(center.x); canvas.dataset.cameraY = String(center.y)
  let scale = canvas.width / 880
  if (canvas.dataset?.viewport === 'immersive') {
    const rect = canvas.getBoundingClientRect()
    if (!(rect.width > 0 && rect.height > 0)) return false
    const requested = typeof window === 'undefined' ? 1 : Number(window.devicePixelRatio) || 1
    // Finite backing store even on a high-DPR or very large desktop display.
    const ratio = Math.min(Math.max(1, requested), 2, Math.sqrt(2_000_000 / (rect.width * rect.height)))
    const width = Math.max(1, Math.floor(rect.width * ratio)), height = Math.max(1, Math.floor(rect.height * ratio))
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    scale = Math.min(width / rect.width, height / rect.height) * cssScale(canvas, rect)
    canvas.dataset.cameraScale = String(scale)
    canvas.dataset.cameraCssScale = String(cssScale(canvas, rect))
  }
  const height = canvas.height || canvas.width
  context.clearRect(0, 0, canvas.width, height)
  context.save()
  context.fillStyle = '#101e2b'; context.fillRect(0, 0, canvas.width, height)
  context.translate(canvas.width / 2, height / 2); context.scale(scale, scale); context.translate(-center.x, -center.y)
  context.fillStyle = '#173849'; context.strokeStyle = '#72c9c4'; context.lineWidth = 3
  context.beginPath(); context.arc(0, 0, state.arena_radius, 0, Math.PI * 2); context.fill(); context.stroke()
  state.food.forEach(food => {
    context.fillStyle = ['#ffd761', '#ffa071', '#a7ec87', '#e5a5ff'][food.id % 4]
    if (food.kind === 'collision') {
      context.fillStyle = '#ff8d61'; context.beginPath(); context.arc(food.x, food.y, 7, 0, Math.PI * 2); context.fill()
      context.font = '12px sans-serif'; context.textAlign = 'center'; context.fillStyle = '#fff'; context.fillText(String(food.value), food.x, food.y - 11)
    } else {context.beginPath(); context.arc(food.x, food.y, 3, 0, Math.PI * 2); context.fill()}
  })
  state.players.forEach((player, index) => {
    if (player.protected_ms) {
      context.strokeStyle = '#e5efff'; context.lineWidth = 3
      context.beginPath(); context.arc(player.x, player.y, 17, 0, Math.PI * 2); context.stroke()
    }
    context.globalAlpha = player.protected_ms ? 0.5 : 1
    if (player.boosting) {
      context.strokeStyle = '#fff5a6'; context.lineWidth = 3
      context.beginPath(); context.arc(player.x, player.y, 13, 0, Math.PI * 2); context.stroke()
    }
    const palette = ['#67ead2', '#ffab72', '#e989cd', '#ffdc85', '#7ec5ff', '#bbf279', '#b39aff', '#ff8c99', '#c8dcdb', '#e2b97e', '#99a9ff', '#ffd2e9']
    const colors = [palette[index], palette[(index + 4) % palette.length], palette[index]]
    context.lineCap = 'round'; context.lineJoin = 'round'; context.lineWidth = 12
    for (let i = player.body.length - 1; i > 0; i--) {
      context.strokeStyle = colors[Math.floor(i / 4) % colors.length]
      context.beginPath(); context.moveTo(player.body[i].x, player.body[i].y)
      context.lineTo(player.body[i - 1].x, player.body[i - 1].y); context.stroke()
    }
    context.fillStyle = colors[0]; context.beginPath(); context.arc(player.x, player.y, 8, 0, Math.PI * 2); context.fill()
    context.fillStyle = '#10212b'
    for (const side of [-1, 1]) {
      context.beginPath(); context.arc(player.x + Math.cos(player.angle) * 4 + Math.sin(player.angle) * side * 3,
        player.y + Math.sin(player.angle) * 4 - Math.cos(player.angle) * side * 3, 1.8, 0, Math.PI * 2); context.fill()
    }
    context.font = '14px sans-serif'; context.textAlign = 'center'; context.fillStyle = '#fff'
    context.fillText(`${names[player.user_id] || 'Jugador'}${String(player.user_id) === ownId ? ' (tú)' : ''}`, player.x, player.y - 18, 180)
    context.globalAlpha = 1
  })
  context.restore()
  return true
}
