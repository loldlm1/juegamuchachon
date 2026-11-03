// Device-only presentation/input preferences. Never sent to competitive transport.
export const preferenceKey = 'juegamuchachon:snake-controls:v1'
export type Preferences = {
  version: 1, left: string, right: string, boost: string, mouseBoost: -1 | 0 | 1 | 2,
  joystick: 'left' | 'right', boostPosition: 'upper' | 'lower'
}
type Reader = Pick<Storage, 'getItem'>
type Writer = Pick<Storage, 'setItem'>
export function defaults(): Preferences {
  return {version: 1, left: 'ArrowLeft', right: 'ArrowRight', boost: 'Space', mouseBoost: 0, joystick: 'left', boostPosition: 'lower'}
}
export function usableCode(code: unknown): code is string {
  return typeof code === 'string' && /^(Key[A-Z]|Digit[0-9]|Arrow(Left|Right|Up|Down)|Space)$/.test(code)
}
export function validatePreferences(value: unknown): Preferences | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const p = value as Preferences
  if (Object.keys(p).sort().join(',') !== Object.keys(defaults()).sort().join(',') || p.version !== 1 ||
      ![p.left, p.right, p.boost].every(usableCode) || new Set([p.left, p.right, p.boost]).size !== 3 ||
      ![-1, 0, 1, 2].includes(p.mouseBoost) || !['left', 'right'].includes(p.joystick) ||
      !['upper', 'lower'].includes(p.boostPosition)) return null
  return {...p}
}
export function localStorageOrUndefined(): Storage | undefined {
  try {return window.localStorage} catch {return undefined}
}
export function loadPreferences(storage: Reader | undefined = localStorageOrUndefined()) {
  try {
    if (!storage) return {preferences: defaults(), recovered: true}
    const saved = storage.getItem(preferenceKey)
    if (saved === null) return {preferences: defaults(), recovered: false}
    const preferences = saved.length <= 1024 ? validatePreferences(JSON.parse(saved)) : null
    return {preferences: preferences || defaults(), recovered: !preferences}
  } catch {return {preferences: defaults(), recovered: true}}
}
export function savePreferences(value: unknown, storage: Writer | undefined = localStorageOrUndefined()) {
  const preferences = validatePreferences(value)
  if (!preferences || !storage) return false
  try {storage.setItem(preferenceKey, JSON.stringify(preferences)); return true} catch {return false}
}
export function keyLabel(code: string) {
  return ({ArrowLeft: 'Flecha izquierda', ArrowRight: 'Flecha derecha', ArrowUp: 'Flecha arriba',
    ArrowDown: 'Flecha abajo', Space: 'Espacio'} as Record<string, string>)[code] || code.replace(/^(Key|Digit)/, '')
}
