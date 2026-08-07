"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeEvent = normalizeEvent;
let eventCounter = 0;
function generateId() {
    return `evt_${Date.now()}_${++eventCounter}`;
}
const EVENT_MAP = {
    "session.created": "SESSION_CREATED",
    "session.status": "SESSION_STATUS",
    "session.diff": "SESSION_DIFF",
    "session.error": "SESSION_ERROR",
    "session.idle": "SESSION_IDLE",
    "session.updated": "SESSION_UPDATED",
    "session.compacted": "SESSION_COMPACTED",
    "session.deleted": "SESSION_DELETED",
    "message.updated": "MESSAGE_UPDATED",
    "message.removed": "MESSAGE_REMOVED",
    "message.part.updated": "MESSAGE_PART_UPDATED",
    "message.part.removed": "MESSAGE_PART_REMOVED",
    "tool.execute.before": "TOOL_STARTED",
    "tool.execute.after": "TOOL_FINISHED",
    "file.edited": "FILE_EDITED",
    "file.watcher.updated": "FILE_CHANGED",
    "todo.updated": "TODO_UPDATED",
    "permission.asked": "PERMISSION_REQUESTED",
    "permission.replied": "PERMISSION_RESOLVED",
    "lsp.client.diagnostics": "DIAGNOSTIC_UPDATED",
    "lsp.updated": "DIAGNOSTIC_UPDATED",
};
function severityFor(type) {
    switch (type) {
        case "SESSION_ERROR":
        case "TOOL_FAILED":
        case "SERVER_ERROR":
            return "error";
        case "TOOL_FINISHED":
        case "SESSION_IDLE":
        case "SESSION_CREATED":
            return "success";
        case "PERMISSION_REQUESTED":
            return "warning";
        default:
            return "info";
    }
}
function titleFor(type, props) {
    switch (type) {
        case "TOOL_STARTED":
            return `⚙ ${props.name || "tool"}`;
        case "TOOL_FINISHED":
            return `✓ ${props.name || "tool"}`;
        case "TOOL_FAILED":
            return `✗ ${props.name || "tool"}`;
        case "FILE_EDITED":
        case "FILE_CHANGED":
            return `✎ ${props.path || "file"}`;
        case "SESSION_CREATED":
            return "Session started";
        case "SESSION_IDLE":
            return "Session idle";
        case "SESSION_ERROR":
            return `Error: ${props.message || "unknown"}`;
        case "PERMISSION_REQUESTED":
            return `🔑 Permission: ${props.tool || "unknown"}`;
        case "TODO_UPDATED":
            return "TODO updated";
        case "DIAGNOSTIC_UPDATED":
            return "Diagnostics updated";
        default:
            return type.replace(/\./g, " ");
    }
}
function normalizeEvent(raw, sessionId) {
    try {
        if (!raw || typeof raw.type !== "string")
            return null;
        const mappedType = EVENT_MAP[raw.type];
        if (!mappedType)
            return null;
        const props = (raw.properties && typeof raw.properties === "object") ? raw.properties : {};
        const timestamp = typeof raw.timestamp === "number" ? raw.timestamp : Date.now();
        return {
            id: generateId(),
            timestamp,
            sessionId: typeof raw.sessionID === "string" ? raw.sessionID : sessionId,
            type: mappedType,
            source: "opencode",
            severity: severityFor(mappedType),
            title: titleFor(mappedType, props),
            detail: typeof props.message === "string" ? props.message : undefined,
            filePath: typeof props.path === "string" ? props.path : undefined,
            toolName: typeof props.name === "string" ? props.name : undefined,
            durationMs: typeof props.duration === "number" ? props.duration : undefined,
            payload: props,
        };
    }
    catch {
        return null;
    }
}
//# sourceMappingURL=EventNormalizer.js.map