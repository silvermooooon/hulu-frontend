import { createContext, useContext, useMemo, type ReactNode } from 'react'

const defaults = {
  rooms:true,
  sideChats:true,
  feed:true,
  ideas:true,
  goals:true,
  library:true,
  browser:true,
  schedules:true,
  messageDelete:true,
  messageReaction:true,
  messageQuote:true,
  messageShare:true,
  messageAddToWork:true,
  voiceInput:true,
  agentProfileEdit:true,
  simulatedPermissions:true,
  connectors:true,
  search:true,
}

export type UIFeatures = typeof defaults
const FeatureContext = createContext(defaults)

export function FeatureProvider({features,children}:{features?:Partial<UIFeatures>; children:ReactNode}) {
  const value = useMemo(()=>features ? {...defaults,...features} : defaults,[features])
  return <FeatureContext.Provider value={value}>{children}</FeatureContext.Provider>
}

export function useFeatures() {
  return useContext(FeatureContext)
}
