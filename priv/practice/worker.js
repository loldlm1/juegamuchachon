// The entire deterministic fixture runs in this disposable browser Worker.
// It has no network, authentication, wallet, room or competitive result interface.
let runId = null
let timer = null
let state = {steps: 0, player: 0, bot: 0}
let lastInput = -Infinity
const guid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const stop = () => { if (timer !== null) clearInterval(timer); timer = null }
const emit = type => postMessage({v: 1, run_id: runId, type, state: {...state}})
const fail = () => { stop(); emit("error"); close() }

onmessage = ({data}) => {
  if (!data || typeof data !== "object" || Array.isArray(data) ||
      Object.keys(data).length > 5 || data.v !== 1 ||
      typeof data.run_id !== "string" || data.run_id.length !== 36 || !guid.test(data.run_id)) return
  if (runId && data.run_id !== runId) return
  if (!runId && data.type !== "start") return
  if (data.type === "start" && !runId && Object.keys(data).length === 3) {
    runId = data.run_id
    emit("view_state")
    timer = setInterval(() => {
      state.steps += 1
      state.bot = (state.bot + 1) % 10
      emit("view_state")
      if (state.steps >= 40) { stop(); emit("completion"); close() }
    }, 50)
  } else if (data.type === "dispose" && Object.keys(data).length === 3) {
    stop(); close()
  } else if (data.type === "input" && Object.keys(data).length === 4 && timer !== null) {
    if (data.action === "fail") { fail(); return }
    if (data.action !== "move") { fail(); return }
    const now = performance.now()
    if (now - lastInput < 50) return
    lastInput = now
    state.player = (state.player + 1) % 10
    emit("view_state")
  } else {
    fail()
  }
}
