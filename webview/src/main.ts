import type {
  SerializableAgentState,
  NormalizedAgentEvent,
  ToolExecution,
} from "../../src/events/EventTypes"

type VsCodeApi = {
  postMessage(msg: unknown): void
  getState(): unknown
  setState(state: unknown): void
}

declare function acquireVsCodeApi(): VsCodeApi

const api = acquireVsCodeApi()
let state: SerializableAgentState | null = null

window.addEventListener("message", (ev) => {
  const msg = ev.data
  if (msg.type === "state") {
    state = msg.state as SerializableAgentState
    render()
  }
})

api.postMessage({ type: "ready" })

function render(): void {
  const root = document.getElementById("root")
  if (!root || !state) return

  root.innerHTML = `
    ${renderHeader()}
    <div class="grid">
      <div class="col-main">
        ${renderTimeline()}
        ${renderDiff()}
      </div>
      <div class="col-side">
        ${renderCurrentAction()}
        ${renderFiles()}
        ${renderTodos()}
      </div>
    </div>
  `

  bindEvents()
}

function renderHeader(): string {
  const conn = state!.connection
  const session = state!.activeSessionId
    ? state!.sessions[state!.activeSessionId]
    : undefined
  const statusClass =
    conn === "CONNECTED"
      ? session?.status === "RUNNING"
        ? "running"
        : "connected"
      : conn.toLowerCase()

  return `
    <div class="header">
      <div class="status ${statusClass}">
        <span class="dot"></span>
        <span>${conn}${session ? ` — ${session.title || session.id}` : ""}</span>
      </div>
      <div class="meta">
        ${state!.serverVersion ? `<span>v${state!.serverVersion}</span>` : ""}
        ${session?.model ? `<span>${session.model}</span>` : ""}
        <button class="btn" data-action="connect">Connect</button>
      </div>
    </div>
  `
}

function renderTimeline(): string {
  const events = state!.timeline.slice(-100)
  if (events.length === 0) {
    return `<div class="panel"><div class="panel-title">Timeline</div><div class="empty">No events yet</div></div>`
  }

  const items = events
    .map((ev) => {
      const time = new Date(ev.timestamp).toLocaleTimeString()
      const icon = eventIcon(ev.type)
      return `
        <div class="event ${ev.severity || ""}" data-file="${ev.filePath || ""}">
          <span class="time">${time}</span>
          <span class="icon">${icon}</span>
          <span class="title">${escapeHtml(ev.title)}</span>
          ${ev.filePath ? `<span class="file">${escapeHtml(ev.filePath)}</span>` : ""}
        </div>
      `
    })
    .join("")

  return `<div class="panel"><div class="panel-title">Timeline (${events.length})</div><div class="events">${items}</div></div>`
}

function renderCurrentAction(): string {
  const tool = state!.activeTool
  if (!tool) {
    return `<div class="panel"><div class="panel-title">Current Action</div><div class="empty">Idle</div></div>`
  }
  const elapsed = ((Date.now() - tool.startedAt) / 1000).toFixed(1)
  return `
    <div class="panel">
      <div class="panel-title">Current Action</div>
      <div class="current-action">
        <div class="tool-name">⚙ ${escapeHtml(tool.toolName)}</div>
        ${tool.filePath ? `<div class="tool-file">${escapeHtml(tool.filePath)}</div>` : ""}
        <div class="tool-elapsed">${elapsed}s</div>
      </div>
    </div>
  `
}

function renderFiles(): string {
  const files = Array.from(state!.files.values()).slice(-20)
  if (files.length === 0) {
    return `<div class="panel"><div class="panel-title">Files</div><div class="empty">No changes</div></div>`
  }

  const items = files
    .map((f) => {
      const icon = f.status === "added" ? "A" : f.status === "deleted" ? "D" : "M"
      return `<div class="file-item" data-file="${escapeHtml(f.path)}"><span class="badge ${f.status}">${icon}</span> ${escapeHtml(f.path)}</div>`
    })
    .join("")

  return `<div class="panel"><div class="panel-title">Files (${files.length})</div>${items}</div>`
}

function renderTodos(): string {
  const todos = state!.todos
  if (!todos || todos.length === 0) {
    return `<div class="panel"><div class="panel-title">TODO</div><div class="empty">No tasks</div></div>`
  }

  const items = todos
    .map((t) => {
      const icon =
        t.status === "completed"
          ? "✓"
          : t.status === "in_progress"
            ? "●"
            : t.status === "cancelled"
              ? "✗"
              : "○"
      return `<div class="todo-item ${t.status}"><span class="icon">${icon}</span> ${escapeHtml(t.content)}</div>`
    })
    .join("")

  return `<div class="panel"><div class="panel-title">TODO (${todos.length})</div>${items}</div>`
}

