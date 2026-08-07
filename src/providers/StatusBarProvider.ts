import * as vscode from "vscode"
import { StateStore } from "../state/StateStore"

export class StatusBarProvider implements vscode.Disposable {
  private item: vscode.StatusBarItem
  private unsub: () => void

  constructor(store: StateStore) {
    this.item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100)
    this.item.command = "opencodeObservatory.open"
    this.item.text = "$(eye) OpenCode: Disconnected"
    this.item.tooltip = "OpenCode Agent Observatory — click to open"
    this.item.show()

    this.unsub = store.subscribe((state) => {
      switch (state.connection) {
        case "CONNECTED":
          this.item.text = state.activeTool
            ? `$(pulse) OpenCode: ${state.activeTool.toolName}`
            : "$(circle-filled) OpenCode: Connected"
          this.item.backgroundColor = undefined
          break
        case "CONNECTING":
        case "RECONNECTING":
          this.item.text = "$(sync~spin) OpenCode: Reconnecting..."
          this.item.backgroundColor = new vscode.ThemeColor("statusBarItem.warningBackground")
          break
        case "ERROR":
          this.item.text = "$(error) OpenCode: Error"
          this.item.backgroundColor = new vscode.ThemeColor("statusBarItem.errorBackground")
          break
        default:
          this.item.text = "$(circle-slash) OpenCode: Disconnected"
          this.item.backgroundColor = undefined
      }
    })
  }

  dispose(): void {
    this.item.dispose()
    this.unsub()
  }
}
