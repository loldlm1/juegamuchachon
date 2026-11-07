import type {Running} from './protocol.ts'

// Availability is received with the accepted state, never inferred from held controls.
export function impulsoText(state: Running, own: Running['players'][number]) {
  if (!state.boost_enabled) return ''
  const v = state.impulso
  if (!v) return own.boosting ? ' · Impulso activo: gasta masa ganada' : ' · Impulso detenido'
  const active = v.boosting ? 'Impulso activo' : 'Impulso detenido'
  const reason = v.reason === 'protected' ? 'no disponible durante la protección' :
    v.reason === 'prepaid' ? `disponible: ${v.credit_ms} ms ya pagados con masa` :
    v.reason === 'earned_mass' ? 'disponible: el primer toque paga 1 punto entero por 500 ms' : 'sin masa ni tiempo pagado'
  return ` · ${active} · ${reason}`
}
