// One worker and a fixed set of listeners per practice page; no server messages.
export function initPractice() {
  const root = document.getElementById("local-practice")
  if (!root || root.dataset.initialized) return
  root.dataset.initialized = "true"
  let worker = null
  let runId = null
  let pending = null
  let sourceUrl = null
  let deadline = null
  const status = root.querySelector("#practice-status")
  const stateView = root.querySelector("#practice-state")
  const startButton = root.querySelector("#practice-start")
  const inputButton = root.querySelector("#practice-input")
  const resetButton = root.querySelector("#practice-reset")
  const failButton = root.querySelector("#practice-fail")
  const exitButton = root.querySelector("#practice-exit")
  const setStatus = (value, text) => {
    root.dataset.status = value
    status.textContent = text
    inputButton.disabled = failButton.disabled = value !== "running"
    startButton.disabled = ["loading", "running"].includes(value)
  }
  const dispose = () => {
    if (deadline !== null) clearTimeout(deadline)
    deadline = null
    pending?.abort()
    pending = null
    if (worker) {
      worker.onmessage = worker.onerror = worker.onmessageerror = null
      worker.terminate()
      worker = null
    }
    if (sourceUrl) URL.revokeObjectURL(sourceUrl)
    sourceUrl = null
    runId = null
  }
  const fail = () => { dispose(); setStatus("error", "La práctica se detuvo por un error. Puedes reiniciar sin afectar tu saldo.") }
  const validState = state => state && typeof state === "object" && !Array.isArray(state) &&
    Object.keys(state).length === 3 && Number.isSafeInteger(state.steps) && state.steps >= 0 && state.steps <= 40 &&
    Number.isSafeInteger(state.player) && state.player >= 0 && state.player < 10 &&
    Number.isSafeInteger(state.bot) && state.bot >= 0 && state.bot < 10

  const start = async () => {
    dispose()
    let current = null
    try {
      current = crypto.randomUUID()
      runId = current
      pending = new AbortController()
      deadline = setTimeout(() => { if (runId === current) fail() }, 8000)
      setStatus("loading", "Preparando práctica local…")
      // Plug's JavaScript GET protection requires XHR. Keep that guard intact:
      // fetch this fixed, authenticated source, then run its bounded Blob locally.
      const response = await fetch(root.dataset.workerSrc, {
        credentials: "same-origin", cache: "no-store", signal: pending.signal,
        headers: {"x-requested-with": "XMLHttpRequest"},
      })
      if (!response.ok || !response.headers.get("content-type")?.startsWith("text/javascript")) throw new Error("source unavailable")
      const source = await response.text()
      if (runId !== current) return
      if (source.length > 16384) throw new Error("source exceeds bound")
      sourceUrl = URL.createObjectURL(new Blob([source], {type: "text/javascript"}))
      worker = new Worker(sourceUrl)
      worker.onmessage = ({data}) => {
        if (runId !== current || !data || data.run_id !== current) return
        if (data.v !== 1 || Object.keys(data).length !== 4 ||
            !["view_state", "completion", "error"].includes(data.type) || !validState(data.state)) { fail(); return }
        if (data.type === "error") { fail(); return }
        stateView.textContent = `Pasos: ${data.state.steps} · Jugador: ${data.state.player} · Bot local: ${data.state.bot}`
        if (data.type === "completion") {
          dispose()
          setStatus("completed", "Práctica terminada, sin premios ni movimientos de saldo.")
        }
      }
      worker.onerror = event => { event.preventDefault(); fail() }
      worker.onmessageerror = fail
      stateView.textContent = "Pasos: 0 · Jugador: 0 · Bot local: 0"
      setStatus("running", "Práctica en curso en tu dispositivo.")
      worker.postMessage({v: 1, run_id: current, type: "start"})
    } catch { if (runId === current) fail() }
  }
  const move = () => worker?.postMessage({v: 1, run_id: runId, type: "input", action: "move"})
  const error = () => worker?.postMessage({v: 1, run_id: runId, type: "input", action: "fail"})
  const exit = () => { dispose(); setStatus("disposed", "Práctica finalizada. No queda simulación activa.") }
  const cleanup = () => {
    dispose()
    delete root.dataset.initialized
    startButton.removeEventListener("click", start)
    inputButton.removeEventListener("click", move)
    resetButton.removeEventListener("click", start)
    failButton.removeEventListener("click", error)
    exitButton.removeEventListener("click", exit)
    window.removeEventListener("pagehide", cleanup)
  }
  startButton.addEventListener("click", start)
  inputButton.addEventListener("click", move)
  resetButton.addEventListener("click", start)
  failButton.addEventListener("click", error)
  exitButton.addEventListener("click", exit)
  window.addEventListener("pagehide", cleanup)
  stateView.textContent = "Pasos: 0 · Jugador: 0 · Bot local: 0"
  setStatus("idle", "Práctica detenida.")
}

// A cached document keeps its module, but pagehide disposed its owned resources.
window.addEventListener("pageshow", event => { if (event.persisted) initPractice() })
