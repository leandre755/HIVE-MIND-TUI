# 🐝 HIVE-MIND-TUI

Standalone Interactive Terminal User Interface (TUI) for the **HIVE-MIND** autonomous multi-agent daemon.

Built with **React 19**, **Ink 6**, and **TypeScript**.

---

## 🌟 Overview

`HIVE-MIND-TUI` is a decoupled, full-featured terminal client that connects directly to the headless HIVE-MIND Core daemon via a secure local WebSocket transport. It delivers a rich, highly responsive terminal workspace with interactive chat, real-time agent tracking, tool approval workflows, themes, model dialogs, and session browsing.

---

## 🚀 Quick Start

### 1. Installation
```bash
npm install
```

### 2. Launch
Ensure the HIVE-MIND core daemon is running (which generates `tui-connection.json`), then start the TUI:
```bash
npm start
```

Or for development with live reload:
```bash
npm run dev
```

---

## 🏗️ Architecture & Protocols

### WebSocket Connection Protocol
The TUI client (`HiveCoreConnection`) discovers and loads `tui-connection.json` using the following search order:
1. `process.env.HIVE_CONNECTION_PATH` (explicit path)
2. `<home>/config/tui-connection.json`, where `<home>` is `process.env.HIVE_HOME_DIR` or `~/.hivemind` (where the HIVE-MIND core writes it)
3. `process.env.HIVE_MIND_DIR/tui-connection.json` (older HIVE-MIND versions, like the two below)
4. `../HIVE-MIND/tui-connection.json` (sibling repository)
5. `./tui-connection.json` (current working directory)

If you set `HIVE_HOME_DIR` or `HIVE_CONNECTION_PATH` for the core, set the same value for the TUI.

The file contains:
```json
{
  "host": "127.0.0.1",
  "port": 5001,
  "token": "<uuid-v4>"
}
```

Upon establishing a WebSocket connection to `ws://127.0.0.1:<port>`, the TUI authenticates with:
```json
{
  "type": "auth",
  "token": "<uuid-v4>"
}
```

### Files of the TUI
The TUI keeps its settings, key bindings, shell history and sessions in `<home>`, next to the files of the core. It never reads `<home>/.env`, which holds the secrets of the core. Files left in `~/.hive-mind` by older versions are moved to `<home>` at startup, except an old `.env`, which is no longer read.

### Decoupled Subsystems
- **Provider Catalogue**: Standalone static multi-family catalog (`Google Gemini`, `Anthropic Claude`, `OpenAI GPT`, `Mistral`, `Groq`, `DeepSeek`, `Ollama`, etc.) with local environment variable detection (`GOOGLE_AI_KEY`, `ANTHROPIC_API_KEY`, etc.) and real-time server status synchronization.
- **Safe Filesystem**: Integrated `safeFs` utility protecting all filesystem I/O operations against path traversal attacks.
- **Interactive UI**: Over 120 components, 19 React contexts, 73 custom hooks, and 26 builtin themes (dark, light, no-color).

---

## 🛠️ Scripts

- `npm start` : Start the TUI application
- `npm run dev` : Start in watch mode with tsx
- `npm run build` : Run TypeScript compiler checks (`tsc --noEmit`)
- `npm run lint` : Run ESLint static analysis
- `npm run lint:fix` : Auto-fix ESLint issues
- `npm test` : Run unit test suites

---

## 📜 License
MIT
