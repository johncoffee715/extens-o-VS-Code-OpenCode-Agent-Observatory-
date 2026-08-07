"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerCommands = registerCommands;
const vscode = __importStar(require("vscode"));
function registerCommands(context, store, connection) {
    context.subscriptions.push(vscode.commands.registerCommand("opencodeObservatory.connect", () => connection.connect()), vscode.commands.registerCommand("opencodeObservatory.disconnect", () => connection.disconnect()), vscode.commands.registerCommand("opencodeObservatory.reconnect", () => connection.reconnect()), vscode.commands.registerCommand("opencodeObservatory.refresh", async () => {
        const state = store.getState();
        if (state.activeSessionId) {
            store.setActiveSession(state.activeSessionId);
        }
    }), vscode.commands.registerCommand("opencodeObservatory.clearTimeline", () => store.clearTimeline()), vscode.commands.registerCommand("opencodeObservatory.selectSession", async () => {
        const state = store.getState();
        const sessions = Array.from(state.sessions.values());
        if (sessions.length === 0) {
            vscode.window.showInformationMessage("No sessions available");
            return;
        }
        const picked = await vscode.window.showQuickPick(sessions.map((s) => ({
            label: s.title || s.id,
            description: s.model,
            detail: s.status,
            id: s.id,
        })), { placeHolder: "Select a session" });
        if (picked) {
            await connection.selectSession(picked.id);
        }
    }), vscode.commands.registerCommand("opencodeObservatory.abortSession", async () => {
        const state = store.getState();
        if (state.activeSessionId) {
            const confirm = await vscode.window.showWarningMessage("Abort current session?", "Abort", "Cancel");
            if (confirm === "Abort") {
                await connection.abortSession(state.activeSessionId);
            }
        }
    }), vscode.commands.registerCommand("opencodeObservatory.openDiff", () => {
        vscode.commands.executeCommand("workbench.action.terminal.toggleTerminal");
    }), vscode.commands.registerCommand("opencodeObservatory.open", () => {
        vscode.commands.executeCommand("opencodeObservatory.main.focus");
    }));
}
//# sourceMappingURL=registerCommands.js.map