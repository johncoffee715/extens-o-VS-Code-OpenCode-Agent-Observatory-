# OpenCode Agent Observatory

Real-time observability layer for OpenCode agent sessions inside VS Code.

## Features

- **Live Timeline** — watch agent events in real-time
- **Tool Monitor** — see which tool is running and for how long
- **File Activity** — track which files are being modified
- **Session Status** — connection state, model, duration
- **Live Diff** — view changes as they happen
- **TODO Panel** — track task progress
- **Permission Requests** — approve/deny agent actions
- **Status Bar** — quick glance at agent state

## Requirements

- VS Code 1.100+
- OpenCode server running on `http://127.0.0.1:4096`

## Quick Start

1. Install the extension
2. Start OpenCode server: `opencode serve`
3. The Observatory auto-connects

## Configuration

| Setting | Default | Description |
|---------|---------|-------------|
| `opencodeObservatory.server.url` | `http://127.0.0.1:4096` | OpenCode server URL |
| `opencodeObservatory.autoConnect` | `true` | Auto-connect on startup |
| `opencodeObservatory.debug` | `false` | Enable debug logging |

## Commands

| Command | Description |
|---------|-------------|
| `OpenCode: Open Observatory` | Open the main panel |
| `OpenCode: Connect` | Connect to OpenCode |
| `OpenCode: Disconnect` | Disconnect |
| `OpenCode: Reconnect` | Reconnect |
| `OpenCode: Select Session` | Pick a session |
| `OpenCode: Abort Session` | Abort current session |
| `OpenCode: Clear Timeline` | Clear event history |

## Build

```bash
npm install
npm run compile        # compile extension
cd webview && npm install && npm run build  # compile webview
npm run package        # create .vsix
```

## Development

```bash
npm run watch          # watch extension
cd webview && npm run watch  # watch webview
```

Then press F5 in VS Code to launch Extension Development Host.

## License

MIT
