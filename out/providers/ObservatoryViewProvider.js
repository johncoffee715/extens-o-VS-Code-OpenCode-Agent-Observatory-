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
    getHtml(_webview) {
        const nonce = getNonce();
        return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
  <title>OpenCode Agent Observatory</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: var(--vscode-font-family, system-ui, sans-serif); font-size: 13px; color: var(--vscode-foreground, #ccc); background: var(--vscode-editor-background, #1e1e1e); padding: 8px; }
    #root { width: 100%; }
    .header { display: flex; justify-content: space-between; align-items: center; padding: 8px; border-bottom: 1px solid var(--vscode-panel-border); }
    .status { display: flex; align-items: center; gap: 6px; font-weight: 600; }
    .status .dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
    .connected .dot { background: var(--vscode-charts-green); }
    .running .dot { background: var(--vscode-charts-green); animation: pulse 1.5s infinite; }
    .error .dot { background: var(--vscode-charts-red); }
    .disconnected .dot { background: var(--vscode-disabledForeground); }
    @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
    .meta { display: flex; gap: 8px; font-size: 11px; color: var(--vscode-descriptionForeground); align-items: center; }
    .btn { background: var(--vscode-button-background); color: var(--vscode-button-foreground); border: none; padding: 2px 8px; border-radius: 2px; cursor: pointer; font-size: 11px; }
    .grid { display: grid; grid-template-columns: 1fr 260px; gap: 0; min-height: 300px; }
    .col-main,.col-side { overflow-y: auto; }
    .panel { border-bottom: 1px solid var(--vscode-panel-border); }
    .panel-title { padding: 6px 8px; font-weight: 600; font-size: 11px; text-transform: uppercase; color: var(--vscode-descriptionForeground); }
    .events { max-height: 300px; overflow-y: auto; }
    .event { display: grid; grid-template-columns: 55px 18px 1fr; gap: 4px; padding: 3px 8px; cursor: pointer; font-size: 12px; }
    .event:hover { background: var(--vscode-list-hoverBackground); }
    .event.error { color: var(--vscode-charts-red); }
    .event.success { color: var(--vscode-charts-green); }
    .event.warning { color: var(--vscode-charts-yellow); }
    .time { color: var(--vscode-descriptionForeground); font-size: 10px; }
    .file { color: var(--vscode-textLink-foreground); font-size: 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .current-action { padding: 8px; }
    .tool-name { font-weight: 600; margin-bottom: 4px; }
    .tool-file { color: var(--vscode-textLink-foreground); font-size: 11px; }
    .tool-elapsed { color: var(--vscode-descriptionForeground); font-size: 11px; }
    .file-item { padding: 3px 8px; font-size: 12px; cursor: pointer; display: flex; gap: 6px; align-items: center; }
    .file-item:hover { background: var(--vscode-list-hoverBackground); }
    .badge { display: inline-block; width: 16px; text-align: center; font-size: 10px; font-weight: 600; border-radius: 2px; }
    .badge.modified { background: var(--vscode-charts-yellow); color: #000; }
    .badge.added { background: var(--vscode-charts-green); color: #000; }
    .badge.deleted { background: var(--vscode-charts-red); color: #fff; }
    .todo-item { padding: 3px 8px; font-size: 12px; }
    .todo-item.completed { text-decoration: line-through; opacity: .6; }
    .todo-item.in_progress { font-weight: 600; }
    .empty { padding: 12px 8px; color: var(--vscode-descriptionForeground); font-style: italic; font-size: 12px; }
  </style>
</head>
<body>
  <div id="root"><div class="empty">Connecting to OpenCode...</div></div>
  <script nonce="${nonce}">
    (function(){
      var api = acquireVsCodeApi();
      var state = null;
      var statusMap = {CONNECTED:'connected',CONNECTING:'disconnected',RECONNECTING:'disconnected',ERROR:'error',DISCONNECTED:'disconnected'};

      window.addEventListener('message', function(ev){
        var msg = ev.data;
        if(msg.type==='state'){ state=msg.state; render(); }
      });

      api.postMessage({type:'ready'});

      function esc(t){return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
      function icon(type){
        if(type.indexOf('TOOL_STARTED')>=0)return '\u2699';
        if(type.indexOf('TOOL_FINISHED')>=0)return '\u2713';
        if(type.indexOf('TOOL_FAILED')>=0)return '\u2717';
        if(type.indexOf('FILE')>=0)return '\u270E';
        if(type.indexOf('SESSION')>=0)return '\u25CF';
        if(type.indexOf('PERMISSION')>=0)return '\uD83D\uDD11';
        if(type.indexOf('TODO')>=0)return '\u2610';
        return '\u25CB';
      }

      function render(){
        var r=document.getElementById('root');
        if(!r||!state)return;
        var conn=state.connection||'DISCONNECTED';
        var sc=statusMap[conn]||'disconnected';
        var sid=state.activeSessionId;
        var sess=sid&&state.sessions?state.sessions[sid]:null;
        var sLabel=conn+(sess?' \u2014 '+(sess.title||sess.id):'');

        var html='<div class="header"><div class="status '+sc+'"><span class="dot"></span><span>'+esc(sLabel)+'</span></div>';
        html+='<div class="meta">';
        if(state.serverVersion)html+='<span>v'+esc(state.serverVersion)+'</span>';
        if(sess&&sess.model)html+='<span>'+esc(sess.model)+'</span>';
        html+='<button class="btn" onclick="postMsg({type:\\'connect\\'})">Connect</button>';
        html+='</div></div>';

        html+='<div class="grid"><div class="col-main">';

        // Timeline
        var evts=(state.timeline||[]).slice(-100);
        html+='<div class="panel"><div class="panel-title">Timeline ('+evts.length+')</div><div class="events">';
        if(evts.length===0){html+='<div class="empty">No events yet</div>';}
        else{for(var i=evts.length-1;i>=0;i--){var e=evts[i];var t=new Date(e.timestamp);var ts=t.getHours().toString().padStart(2,'0')+':'+t.getMinutes().toString().padStart(2,'0')+':'+t.getSeconds().toString().padStart(2,'0');
        html+='<div class="event '+(e.severity||'')+'"><span class="time">'+ts+'</span><span style="text-align:center">'+icon(e.type)+'</span><span>'+esc(e.title)+'</span></div>';}}
        html+='</div></div>';

        // Diff
        var diffs=state.diffs?Object.values(state.diffs):[];
        html+='<div class="panel"><div class="panel-title">Live Diff</div>';
        if(diffs.length===0){html+='<div class="empty">No diff</div>';}
        else{for(var d=0;d<diffs.length;d++){html+='<div style="padding:4px 8px;font-size:11px;color:var(--vscode-textLink-foreground)">'+esc(diffs[d].filePath)+' (+'+diffs[d].totalAdded+' -'+diffs[d].totalRemoved+')</div>';}}
        html+='</div></div>';

        // Right column
        html+='<div class="col-side">';

        // Current Action
        var tool=state.activeTool;
        html+='<div class="panel"><div class="panel-title">Current Action</div>';
        if(tool){var el=((Date.now()-tool.startedAt)/1000).toFixed(1);
        html+='<div class="current-action"><div class="tool-name">\u2699 '+esc(tool.toolName)+'</div>';
        if(tool.filePath)html+='<div class="tool-file">'+esc(tool.filePath)+'</div>';
        html+='<div class="tool-elapsed">'+el+'s</div></div>';}
        else{html+='<div class="empty">Idle</div>';}
        html+='</div>';

        // Files
        var files=state.files?Object.values(state.files).slice(-15):[];
        html+='<div class="panel"><div class="panel-title">Files ('+files.length+')</div>';
        if(files.length===0){html+='<div class="empty">No changes</div>';}
        else{for(var f=0;f<files.length;f++){var fi=files[f];var bc=fi.status==='added'?'added':fi.status==='deleted'?'deleted':'modified';var lc=fi.status==='added'?'A':fi.status==='deleted'?'D':'M';
        html+='<div class="file-item" onclick="postMsg({type:\\'openFile\\',path:\\''+esc(fi.path).replace(/'/g,"\\\\'")+'\\'})"><span class="badge '+bc+'">'+lc+'</span> '+esc(fi.path)+'</div>';}}
        html+='</div>';

        // TODO
        var todos=state.todos||[];
        html+='<div class="panel"><div class="panel-title">TODO ('+todos.length+')</div>';
        if(todos.length===0){html+='<div class="empty">No tasks</div>';}
        else{for(var t=0;t<todos.length;t++){var td=todos[t];var ti=td.status==='completed'?'\u2713':td.status==='in_progress'?'\u25CF':td.status==='cancelled'?'\u2717':'\u25CB';
        html+='<div class="todo-item '+(td.status||'')+'"><span>'+ti+'</span> '+esc(td.content)+'</div>';}}
        html+='</div></div></div>';

        r.innerHTML=html;
      }

      window.postMsg=function(m){api.postMessage(m);};
    })();
  </script>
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