function renderDiff(): string {
  const diffs = Object.values(state!.diffs || {})
  if (diffs.length === 0) {
    return `<div class="panel"><div class="panel-title">Live Diff</div><div class="empty">No diff</div></div>`
  }

  const items = diffs
    .map((d) => `<div class="diff-file">${escapeHtml(d.filePath)} (+${d.totalAdded} -${d.totalRemoved})</div>`)
    .join("")

  return `<div class="panel"><div class="panel-title">Live Diff</div>${items}</div>`
}

function eventIcon(type: string): string {
  if (type.includes("TOOL_STARTED")) return "⚙"
  if (type.includes("TOOL_FINISHED")) return "✓"
  if (type.includes("TOOL_FAILED")) return "✗"
  if (type.includes("FILE")) return "✎"
  if (type.includes("SESSION")) return "●"
  if (type.includes("PERMISSION")) return "🔑"
  if (type.includes("TODO")) return "☐"
  return "○"
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function bindEvents(): void {
  document.querySelectorAll("[data-action='connect']").forEach((el) => {
    el.addEventListener("click", () => api.postMessage({ type: "connect" }))
  })
  document.querySelectorAll("[data-file]").forEach((el) => {
    el.addEventListener("click", () => {
      const path = el.getAttribute("data-file")
      if (path) api.postMessage({ type: "openFile", path })
    })
  })
}

// Styles injected inline
const style = document.createElement("style")
style.textContent = `
  .header { display: flex; justify-content: space-between; align-items: center; padding: 8px; border-bottom: 1px solid var(--vscode-panel-border); }
  .status { display: flex; align-items: center; gap: 6px; font-weight: 600; }
  .status .dot { width: 8px; height: 8px; border-radius: 50%; }
  .status.connected .dot { background: var(--vscode-charts-green); }
  .status.running .dot { background: var(--vscode-charts-green); animation: pulse 1.5s infinite; }
  .status.error .dot { background: var(--vscode-charts-red); }
  .status.disconnected .dot { background: var(--vscode-disabledForeground); }
  @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
  .meta { display: flex; gap: 8px; align-items: center; font-size: 11px; color: var(--vscode-descriptionForeground); }
  .btn { background: var(--vscode-button-background); color: var(--vscode-button-foreground); border: none; padding: 2px 8px; border-radius: 2px; cursor: pointer; font-size: 11px; }
  .grid { display: grid; grid-template-columns: 1fr 280px; gap: 0; height: calc(100vh - 40px); }
  .col-main, .col-side { overflow-y: auto; }
  .panel { border-bottom: 1px solid var(--vscode-panel-border); }
  .panel-title { padding: 6px 8px; font-weight: 600; font-size: 11px; text-transform: uppercase; color: var(--vscode-descriptionForeground); }
  .events { max-height: 400px; overflow-y: auto; }
  .event { display: grid; grid-template-columns: 60px 20px 1fr; gap: 4px; padding: 3px 8px; cursor: pointer; font-size: 12px; }
  .event:hover { background: var(--vscode-list-hoverBackground); }
  .event.error { color: var(--vscode-charts-red); }
  .event.success { color: var(--vscode-charts-green); }
  .event.warning { color: var(--vscode-charts-yellow); }
  .time { color: var(--vscode-descriptionForeground); font-size: 10px; }
  .icon { text-align: center; }
  .file { color: var(--vscode-textLink-foreground); font-size: 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .current-action { padding: 8px; }
  .tool-name { font-weight: 600; margin-bottom: 4px; }
  .tool-file { color: var(--vscode-textLink-foreground); font-size: 11px; margin-bottom: 4px; }
  .tool-elapsed { color: var(--vscode-descriptionForeground); font-size: 11px; }
  .file-item { padding: 3px 8px; font-size: 12px; cursor: pointer; display: flex; align-items: center; gap: 6px; }
  .file-item:hover { background: var(--vscode-list-hoverBackground); }
  .badge { display: inline-block; width: 16px; text-align: center; font-size: 10px; font-weight: 600; border-radius: 2px; }
  .badge.modified { background: var(--vscode-charts-yellow); color: #000; }
  .badge.added { background: var(--vscode-charts-green); color: #000; }
  .badge.deleted { background: var(--vscode-charts-red); color: #fff; }
  .todo-item { padding: 3px 8px; font-size: 12px; }
  .todo-item.completed { text-decoration: line-through; opacity: 0.6; }
  .todo-item.in_progress { font-weight: 600; }
  .diff-file { padding: 4px 8px; font-size: 11px; color: var(--vscode-textLink-foreground); }
  .empty { padding: 12px 8px; color: var(--vscode-descriptionForeground); font-style: italic; font-size: 12px; }
`
document.head.appendChild(style)
