/* eslint-disable @typescript-eslint/no-explicit-any */
import type { StateStore } from "../state/StateStore"
import type { SessionState, ToolExecution, TodoItem, PermissionRequest, NormalizedAgentEvent } from "../events/EventTypes"
import { normalizeEvent } from "../events/EventNormalizer"
import { EventBatcher } from "../events/EventBatcher"
import { redactSecrets } from "../security/Redactor"

interface OpencodeClient {
  global: { health(): Promise<{ data?: { healthy?: boolean; version?: string } }> }
  session: {
    list(): Promise<{ data?: any[] }>
    abort(opts: { path: { id: string } }): Promise<any>
  }
}

export class OpenCodeConnection {
  private client: OpencodeClient | null = null
  private eventSource: any = null
  private store: StateStore
  private logFn: (msg: string) => void
  private batcher: EventBatcher
  private reconnectTimer: any = null
  private reconnectDelay = 1000
  private maxReconnectDelay = 30000
  private disposed = false
  private url: string
  private debug: boolean

  constructor(
    store: StateStore,
    logFn: (msg: string) => void,
    getConfig: () => { url: string; debug: boolean }
  ) {
    this.store = store
    this.logFn = logFn
    const cfg = getConfig()
    this.url = cfg.url
    this.debug = cfg.debug
    this.batcher = new EventBatcher((events) => {
      this.store.addEventsBatch(events)
      for (const ev of events) this.handleEvent(ev)
    })
  }

  get isConnected(): boolean {
    return this.store.getState().connection === "CONNECTED"
  }

  async connect(): Promise<void> {
    if (this.disposed) return
    this.store.setConnection("CONNECTING")
    this.log(`Connecting to ${this.url}...`)

    try {
      const sdk = await import("@opencode-ai/sdk")
      const createClient = (sdk as any).createOpencodeClient || (sdk as any).default?.createOpencodeClient
      if (!createClient) throw new Error("SDK createOpencodeClient not found")
      this.client = createClient({ baseUrl: this.url }) as OpencodeClient

      const health = await this.client.global.health()
      if (!health.data?.healthy) throw new Error("Server unhealthy")

      this.store.setServerVersion(health.data.version || "unknown")
      this.store.setConnection("CONNECTED")
      this.reconnectDelay = 1000
      this.log(`Connected — v${health.data.version}`)

      await this.loadSessions()
      this.startSSE()
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      this.log(`Connection failed: ${redactSecrets(msg)}`)
      if (this.store.getState().connection !== "CONNECTED") {
        this.store.setConnection("RECONNECTING" as any)
      }
      this.scheduleReconnect()
    }
  }

  disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    this.stopSSE()
    this.store.setConnection("DISCONNECTED")
    this.store.setError(undefined)
  }

  async reconnect(): Promise<void> {
    this.disposed = false
    this.stopSSE()
    await this.connect()
  }

  private scheduleReconnect(): void {
    if (this.disposed) return
    this.reconnectTimer = setTimeout(async () => {
      if (this.disposed) return
      this.log(`Reconnecting (delay ${this.reconnectDelay}ms)...`)
      this.store.setConnection("RECONNECTING" as any)
      await this.connect()
    }, this.reconnectDelay)
    this.reconnectDelay = Math.min(this.reconnectDelay * 2, this.maxReconnectDelay)
  }

  private async loadSessions(): Promise<void> {
    if (!this.client) return
    try {
      const res = await this.client.session.list()
      const sessions: SessionState[] = (res.data || []).map((s: any) => ({
        id: s.id,
        title: s.title || s.id,
        model: s.modelID || s.model,
        status: s.status || "IDLE",
        startedAt: s.createdAt ? new Date(s.createdAt).getTime() : Date.now(),
        lastActivityAt: s.updatedAt ? new Date(s.updatedAt).getTime() : Date.now(),
        messages: s.messages || 0,
      }))
      this.store.setSessions(sessions)
    } catch (err) {
      this.log(`Failed to load sessions: ${err}`)
    }
  }

  private startSSE(): void {
    if (typeof EventSource === "undefined") {
      this.log("EventSource not available")
      return
    }
    this.eventSource = new EventSource(`${this.url}/event`)

    this.eventSource.onmessage = (ev: any) => {
      try {
        const raw = JSON.parse(ev.data)
        const normalized = normalizeEvent(raw, this.store.getState().activeSessionId)
        if (normalized) {
          this.batcher.push(normalized)
          if (this.debug) this.log(`[SSE] ${normalized.type}: ${normalized.title}`)
        }
      } catch { /* parse error */ }
    }

    this.eventSource.onerror = () => {
      this.log("SSE connection lost")
      this.stopSSE()
      this.scheduleReconnect()
    }
  }

  private stopSSE(): void {
    if (this.eventSource) {
      this.eventSource.close()
      this.eventSource = null
    }
  }

  private handleEvent(event: NormalizedAgentEvent): void {
    const props = (event.payload as Record<string, unknown>) || {}
    switch (event.type) {
      case "TOOL_STARTED": {
        const tool: ToolExecution = {
          id: event.id, sessionId: event.sessionId || "",
          toolName: event.toolName || "unknown", startedAt: event.timestamp,
          status: "running", filePath: event.filePath,
        }
        this.store.setToolRunning(tool)
        break
      }
      case "TOOL_FINISHED":
      case "TOOL_FAILED":
        this.store.setToolFinished(event.id, event.type === "TOOL_FAILED" ? "error" : "success")
        break
      case "FILE_EDITED":
      case "FILE_CHANGED":
        if (event.filePath) {
          this.store.setFile({ path: event.filePath, status: "modified", changedAt: event.timestamp })
        }
        break
      case "TODO_UPDATED":
        if (Array.isArray(props.todos)) this.store.setTodos(props.todos as TodoItem[])
        break
      case "PERMISSION_REQUESTED": {
        const req: PermissionRequest = {
          id: event.id, sessionId: event.sessionId || "",
          toolName: event.toolName || "unknown", description: event.detail || "Permission required",
          input: props.input, requestedAt: event.timestamp,
        }
        this.store.addPermission(req)
        break
      }
      case "SESSION_CREATED": case "SESSION_UPDATED": case "SESSION_IDLE": case "SESSION_ERROR":
        this.loadSessions()
        break
    }
  }

  async abortSession(sessionId: string): Promise<void> {
    if (!this.client) return
    try { await this.client.session.abort({ path: { id: sessionId } }) }
    catch (err) { this.log(`Abort failed: ${err}`) }
  }

  async selectSession(sessionId: string): Promise<void> {
    this.store.setActiveSession(sessionId)
  }

  private log(msg: string): void { this.logFn(`[Observatory] ${msg}`) }
  dispose(): void {
    this.disposed = true
    this.batcher.dispose()
    this.disconnect()
  }
}
