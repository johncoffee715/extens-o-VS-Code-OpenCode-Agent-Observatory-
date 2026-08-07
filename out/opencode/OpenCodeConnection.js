"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenCodeConnection = void 0;
const EventNormalizer_1 = require("../events/EventNormalizer");
const EventBatcher_1 = require("../events/EventBatcher");
const Redactor_1 = require("../security/Redactor");
class OpenCodeConnection {
    client = null;
    eventSource = null;
    store;
    logFn;
    batcher;
    reconnectTimer = null;
    reconnectDelay = 1000;
    maxReconnectDelay = 30000;
    disposed = false;
    url;
    debug;
    constructor(store, logFn, getConfig) {
        this.store = store;
        this.logFn = logFn;
        const cfg = getConfig();
        this.url = cfg.url;
        this.debug = cfg.debug;
        this.batcher = new EventBatcher_1.EventBatcher((events) => {
            this.store.addEventsBatch(events);
            for (const ev of events)
                this.handleEvent(ev);
        });
    }
    get isConnected() {
        return this.store.getState().connection === "CONNECTED";
    }
    async connect() {
        if (this.disposed)
            return;
        this.store.setConnection("CONNECTING");
        this.log(`Connecting to ${this.url}...`);
        try {
            const sdk = await import("@opencode-ai/sdk");
            const createClient = sdk.createOpencodeClient || sdk.default?.createOpencodeClient;
            if (!createClient)
                throw new Error("SDK createOpencodeClient not found");
            this.client = createClient({ baseUrl: this.url });
            const health = await this.client.global.health();
            if (!health.data?.healthy)
                throw new Error("Server unhealthy");
            this.store.setServerVersion(health.data.version || "unknown");
            this.store.setConnection("CONNECTED");
            this.reconnectDelay = 1000;
            this.log(`Connected — v${health.data.version}`);
            await this.loadSessions();
            this.startSSE();
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            this.log(`Connection failed: ${(0, Redactor_1.redactSecrets)(msg)}`);
            if (this.store.getState().connection !== "CONNECTED") {
                this.store.setConnection("RECONNECTING");
            }
            this.scheduleReconnect();
        }
    }
    disconnect() {
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }
        this.stopSSE();
        this.store.setConnection("DISCONNECTED");
        this.store.setError(undefined);
    }
    async reconnect() {
        this.disposed = false;
        this.stopSSE();
        await this.connect();
    }
    scheduleReconnect() {
        if (this.disposed)
            return;
        this.reconnectTimer = setTimeout(async () => {
            if (this.disposed)
                return;
            this.log(`Reconnecting (delay ${this.reconnectDelay}ms)...`);
            this.store.setConnection("RECONNECTING");
            await this.connect();
        }, this.reconnectDelay);
        this.reconnectDelay = Math.min(this.reconnectDelay * 2, this.maxReconnectDelay);
    }
    async loadSessions() {
        if (!this.client)
            return;
        try {
            const res = await this.client.session.list();
            const sessions = (res.data || []).map((s) => ({
                id: s.id,
                title: s.title || s.id,
                model: s.modelID || s.model,
                status: s.status || "IDLE",
                startedAt: s.createdAt ? new Date(s.createdAt).getTime() : Date.now(),
                lastActivityAt: s.updatedAt ? new Date(s.updatedAt).getTime() : Date.now(),
                messages: s.messages || 0,
            }));
            this.store.setSessions(sessions);
        }
        catch (err) {
            this.log(`Failed to load sessions: ${err}`);
        }
    }
    startSSE() {
        if (typeof EventSource === "undefined") {
            this.log("EventSource not available");
            return;
        }
        this.eventSource = new EventSource(`${this.url}/event`);
        this.eventSource.onmessage = (ev) => {
            try {
                const raw = JSON.parse(ev.data);
                const normalized = (0, EventNormalizer_1.normalizeEvent)(raw, this.store.getState().activeSessionId);
                if (normalized) {
                    this.batcher.push(normalized);
                    if (this.debug)
                        this.log(`[SSE] ${normalized.type}: ${normalized.title}`);
                }
            }
            catch { /* parse error */ }
        };
        this.eventSource.onerror = () => {
            this.log("SSE connection lost");
            this.stopSSE();
            this.scheduleReconnect();
        };
    }
    stopSSE() {
        if (this.eventSource) {
            this.eventSource.close();
            this.eventSource = null;
        }
    }
    handleEvent(event) {
        const props = event.payload || {};
        switch (event.type) {
            case "TOOL_STARTED": {
                const tool = {
                    id: event.id, sessionId: event.sessionId || "",
                    toolName: event.toolName || "unknown", startedAt: event.timestamp,
                    status: "running", filePath: event.filePath,
                };
                this.store.setToolRunning(tool);
                break;
            }
            case "TOOL_FINISHED":
            case "TOOL_FAILED":
                this.store.setToolFinished(event.id, event.type === "TOOL_FAILED" ? "error" : "success");
                break;
            case "FILE_EDITED":
            case "FILE_CHANGED":
                if (event.filePath) {
                    this.store.setFile({ path: event.filePath, status: "modified", changedAt: event.timestamp });
                }
                break;
            case "TODO_UPDATED":
                if (Array.isArray(props.todos))
                    this.store.setTodos(props.todos);
                break;
            case "PERMISSION_REQUESTED": {
                const req = {
                    id: event.id, sessionId: event.sessionId || "",
                    toolName: event.toolName || "unknown", description: event.detail || "Permission required",
                    input: props.input, requestedAt: event.timestamp,
                };
                this.store.addPermission(req);
                break;
            }
            case "SESSION_CREATED":
            case "SESSION_UPDATED":
            case "SESSION_IDLE":
            case "SESSION_ERROR":
                this.loadSessions();
                break;
        }
    }
    async abortSession(sessionId) {
        if (!this.client)
            return;
        try {
            await this.client.session.abort({ path: { id: sessionId } });
        }
        catch (err) {
            this.log(`Abort failed: ${err}`);
        }
    }
    async selectSession(sessionId) {
        this.store.setActiveSession(sessionId);
    }
    log(msg) { this.logFn(`[Observatory] ${msg}`); }
    dispose() {
        this.disposed = true;
        this.batcher.dispose();
        this.disconnect();
    }
}
exports.OpenCodeConnection = OpenCodeConnection;
//# sourceMappingURL=OpenCodeConnection.js.map