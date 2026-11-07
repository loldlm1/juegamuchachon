import type {Point, Player} from './protocol.ts'
import {worldPoint} from './render.ts'
import {defaults, keyLabel, loadPreferences, preferenceKey, validatePreferences, type Preferences} from './preferences.ts'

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
/** @deprecated Frozen Canvas/DOM bindings; pure helpers remain reusable. See docs/agents/game-clients.md. */
export function controls(root: HTMLElement, canvas: HTMLCanvasElement, own: () => Player | undefined,
    send: (angle: number, boost?: boolean) => void, initial: Preferences = loadPreferences().preferences) {
  let preferences = validatePreferences(initial) || defaults()
  let desired: number | null = null, target: Point | null = null, disposed = false
  let keyBoost = false, mouseBoost = false, boostPointer: number | null = null, stickPointer: number | null = null
  // Only the prepared candidate adopts chord ownership; saved releases keep their event interpretation.
  const chordedMouse = root.dataset?.gameRelease === '0.5.2'
  const idempotentOutput = root.dataset?.gameRelease === '0.5.2'
  let mousePointer: number | null = null
  const boundedTurning = ['0.2.0', '0.3.0', '0.4.0', '0.5.0', '0.5.1', '0.5.2'].includes(root.dataset?.gameRelease || '')
  // The coiling candidate needs enough finite lead to bridge ordinary snapshot/send delay.
  // Saved earlier controls retain their exact half-radian bound.
  const headingLead = ['0.4.0', '0.5.0', '0.5.1', '0.5.2'].includes(root.dataset?.gameRelease || '') ? 1 : .5
  const menu = ['0.5.0', '0.5.1', '0.5.2'].includes(root.dataset?.gameRelease || '') ? root.querySelector?.<HTMLDetailsElement>('#snake-game-menu') : null
  const keys = new Set<string>(), nativeBoostKeys = new Set<string>(), listeners: (() => void)[] = []
  const boost = root.querySelector?.<HTMLButtonElement>('#snake-boost')
  const joystick = root.querySelector?.<HTMLButtonElement>('#snake-joystick')
  const feedback = root.querySelector?.<HTMLElement>('#snake-controls-feedback')
  function listen(element: EventTarget, type: string, callback: EventListener) {
    element.addEventListener(type, callback); listeners.push(() => element.removeEventListener(type, callback))
  }
  function held() {return keyBoost || nativeBoostKeys.size > 0 || mouseBoost || boostPointer !== null}
  function emit() {
    const head = own()
    if (disposed) return
    if (head) send(normalizeAngle(desired ?? head.angle), held())
    const pressed = String(held())
    if (boost && (!idempotentOutput || boost.getAttribute?.('aria-pressed') !== pressed)) boost.setAttribute?.('aria-pressed', pressed)
    const message = held() ? 'Impulso pulsado: el juego aplica el coste de masa.' : 'Impulso suelto. Conservas la última dirección.'
    if (feedback && (!idempotentOutput || feedback.textContent !== message || feedback.childNodes?.length !== 1 || feedback.firstChild?.nodeType !== 3)) feedback.textContent = message
  }
  function reset() {
    keys.clear(); nativeBoostKeys.clear(); target = null; desired = null; keyBoost = false; mouseBoost = false; mousePointer = null
    boostPointer = null; stickPointer = null; emit()
  }
  function apply() {
    if (root.dataset) {root.dataset.joystickHand = preferences.joystick; root.dataset.boostPosition = preferences.boostPosition}
    const help = root.querySelector?.<HTMLElement>('#snake-controls-help')
    if (help) help.textContent = `Apunta con el ratón o gira con ${keyLabel(preferences.left)} / ${keyLabel(preferences.right)}. Impulso: ${keyLabel(preferences.boost)}${preferences.mouseBoost < 0 ? '' : ` o botón ${['principal', 'central', 'secundario'][preferences.mouseBoost]} del ratón sobre la arena`}. En táctil, arrastra la palanca y mantén Impulso. Puedes personalizar los controles.`
  }
  function configure(value: unknown) {reset(); preferences = validatePreferences(value) || defaults(); apply()}
  const code = (event: KeyboardEvent) => event.code || (event.key === ' ' ? 'Space' : event.key)
  const editable = (event: Event) => event.target instanceof HTMLElement && event.target.closest('input,textarea,select,[contenteditable]')
  const nativeActivation = (event: KeyboardEvent) => event.key === ' ' && event.target instanceof HTMLElement && event.target.closest('button,summary,a[href],[role=button]')
  const pointerTarget = (event: PointerEvent) => canvas.dataset?.viewport === 'immersive'
    ? {x: event.clientX, y: event.clientY} : worldPoint(canvas, event.clientX, event.clientY)
  function syncMouse(event: PointerEvent) {
    const mask = preferences.mouseBoost < 0 ? 0 : [1, 4, 2][preferences.mouseBoost]
    const next = (event.buttons & mask) !== 0
    if (event.buttons === 0) mousePointer = null
    if (next !== mouseBoost) {mouseBoost = next; emit()}
  }
  listen(canvas, 'pointermove', ((event: PointerEvent) => {
    if (event.pointerType === 'mouse' || event.buttons) target = pointerTarget(event)
    // Chord presses/releases are pointermove events until the final button is released.
    if (chordedMouse && event.pointerType === 'mouse' && event.pointerId === mousePointer) syncMouse(event)
  }) as EventListener)
  listen(canvas, 'pointerdown', ((event: PointerEvent) => {
    event.preventDefault(); target = pointerTarget(event)
    canvas.setPointerCapture(event.pointerId)
    if (chordedMouse && event.pointerType === 'mouse') {mousePointer = event.pointerId; syncMouse(event)}
    else if (event.pointerType === 'mouse' && event.button === preferences.mouseBoost) {mouseBoost = true; emit()}
  }) as EventListener)
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    listen(canvas, event, ((event: PointerEvent) => {
      if (!chordedMouse || event.pointerId === mousePointer) {mouseBoost = false; mousePointer = null}
      target = null; emit()
    }) as EventListener)
  }
  listen(canvas, 'contextmenu', (event => {if (preferences.mouseBoost === 2) event.preventDefault()}))
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-snake-angle]')) {
    listen(button, 'click', () => {target = null; desired = Number(button.dataset.snakeAngle); emit()})
  }
  if (boost) {
    listen(boost, 'pointerdown', ((event: PointerEvent) => {
      event.preventDefault()
      if (boostPointer !== null) return
      boostPointer = event.pointerId; boost.setPointerCapture(event.pointerId); emit()
    }) as EventListener)
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      listen(boost, event, ((event: PointerEvent) => {
        if (event.pointerId !== undefined && event.pointerId !== boostPointer) return
        boostPointer = null; emit()
      }) as EventListener)
    }
    // A focused native button also works with Space/Enter, independent of the desktop binding.
    listen(boost, 'keydown', ((event: KeyboardEvent) => {
      const binding = code(event)
      if (![' ', 'Enter'].includes(event.key)) return
      event.preventDefault(); event.stopPropagation()
      if (!event.repeat) {nativeBoostKeys.add(binding); emit()}
    }) as EventListener)
    listen(boost, 'keyup', ((event: KeyboardEvent) => {
      const binding = code(event)
      if ([' ', 'Enter'].includes(event.key)) {event.preventDefault(); nativeBoostKeys.delete(binding); emit()}
      // Let release reach the document: this key may have begun a desktop hold
      // before focus moved onto the button.
    }) as EventListener)
    listen(boost, 'blur', reset)
  }
  if (joystick) {
    function steer(event: PointerEvent) {
      if (event.pointerId !== stickPointer) return
      const box = joystick!.getBoundingClientRect()
      const x = event.clientX - box.left - box.width / 2, y = event.clientY - box.top - box.height / 2
      if (Math.hypot(x, y) < 8) return
      target = null; desired = Math.atan2(y, x); emit()
    }
    listen(joystick, 'pointerdown', ((event: PointerEvent) => {
      event.preventDefault()
      if (stickPointer !== null) return
      stickPointer = event.pointerId; joystick.setPointerCapture(event.pointerId); steer(event)
    }) as EventListener)
    listen(joystick, 'pointermove', steer as EventListener)
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      listen(joystick, event, ((event: PointerEvent) => {if (event.pointerId === stickPointer) {stickPointer = null; target = null}}) as EventListener)
    }
    listen(joystick, 'keydown', ((event: KeyboardEvent) => {
      const angles: Record<string, number> = {ArrowUp: -Math.PI / 2, ArrowRight: 0, ArrowDown: Math.PI / 2, ArrowLeft: Math.PI}
      if (Object.hasOwn(angles, event.key)) {event.preventDefault(); event.stopPropagation(); target = null; desired = angles[event.key]; emit()}
    }) as EventListener)
  }
  if (menu) listen(menu, 'toggle', reset)
  listen(document, 'keydown', ((event: KeyboardEvent) => {
    const binding = code(event)
    if (menu?.open || editable(event) || nativeActivation(event) || event.altKey || event.ctrlKey || event.metaKey || ![preferences.left, preferences.right, preferences.boost].includes(binding)) return
    event.preventDefault()
    if (binding === preferences.boost) {if (!event.repeat) {keyBoost = true; emit()}}
    else {target = null; keys.add(binding)}
  }) as EventListener)
  listen(document, 'keyup', ((event: KeyboardEvent) => {
    const binding = code(event)
    const wasSteering = keys.delete(binding)
    if (boundedTurning && wasSteering && keys.size === 0) {
      const head = own(); desired = head ? normalizeAngle(head.angle) : null; emit()
    }
    if (binding === preferences.boost) {keyBoost = false; emit()}
  }) as EventListener)
  for (const event of ['blur', 'resize', 'pagehide']) listen(window, event, reset)
  listen(document, 'visibilitychange', (() => {if (document.visibilityState === 'hidden') reset()}))
  listen(window, 'snake:controls-changed', ((event: CustomEvent) => configure(event.detail)) as EventListener)
  listen(window, 'storage', ((event: StorageEvent) => {if (event.key === preferenceKey || event.key === null) configure(loadPreferences().preferences)}) as EventListener)
  apply()
  return {
    step(seconds: number) {
      const head = own()
      if (disposed || !head) return
      if (keys.size) {
        const direction = Number(keys.has(preferences.right)) - Number(keys.has(preferences.left))
        desired = turnAngle(desired ?? head.angle, direction, seconds)
        if (boundedTurning) {
          // A grown snake can turn slower than the keyboard request. Keep a
          // small lead on the authoritative head so shortest-angle wrapping
          // never turns a sustained key into its opposite direction.
          const offset = normalizeAngle(desired - head.angle)
          const lead = direction > 0 ? Math.min(headingLead, Math.max(0, offset))
            : direction < 0 ? Math.max(-headingLead, Math.min(0, offset)) : 0
          desired = normalizeAngle(head.angle + lead)
        }
      }
      else if (target) desired = pointerAngle(canvas.dataset?.viewport === 'immersive'
        ? worldPoint(canvas, target.x, target.y, canvas.dataset?.cameraMode === 'arena' ? undefined : head) : target, head)
      if (desired !== null || held()) emit()
    },
    reset, configure, preferences: () => ({...preferences}),
    dispose() {if (disposed) return; reset(); disposed = true; listeners.forEach(remove => remove())},
  }
}
