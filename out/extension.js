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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const StateStore_1 = require("./state/StateStore");
const OpenCodeConnection_1 = require("./opencode/OpenCodeConnection");
const ObservatoryViewProvider_1 = require("./providers/ObservatoryViewProvider");
const StatusBarProvider_1 = require("./providers/StatusBarProvider");
const registerCommands_1 = require("./commands/registerCommands");
let connection;
let statusBar;
function activate(context) {
    const outputChannel = vscode.window.createOutputChannel("OpenCode Agent Observatory");
    context.subscriptions.push(outputChannel);
    const store = new StateStore_1.StateStore(outputChannel);
    const getConfig = () => {
        const cfg = vscode.workspace.getConfiguration("opencodeObservatory");
        return {
            url: cfg.get("server.url", "http://127.0.0.1:4096"),
            autoConnect: cfg.get("autoConnect", true),
            autoStartServer: cfg.get("autoStartServer", false),
            debug: cfg.get("debug", false),
        };
    };
    const logFn = (msg) => outputChannel.appendLine(msg);
    connection = new OpenCodeConnection_1.OpenCodeConnection(store, logFn, () => {
        const cfg = getConfig();
        return { url: cfg.url, debug: cfg.debug };
    });
    const provider = new ObservatoryViewProvider_1.ObservatoryViewProvider(context.extensionUri, store, connection);
    context.subscriptions.push(vscode.window.registerWebviewViewProvider("opencodeObservatory.main", provider, {
        webviewOptions: { retainContextWhenHidden: true },
    }));
    statusBar = new StatusBarProvider_1.StatusBarProvider(store);
    context.subscriptions.push(statusBar);
    (0, registerCommands_1.registerCommands)(context, store, connection);
    if (getConfig().autoConnect) {
        connection.connect();
    }
}
function deactivate() {
    connection?.dispose();
    statusBar?.dispose();
}
//# sourceMappingURL=extension.js.map