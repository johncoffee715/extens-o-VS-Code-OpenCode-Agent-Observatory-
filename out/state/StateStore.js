"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StateStore = void 0;
const MAX_TIMELINE = 5000;
const MAX_RECENT_TOOLS = 50;
class StateStore {
    state = {
        connection: "DISCONNECTED",
        sessions: new Map(),
        timeline: [],
        recentTools: [],
        files: new Map(),
        diffs: new Map(),
        todos: [],
        permissions: [],
        diagnostics: [],
    };
    listeners = new Set();
    outputChannel;
    constructor(outputChannel) {
        this.outputChannel = outputChannel;
    }
    getState() {
        return this.state;
    }
    subscribe(listener) {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }
    notify() {
        for (const listener of this.listeners) {
            try {
                listener(this.state);
            }
            catch {
                // subscriber error — ignore
            }
        }
    }
    setConnection(connection) {
        this.state.connection = connection;
        this.notify();
    }
    setServerVersion(version) {
        this.state.serverVersion = version;
        this.notify();
    }
    setError(error) {
        this.state.error = error;
        this.notify();
    }
    // Sessions
    setSessions(sessions) {
        this.state.sessions.clear();
        for (const s of sessions) {
            this.state.sessions.set(s.id, s);
        }
        this.notify();
    }
    updateSession(session) {
        this.state.sessions.set(session.id, session);
        if (!this.state.activeSessionId) {
            this.state.activeSessionId = session.id;
        }
        this.notify();
    }
    removeSession(id) {
        this.state.sessions.delete(id);
        if (this.state.activeSessionId === id) {
            this.state.activeSessionId = this.state.sessions.keys().next().value;
        }
        this.notify();
    }
    setActiveSession(id) {
        this.state.activeSessionId = id;
        this.notify();
    }
    addEvent(event) {
        this.state.timeline.push(event);
        if (this.state.timeline.length > MAX_TIMELINE) {
            this.state.timeline = this.state.timeline.slice(-MAX_TIMELINE);
        }
        this.state.lastEventAt = event.timestamp;
    }
    flushEvents() {
        this.notify();
    }
    addEventsBatch(events) {
        for (const ev of events) {
            this.state.timeline.push(ev);
            this.state.lastEventAt = ev.timestamp;
        }
        if (this.state.timeline.length > MAX_TIMELINE) {
            this.state.timeline = this.state.timeline.slice(-MAX_TIMELINE);
        }
        this.notify();
    }
    clearTimeline() {
        this.state.timeline = [];
        this.notify();
    }
    cleanup(maxAgeMs = 300_000) {
        const cutoff = Date.now() - maxAgeMs;
        for (const [path, file] of this.state.files) {
            if (file.changedAt < cutoff)
                this.state.files.delete(path);
        }
        for (const [path, diff] of this.state.diffs) {
            if (diff.updatedAt < cutoff)
                this.state.diffs.delete(path);
        }
        this.state.permissions = this.state.permissions.filter((p) => p.requestedAt > cutoff || !p.resolved);
    }
    // Tools
    setToolRunning(tool) {
        this.state.activeTool = tool;
        this.notify();
    }
    setToolFinished(toolId, status) {
        if (this.state.activeTool?.id === toolId) {
            this.state.activeTool.finishedAt = Date.now();
            this.state.activeTool.status = status;
            this.state.recentTools.unshift(this.state.activeTool);
            if (this.state.recentTools.length > MAX_RECENT_TOOLS) {
                this.state.recentTools = this.state.recentTools.slice(0, MAX_RECENT_TOOLS);
            }
            this.state.activeTool = undefined;
        }
        this.notify();
    }
    // Files
    setFile(file) {
        this.state.files.set(file.path, file);
        this.notify();
    }
    // Todos
    setTodos(todos) {
        this.state.todos = todos;
        this.notify();
    }
    // Permissions
    addPermission(req) {
        this.state.permissions.unshift(req);
        this.notify();
    }
    resolvePermission(id, response) {
        const perm = this.state.permissions.find((p) => p.id === id);
        if (perm) {
            perm.resolved = true;
            perm.response = response;
            perm.resolvedAt = Date.now();
        }
        this.notify();
    }
    // Diagnostics
    setDiagnostics(diagnostics) {
        this.state.diagnostics = diagnostics;
        this.notify();
    }
    // Serialization for webview
    toSerializable() {
        return {
            connection: this.state.connection,
            serverVersion: this.state.serverVersion,
            activeSessionId: this.state.activeSessionId,
            sessions: Object.fromEntries(this.state.sessions),
            timeline: this.state.timeline,
            activeTool: this.state.activeTool,
            recentTools: this.state.recentTools,
            files: Object.fromEntries(this.state.files),
            diffs: Object.fromEntries(this.state.diffs),
            todos: this.state.todos,
            permissions: this.state.permissions,
            diagnostics: this.state.diagnostics,
            lastEventAt: this.state.lastEventAt,
            error: this.state.error,
        };
    }
}
exports.StateStore = StateStore;
//# sourceMappingURL=StateStore.js.map