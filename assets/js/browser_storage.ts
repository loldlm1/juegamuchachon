// LiveView's internal navigation/reload bookkeeping must not prevent the local
// controls editor from mounting when the browser denies persistent storage.
export function liveViewLocalStorage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  let storage: Storage | undefined
  try {storage = window.localStorage} catch {}
  const memory = new Map<string, string | null>()
  return {
    getItem(key) {
      if (memory.has(key)) return memory.get(key)!
      try {return storage?.getItem(key) ?? null} catch {return null}
    },
    setItem(key, value) {
      memory.set(key, value)
      try {if (storage) {storage.setItem(key, value); memory.delete(key)}} catch {}
    },
    removeItem(key) {
      memory.set(key, null)
      try {if (storage) {storage.removeItem(key); memory.delete(key)}} catch {}
    },
  }
}
