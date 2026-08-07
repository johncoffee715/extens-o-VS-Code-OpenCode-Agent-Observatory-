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
exports.StatusBarProvider = void 0;
const vscode = __importStar(require("vscode"));
class StatusBarProvider {
    item;
    unsub;
    constructor(store) {
        this.item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
        this.item.command = "opencodeObservatory.open";
        this.item.text = "$(eye) OpenCode: Disconnected";
        this.item.tooltip = "OpenCode Agent Observatory — click to open";
        this.item.show();
        this.unsub = store.subscribe((state) => {
            switch (state.connection) {
                case "CONNECTED":
                    this.item.text = state.activeTool
                        ? `$(pulse) OpenCode: ${state.activeTool.toolName}`
                        : "$(circle-filled) OpenCode: Connected";
                    this.item.backgroundColor = undefined;
                    break;
                case "CONNECTING":
                case "RECONNECTING":
                    this.item.text = "$(sync~spin) OpenCode: Reconnecting...";
                    this.item.backgroundColor = new vscode.ThemeColor("statusBarItem.warningBackground");
                    break;
                case "ERROR":
                    this.item.text = "$(error) OpenCode: Error";
                    this.item.backgroundColor = new vscode.ThemeColor("statusBarItem.errorBackground");
                    break;
                default:
                    this.item.text = "$(circle-slash) OpenCode: Disconnected";
                    this.item.backgroundColor = undefined;
            }
        });
    }
    dispose() {
        this.item.dispose();
        this.unsub();
    }
}
exports.StatusBarProvider = StatusBarProvider;
//# sourceMappingURL=StatusBarProvider.js.map