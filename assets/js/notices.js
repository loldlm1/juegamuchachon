// One lifecycle for controller pages and LiveView patches. Timers belong to a
// particular rendered notice, never to its reusable DOM id alone.
export function initNotices(liveSocket) {
  const notices = new Map()
  const selector = "[data-notice]"
  const identity = el => el.dataset.noticeId || el.textContent

  function track(el) {
    const id = identity(el)
    const listeners = new AbortController()
    let remaining = el.dataset.notice === "info" ? 5000 : null
    let timer = null
    let startedAt = 0
    let hovered = el.matches(":hover")
    let focused = el.contains(document.activeElement)
    let dismissed = false

    function pause() {
      if (timer === null) return
      clearTimeout(timer)
      timer = null
      remaining = Math.max(0, remaining - (performance.now() - startedAt))
    }

    function resume() {
      if (timer !== null || remaining === null || dismissed || hovered || focused || el.hidden) return
      startedAt = performance.now()
      timer = setTimeout(dismiss, remaining)
    }

    function dismiss() {
      // A queued callback cannot dismiss an updated or detached notice.
      if (!el.isConnected || notices.get(el) !== state || identity(el) !== id) return
      pause()
      dismissed = true
      el.hidden = true
      const command = el.getAttribute("data-notice-dismiss")
      if (command) liveSocket.execJS(el, command)
    }

    const on = (event, callback) => el.addEventListener(event, callback, {signal: listeners.signal})
    on("mouseenter", () => { hovered = true; pause() })
    on("mouseleave", () => { hovered = false; resume() })
    on("focusin", () => { focused = true; pause() })
    on("focusout", event => {
      focused = el.contains(event.relatedTarget)
      if (!focused) resume()
    })
    on("click", event => {
      if (event.target.closest("[data-notice-close]")) dismiss()
    })

    const state = {
      id,
      get dismissed() { return dismissed },
      sync() {
        if (dismissed) {
          if (!el.hidden) el.hidden = true
        } else if (el.hidden) {
          pause()
        } else {
          resume()
        }
      },
      destroy() {
        pause()
        listeners.abort()
      },
    }
    notices.set(el, state)
    state.sync()
  }

  function sync() {
    for (const [el, state] of notices) {
      if (!el.isConnected || !el.matches(selector)) {
        state.destroy()
        notices.delete(el)
      }
    }
    document.querySelectorAll(selector).forEach(el => {
      const previous = notices.get(el)
      if (previous && previous.id !== identity(el)) {
        previous.destroy()
        if (previous.dismissed) el.hidden = false
        notices.delete(el)
      }
      if (!notices.has(el)) track(el)
      else notices.get(el).sync()
    })
  }

  const observer = new MutationObserver(sync)
  function start() {
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["data-notice-id", "hidden"],
    })
    sync()
  }
  function stop() {
    observer.disconnect()
    for (const state of notices.values()) state.destroy()
    notices.clear()
  }

  window.addEventListener("pagehide", stop)
  window.addEventListener("pageshow", event => { if (event.persisted) start() })
  start()
}
