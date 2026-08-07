import * as vscode from "vscode";
import type { AgentState, ConnectionState, NormalizedAgentEvent, SessionState, ToolExecution, FileState, TodoItem, PermissionRequest, DiagnosticState } from "../events/EventTypes";
type Listener = (state: AgentState) => void;
export declare class StateStore {
    private state;
    private listeners;
    private outputChannel?;
    constructor(outputChannel?: vscode.OutputChannel);
    getState(): AgentState;
    subscribe(listener: Listener): () => void;
    private notify;
    setConnection(connection: ConnectionState): void;
    setServerVersion(version: string): void;
    setError(error: string | undefined): void;
    setSessions(sessions: SessionState[]): void;
    updateSession(session: SessionState): void;
    removeSession(id: string): void;
    setActiveSession(id: string): void;
    addEvent(event: NormalizedAgentEvent): void;
    flushEvents(): void;
    addEventsBatch(events: NormalizedAgentEvent[]): void;
    clearTimeline(): void;
    cleanup(maxAgeMs?: number): void;
    setToolRunning(tool: ToolExecution): void;
    setToolFinished(toolId: string, status: "success" | "error"): void;
    setFile(file: FileState): void;
    setTodos(todos: TodoItem[]): void;
    addPermission(req: PermissionRequest): void;
    resolvePermission(id: string, response: "allow" | "deny"): void;
    setDiagnostics(diagnostics: DiagnosticState[]): void;
    toSerializable(): Record<string, unknown>;
}
export {};
//# sourceMappingURL=StateStore.d.ts.map