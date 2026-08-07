import * as vscode from "vscode";
import { StateStore } from "../state/StateStore";
import { OpenCodeConnection } from "../opencode/OpenCodeConnection";
export declare class ObservatoryViewProvider implements vscode.WebviewViewProvider {
    private readonly extensionUri;
    private readonly store;
    private readonly connection;
    static readonly viewType = "opencodeObservatory.main";
    private view?;
    private disposables;
    constructor(extensionUri: vscode.Uri, store: StateStore, connection: OpenCodeConnection);
    resolveWebviewView(webviewView: vscode.WebviewView, _context: vscode.WebviewViewResolveContext, _token: vscode.CancellationToken): void;
    private handleMessage;
    private getHtml;
    dispose(): void;
}
//# sourceMappingURL=ObservatoryViewProvider.d.ts.map