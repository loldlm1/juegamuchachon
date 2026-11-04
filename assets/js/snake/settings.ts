import {defaults, keyLabel, loadPreferences, savePreferences, usableCode, validatePreferences, type Preferences} from './preferences.ts'

// Reusable lobby/Práctica configuration. No account or game Channel request.
export function mountSettings(root: HTMLElement) {
  const loaded = loadPreferences()
  let preferences = loaded.preferences
  const status = root.querySelector<HTMLElement>('[data-controls-status]')!
  const keys = [...root.querySelectorAll<HTMLInputElement>('[data-control-key]')]
  const selects = [...root.querySelectorAll<HTMLSelectElement>('[data-control-option]')]
  const listeners: (() => void)[] = []
  function listen(element: EventTarget, type: string, callback: EventListener) {
    element.addEventListener(type, callback); listeners.push(() => element.removeEventListener(type, callback))
  }
  function render() {
    for (const input of keys) input.value = keyLabel(preferences[input.dataset.controlKey as 'left' | 'right' | 'boost'])
    for (const select of selects) select.value = String(preferences[select.dataset.controlOption as 'mouseBoost' | 'joystick' | 'boostPosition'])
  }
  function change(next: Preferences) {
    const valid = validatePreferences(next)
    if (!valid) {status.textContent = 'Cada acción necesita una tecla distinta. Conservas la configuración anterior.'; render(); return}
    preferences = valid
    if (savePreferences(preferences)) status.textContent = 'Controles guardados en este navegador.'
    else {
      const restored = loadPreferences()
      preferences = restored.preferences
      status.textContent = restored.recovered ? 'No se pudo guardar en este navegador. Usas los controles predeterminados.' : 'No se pudo guardar. Conservas los controles anteriores de este navegador.'
    }
    render()
    window.dispatchEvent(new CustomEvent('snake:controls-changed', {detail: {...preferences}}))
  }
  for (const input of keys) listen(input, 'keydown', ((event: KeyboardEvent) => {
    if (['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return
    event.preventDefault(); event.stopPropagation()
    if (event.repeat) return
    if (!usableCode(event.code) || event.altKey || event.ctrlKey || event.metaKey) {
      status.textContent = 'Usa una letra, número, flecha, Espacio sin atajos del navegador.'; return
    }
    change({...preferences, [input.dataset.controlKey!]: event.code})
  }) as EventListener)
  for (const select of selects) listen(select, 'change', () => {
    const field = select.dataset.controlOption!
    change({...preferences, [field]: field === 'mouseBoost' ? Number(select.value) : select.value})
  })
  const reset = root.querySelector<HTMLButtonElement>('[data-controls-reset]')!
  listen(reset, 'click', () => change(defaults()))
  render()
  status.textContent = loaded.recovered ? 'No se pudo leer una configuración válida. Usas los controles predeterminados.' : 'Controles de este navegador. Los cambios se guardan al elegirlos.'
  return () => listeners.forEach(remove => remove())
}

export const SnakeControlSettings = {
  mounted() {this.cleanupControls = mountSettings(this.el)},
  destroyed() {this.cleanupControls?.()},
}
