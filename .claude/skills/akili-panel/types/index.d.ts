// State contract for the akili-panel plugin (design §5.2). Self-contained: no import.
export type AkiliPanelView = {
  status: 'ok' | 'no-specs' | 'no-active'
  spec: string | null
  archived: boolean
  moreActive: number
  constitution: { present: number; total: number }
  phases: { id: string; mark: 'done' | 'current' | 'todo'; note?: string }[]
  blocked: boolean
  branch: { kind: 'branch' | 'detached' | 'none'; name?: string; sha?: string }
  next: { command: string; args: string } | null
  errors: { path: string; reason: string }[]
  refreshedAt: number
}
export type AkiliPanelTokens = { in: number; out: number }
// changes/usage-guard-panel: `limits` holds the 5h and week readings (`resetsAt` in ms); `alerts` is per window, session only.
export type AkiliPanelLimit = { percent: number; resetsAt?: number }
export type AkiliPanelUsage = {
  ctxPercent?: number; ctxTokens?: number; ctxWindow?: number; usd?: number
  limits?: { '5h'?: AkiliPanelLimit; week?: AkiliPanelLimit }
}
export type AkiliPanelAlerts = { '5h'?: { fired: boolean; threshold?: number; resetsAt?: number }; week?: { fired: boolean; threshold?: number; resetsAt?: number } }
export type AkiliPanelPending = { since: number; command: string }
export type AkiliPanelHost = { model: string | null; skills: string[] | null }
export type AkiliPanelSkillsUi = { open: boolean; group: 'core' | 'conditional' | 'stack' | null }

declare module 'claude-code' {
  interface PluginState {
    'akili-panel': {
      view: Shaped<AkiliPanelView | null>
      tokens: Shaped<AkiliPanelTokens>
      usage: Shaped<AkiliPanelUsage>
      opened: boolean
      pending: AkiliPanelPending | null
      host: Shaped<AkiliPanelHost>
      skillsUi: AkiliPanelSkillsUi
      alerts: Shaped<AkiliPanelAlerts>
    }
  }
}
