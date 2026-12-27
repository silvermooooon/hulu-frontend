// getSnapshot 在数据未改变时必须返回同一引用，供 React 订阅读取。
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
