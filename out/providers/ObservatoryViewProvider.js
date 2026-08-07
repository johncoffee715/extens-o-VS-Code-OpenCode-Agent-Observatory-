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
exports.ObservatoryViewProvider = void 0;
const vscode = __importStar(require("vscode"));
class ObservatoryViewProvider {
    extensionUri;
    store;
    connection;
    static viewType = "opencodeObservatory.main";
    view;
    disposables = [];
    constructor(extensionUri, store, connection) {
        this.extensionUri = extensionUri;
        this.store = store;
        this.connection = connection;
    }
    resolveWebviewView(webviewView, _context, _token) {
        this.view = webviewView;
        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this.extensionUri],
        };
        webviewView.webview.html = this.getHtml(webviewView.webview);
        webviewView.webview.onDidReceiveMessage((msg) => this.handleMessage(msg), undefined, this.disposables);
        this.store.subscribe(() => {
            if (this.view) {
                this.view.webview.postMessage({
                    type: "state",
                    state: this.store.toSerializable(),
                });
            }
        });
        if (this.view) {
            this.view.webview.postMessage({
                type: "state",
                state: this.store.toSerializable(),
            });
        }
    }
    async handleMessage(msg) {
        switch (msg.type) {
            case "ready":
                this.view?.webview.postMessage({
                    type: "state",
                    state: this.store.toSerializable(),
                });
                break;
            case "connect":
                await this.connection.connect();
                break;
            case "disconnect":
                this.connection.disconnect();
                break;
            case "selectSession":
                if (typeof msg.sessionId === "string") {
                    await this.connection.selectSession(msg.sessionId);
                }
                break;
            case "abortSession":
                if (typeof msg.sessionId === "string") {
                    await this.connection.abortSession(msg.sessionId);
                }
                break;
            case "openFile":
                if (typeof msg.path === "string") {
                    const uri = vscode.Uri.file(msg.path);
                    await vscode.window.showTextDocument(uri);
                }
                break;
            case "openDiff":
                if (typeof msg.path === "string") {
                    const uri = vscode.Uri.file(msg.path);
                    await vscode.commands.executeCommand("vscode.diff", uri, uri, msg.path);
                }
                break;
        }
    }
    getHtml(webview) {
        const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, "webview", "dist", "app.js"));
        const nonce = getNonce();
        return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';">
  <title>OpenCode Agent Observatory</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: var(--vscode-font-family, system-ui, sans-serif);
      font-size: var(--vscode-font-size, 13px);
      color: var(--vscode-foreground, #cccccc);
      background: var(--vscode-editor-background, #1e1e1e);
      padding: 8px;
    }
    #root { width: 100%; }
  </style>
</head>
<body>
  <div id="root"></div>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
    }
    dispose() {
        for (const d of this.disposables)
            d.dispose();
    }
}
exports.ObservatoryViewProvider = ObservatoryViewProvider;
function getNonce() {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let result = "";
    for (let i = 0; i < 32; i++) {
        result += chars[Math.floor(Math.random() * chars.length)];
    }
    return result;
}
//# sourceMappingURL=ObservatoryViewProvider.js.map