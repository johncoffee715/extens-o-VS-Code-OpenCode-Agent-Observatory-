export type AgentEventType = "SESSION_CREATED" | "SESSION_STATUS" | "SESSION_DIFF" | "SESSION_ERROR" | "SESSION_IDLE" | "SESSION_UPDATED" | "SESSION_COMPACTED" | "SESSION_DELETED" | "MESSAGE_UPDATED" | "MESSAGE_REMOVED" | "MESSAGE_PART_UPDATED" | "MESSAGE_PART_REMOVED" | "TOOL_STARTED" | "TOOL_FINISHED" | "TOOL_FAILED" | "FILE_EDITED" | "FILE_CHANGED" | "TODO_UPDATED" | "PERMISSION_REQUESTED" | "PERMISSION_RESOLVED" | "DIAGNOSTIC_UPDATED" | "SERVER_CONNECTED" | "SERVER_DISCONNECTED" | "SERVER_ERROR" | "UNKNOWN_EVENT";
export interface NormalizedAgentEvent {
    id: string;
    timestamp: number;
    sessionId?: string;
    type: AgentEventType;
    source: "opencode";
    severity?: "info" | "success" | "warning" | "error";
    title: string;
    detail?: string;
    filePath?: string;
    toolName?: string;
    durationMs?: number;
    payload?: unknown;
}
export type ConnectionState = "DISCONNECTED" | "CONNECTING" | "CONNECTED" | "RECONNECTING" | "ERROR";
export type SessionStatus = "IDLE" | "RUNNING" | "WAITING" | "ERROR" | "COMPLETED" | "ABORTED" | "DISCONNECTED";
export interface ToolExecution {
    id: string;
    sessionId: string;
    toolName: string;
    startedAt: number;
    finishedAt?: number;
    status: "running" | "success" | "error";
    filePath?: string;
    inputSummary?: string;
    outputSummary?: string;
}
export interface FileState {
    path: string;
    status: "modified" | "added" | "deleted" | "renamed";
    changedAt: number;
    linesAdded?: number;
    linesRemoved?: number;
}
export interface FileDiffState {
    filePath: string;
    hunks: DiffHunk[];
    totalAdded: number;
    totalRemoved: number;
    updatedAt: number;
}
export interface DiffHunk {
    oldStart: number;
    oldLines: number;
    newStart: number;
    newLines: number;
    content: string;
}
export interface TodoItem {
    id: string;
    content: string;
    status: "pending" | "in_progress" | "completed" | "cancelled";
    priority?: "high" | "medium" | "low";
}
export interface PermissionRequest {
    id: string;
    sessionId: string;
    toolName: string;
    description: string;
    input?: unknown;
    requestedAt: number;
    resolved?: boolean;
    response?: "allow" | "deny";
    resolvedAt?: number;
}
export interface DiagnosticState {
    filePath: string;
    line: number;
    message: string;
    severity: "error" | "warning" | "information" | "hint";
    source?: string;
}
export interface SessionState {
    id: string;
    title?: string;
    model?: string;
    status: SessionStatus;
    startedAt: number;
    lastActivityAt: number;
    messages: number;
}
export interface AgentState {
    connection: ConnectionState;
    serverVersion?: string;
    activeSessionId?: string;
    sessions: Map<string, SessionState>;
    timeline: NormalizedAgentEvent[];
    activeTool?: ToolExecution;
    recentTools: ToolExecution[];
    files: Map<string, FileState>;
    diffs: Map<string, FileDiffState>;
    todos: TodoItem[];
    permissions: PermissionRequest[];
    diagnostics: DiagnosticState[];
    lastEventAt?: number;
    error?: string;
}
export interface SerializableAgentState {
    connection: ConnectionState;
    serverVersion?: string;
    activeSessionId?: string;
    sessions: Record<string, SessionState>;
    timeline: NormalizedAgentEvent[];
    activeTool?: ToolExecution;
    recentTools: ToolExecution[];
    files: Record<string, FileState>;
    diffs: Record<string, FileDiffState>;
    todos: TodoItem[];
    permissions: PermissionRequest[];
    diagnostics: DiagnosticState[];
    lastEventAt?: number;
    error?: string;
}
//# sourceMappingURL=EventTypes.d.ts.map