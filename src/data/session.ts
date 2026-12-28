import { createContext, useContext, useSyncExternalStore } from 'react'
import type { HuluClient } from './client'
import type { Source } from './source'

export type Session = HuluClient & {
  run: <T>(request:Promise<T>, onSuccess?:(value:T)=>void)=>void
}
export const SessionContext = createContext<Session | null>(null)

export function useSession() {
  const value = useContext(SessionContext)
  if (!value) throw new Error('Hulu components require SessionProvider')
  return value
}

export function useSnapshot<T>(source:Source<T>) {
  return useSyncExternalStore(source.subscribe,source.getSnapshot)
}
