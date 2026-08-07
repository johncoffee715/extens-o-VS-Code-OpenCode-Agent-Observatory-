import * as vscode from "vscode";
import { StateStore } from "../state/StateStore";
export declare class StatusBarProvider implements vscode.Disposable {
    private item;
    private unsub;
    constructor(store: StateStore);
    dispose(): void;
}
//# sourceMappingURL=StatusBarProvider.d.ts.map