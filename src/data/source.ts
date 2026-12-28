// Return the same reference from getSnapshot until the data changes so React can subscribe correctly.
export type Source<T> = {
  getSnapshot: () => T
  subscribe: (notify: () => void) => () => void
}

export function createSource<T>(initial:T) {
  let value = initial
  const listeners = new Set<() => void>()
  return {
    getSnapshot: () => value,
    subscribe(notify: () => void) {
      listeners.add(notify)
      return () => { listeners.delete(notify) }
    },
    set(next:T) {
      value = next
      listeners.forEach(notify=>notify())
    },
  }
}
