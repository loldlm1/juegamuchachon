import type {Point, Player} from './protocol.ts'
import {worldPoint} from './render.ts'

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
export function controls(root: HTMLElement, canvas: HTMLCanvasElement, own: () => Player | undefined, send: (angle: number, boost?: boolean) => void) {
  let desired: number | null = null, target: Point | null = null, disposed = false
  let keyBoost = false, touchBoost = false
  const keys = new Set<string>()
  const listeners: (() => void)[] = []
  function listen(element: EventTarget, type: string, callback: EventListener) {
    element.addEventListener(type, callback); listeners.push(() => element.removeEventListener(type, callback))
  }
  function emit() {const head = own(); if (!disposed && head) send(normalizeAngle(desired ?? head.angle), keyBoost || touchBoost)}
  function reset() {keys.clear(); target = null; keyBoost = false; touchBoost = false; emit()}
  listen(canvas, 'pointermove', ((event: PointerEvent) => {
    if (event.pointerType === 'mouse' || event.buttons) target = worldPoint(canvas, event.clientX, event.clientY)
  }) as EventListener)
  listen(canvas, 'pointerdown', ((event: PointerEvent) => {
    target = worldPoint(canvas, event.clientX, event.clientY)
    canvas.setPointerCapture(event.pointerId)
  }) as EventListener)
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-snake-angle]')) {
    listen(button, 'click', () => {target = null; desired = Number(button.dataset.snakeAngle); emit()})
  }
  const boost = root.querySelector?.<HTMLButtonElement>('#snake-boost')
  if (boost) {
    listen(boost, 'pointerdown', ((event: PointerEvent) => {
      event.preventDefault(); touchBoost = true; boost.setPointerCapture(event.pointerId); emit()
    }) as EventListener)
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      listen(boost, event, () => {touchBoost = false; emit()})
    }
  }
  listen(document, 'keydown', ((event: KeyboardEvent) => {
    if (!['ArrowLeft', 'ArrowRight', ' '].includes(event.key) ||
        (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,[contenteditable]'))) return
    event.preventDefault()
    if (event.key === ' ') {if (!event.repeat) {keyBoost = true; emit()}} else {target = null; keys.add(event.key)}
  }) as EventListener)
  listen(document, 'keyup', ((event: KeyboardEvent) => {
    keys.delete(event.key); if (event.key === ' ') {keyBoost = false; emit()}
  }) as EventListener)
  listen(window, 'blur', reset)
  return {
    step(seconds: number) {
      const head = own()
      if (disposed || !head) return
      if (keys.size) desired = turnAngle(desired ?? head.angle, Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')), seconds)
      else if (target) desired = pointerAngle(target, head)
      if (desired !== null || keyBoost || touchBoost) emit()
    },
    reset,
    dispose() {if (disposed) return; reset(); disposed = true; listeners.forEach(remove => remove())},
  }
}
