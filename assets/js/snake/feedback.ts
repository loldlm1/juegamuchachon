import type {Running, Player} from './protocol.ts'

// Latest accepted own collision, independent of interpolated geometry and later score.
export function encounterText(state: Running, own: Player) {
  const v = state.encounter
  if (!v || v.user_id !== own.user_id || v.cause === null) return ''
  const cause = v.cause === 'boundary' ? 'Borde de la arena' : v.cause === 'opponent' ? 'Otra serpiente' : 'Borde y otra serpiente'
  const protection = own.protected_ms ? ' · Reaparición protegida. Puedes dirigir; sin recoger, dañar ni bloquear.' : ' · Protección terminada.'
  return `Reaparición ${own.deaths} · ${cause} · Perdiste ${own.last_loss} puntos; conservaste ${v.retained_mass} al reaparecer. Comida de colisión: ${own.last_drop}.${protection}`
}

// Preserve the live-region node when another accepted snapshot has identical copy.
export function renderEncounter(output: {textContent: string | null} | null, text: string) {
  if (output && output.textContent !== text) output.textContent = text
}
