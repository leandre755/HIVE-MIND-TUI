# Current Project Context — HIVE-MIND-TUI

## 🏆 Major Milestones (Archived Epics)

- [2026-08-28] Extraction and Decoupling of Standalone HIVE-MIND-TUI Terminal User Interface

## 🎯 Objective

Standalone, highly responsive interactive terminal user interface (TUI) for the HIVE-MIND autonomous multi-agent daemon. Built on React 19, Ink 6, and TypeScript with zero runtime coupling to backend daemons. Connects securely via local WebSocket client using `tui-connection.json`.

## 🧠 Decisions Made

- [2026-08-28] Standalone Repository Extraction
  - **Context**: The terminal interface was embedded inside the core HIVE-MIND repository, bloating core daemon dependencies with Ink/React.
  - **Discarded Options**: Monorepo subpackage (retained package linkage and build coupling), HTTP REST polling (inferior UX compared to real-time streaming WebSocket).
  - **Rationale**: Standalone repository allows independent deployment, faster build cycles, and zero dependency footprint on the headless daemon.

- [2026-08-28] Multi-Path Connection Discovery
  - **Context**: TUI must dynamically discover `tui-connection.json` whether running co-located, via environment variables, or across sibling workspaces.
  - **Discarded Options**: Hardcoded file path `process.cwd()/tui-connection.json` only.
  - **Rationale**: Checking `HIVE_CONNECTION_PATH`, `HIVE_MIND_DIR`, sibling `../HIVE-MIND/tui-connection.json`, and local cwd ensures resilient startup in all environments.

- [2026-12-27] Look Up the Connection File in the HIVE-MIND Home
  - **Context**: The core no longer writes `tui-connection.json` in its repository but in `<home>/config`, where `<home>` is `HIVE_HOME_DIR` or `~/.hivemind`.
  - **Discarded Options**: Requiring `HIVE_CONNECTION_PATH` on both sides (manual setup), dropping the older locations (breaks older core versions).
  - **Rationale**: `<home>/config` is checked right after `HIVE_CONNECTION_PATH`, so a stale file left in an old checkout cannot win over the current one.

- [2026-12-29] One Home Folder, `<home>`, for the TUI and the Core
  - **Context**: Half of the TUI wrote to `~/.hivemind`, the other half to `~/.hive-mind`.
  - **Discarded Options**: Renaming the folder only (the TUI would have loaded the secrets of the core from `~/.hivemind/.env`), leaving the old files behind (lost shell history and key bindings).
  - **Rationale**: `src/config/hiveHome.ts` is the only place that knows the folder. It moves the old files once, without replacing any.

- [2026-08-28] Decoupled Static Multi-Family Provider Catalogue
  - **Context**: TUI model dialog and status displays needed model and provider information without loading heavy backend LLM routers.
  - **Discarded Options**: Dynamic backend RPC for static listings, stub mocks.
  - **Rationale**: A rich static catalogue with local env key inspection (`GOOGLE_AI_KEY`, `ANTHROPIC_API_KEY`, etc.) and real-time server synchronization provides instantaneous offline UI and reactive online updates.

## 🌿 Active Branches / Plans

- `standalone-tui-baseline` : Complete standalone operational baseline and test verification.

## 📈 Current Status

- ✅ Done: Git repository initialization, 372 file migration, standalone `safeFs` and error handlers, decoupled provider status, multi-path discovery, docs migration.
- 🔄 In progress: Static analysis and unit test validation.
- ⏳ Pending: End-to-end WebSocket integration with running HIVE-MIND daemon.

## 👉 Next Session Direction

Verify `npm install`, `tsc --noEmit`, and `eslint src/` pass with zero errors.
