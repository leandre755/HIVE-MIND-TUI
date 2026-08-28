# Audit Gemini/Google — src/tui/ (READ-ONLY)

> Résultat du scan par 5 sous-agents. Aucune modification effectuée.
> Généré le 2026-07-15.

---

## Statistiques Globales

| Catégorie | Occurrences | Fichiers |
|-----------|:-----------:|:--------:|
| `gemini` / `Gemini` / `GEMINI` | ~145 | 35+ |
| `google` / `Google` / `GOOGLE` | ~50 | 15+ |
| `OAuth` / `LOGIN_WITH_GOOGLE` | 12 | 6 |
| `vertex` / `vertexai` | 3 | 2 |
| `gcloud` | 1 | 1 |
| `.geminiignore` | 3 | 1 |
| URLs `google-gemini` / `googleapis` | 6 | 5 |
| **TOTAL** | **~220** | **~45 fichiers** |

---

## 1. src/tui/ui/components/ (36 hits, 12 fichiers)

### VoiceModelDialog.tsx — **22 hits** (LE PLUS CONTAMINÉ)
- L19: `type DialogView = 'tts' | 'stt' | 'gemini-voice'`
- L21: `const GEMINI_VOICES = [`
- L40: `currentGeminiVoice`
- L47,74,169,189: `'gemini-voice'` string literals
- L72-73: Comment + check `currentTtsProvider === 'gemini'`
- L84: `'experimental.voice.geminiVoice'` settings path
- L99-102: `value: 'gemini'`, `title: 'Gemini Voice Cloud'`, description Google Cloud
- L106: `title: 'Google TTS (Fallback)'`
- L123-126: `'gemini-live'`, `'Gemini Live STT'`, description Gemini Live
- L134,154-155: `GEMINI_VOICES`, `currentGeminiVoice`

### UserIdentity.tsx — 2 hits
- L25: `getCachedGoogleAccount()`
- L47: `AuthType.LOGIN_WITH_GOOGLE`

### Footer.tsx — 2 hits
- L232: `AuthType.LOGIN_WITH_GOOGLE`
- L330: `getCachedGoogleAccount()`

### InputPrompt.tsx — 1 hit (comment)
- L98: URL `github.com/google-gemini/gemini-cli/issues/3763`

### ShellInputPrompt.tsx — 1 hit (comment)
- L54: URL `github.com/google-gemini/gemini-cli/pull/17438`

### StatusDisplay.tsx — 1 hit
- L26: `process.env['GEMINI_SYSTEM_MD']`

### ModelDialog.tsx — 1 hit
- L25: default `'gemini-2.0-flash'`

### AgentConfigDialog.tsx — 1 hit (help text)
- L45: `"e.g., 'gemini-2.5-flash'"`

### FooterConfigDialog.tsx — 1 hit (mock)
- L102: `gemini-2.5-pro`

### shared/text-buffer.ts — 1 hit
- L2925: tmp dir prefix `'gemini-edit-'`

### StatsDisplay.tsx, ModelStatsDisplay.tsx, AboutBox.tsx — 1 chacun
- `selectedAuthType.startsWith('oauth')`

### views/McpStatus.tsx — 3 hits
- L64-66: OAuth display strings

---

## 2. src/tui/ui/hooks/ + src/tui/ui/contexts/ (~100 hits, 15 fichiers)

### UIStateContext.tsx — **~35 hits**
- L17-18: `AuthType.OAUTH`, `AuthType.USE_VERTEX_AI`
- L333: `geminiPartsToContentParts()` function
- L526: `process.env.GEMINI_CLI_IDE_SERVER_PORT`
- L632: `getCachedGoogleAccount()` stub
- L665: `GeminiUserTier` interface
- L859-878: 10 model names `gemini-*` in tokenLimit()
- L995-1003: 9 `GEMINI_*` constants (PREVIEW_GEMINI_MODEL, DEFAULT_GEMINI_MODEL, etc.)
- L1698: Comment "Stubs et aliases pour les imports Gemini CLI"
- L1894: `export type { GeminiClient }`

### useAgentStream.ts — **14 hits**
- L4: import `geminiPartsToContentParts`
- L33,55-63,349,376,402,450,460: `geminiMessageBufferRef` variable (11 refs)

### useExecutionLifecycle.ts — **12 hits**
- L4: import `GeminiClient`
- L26-27,43: `addShellCommandToGeminiHistory()` function
- L65: tmp dir `'gemini-shell-'`
- L209,244,260,371,404,608,613: `geminiClient` variable refs

### useToolScheduler.ts — **7 hits**
- L18,29,230: Comments mentioning `useGeminiStream`
- L23,254,327,344: `responseSubmittedToGemini` property

### useSessionResume.ts — **8 hits**
- L15,30,55,92,102,118: `isGeminiClientInitialized` variable
- L80-81: Comment + `getGeminiClient()?.resumeChat()`

### useVoiceMode.ts — **6 hits**
- L121,134,150: `'gemini-live'` default/comparison
- L125: Error message mentioning `GEMINI_API_KEY`
- L253: `process.env['GEMINI_API_KEY']`

### useSessionBrowser.ts — 2 hits
- L20: `import type { Part } from '@google/genai'`
- L107: `.getGeminiClient()`

### slashCommandProcessor.ts — 2 hits
- L90,128: `.getGeminiClient()`

### atCommandProcessor.ts — 3 hits
- L28: Comment "nommé unescapePath dans l'original Gemini"
- L326,566: `respectGeminiIgnore` property

### usePromptCompletion.ts — 3 hits
- L61,73,101: `geminiClient` variable + `.generateContent()`

### useTurnActivityMonitor.ts, useConfirmingTool.ts, useLogger.ts — 1 chacun
- Comments mentionnant Gemini

---

## 3. src/tui/config/ + src/tui/utils/ (60 hits, 8 fichiers)

### settings.ts — **25 hits**
- L112-120: Env vars `GEMINI_CLI_*`, `GEMINI_API_KEY`, `GOOGLE_API_KEY`, `GOOGLE_CLOUD_*`
- L132-146: File paths GeminiCli system settings (macOS/Win/Linux)
- L625-676: Google Cloud Shell logic (`GOOGLE_CLOUD_PROJECT`, `gcloud config set project`)

### hiveSettingsSchema.ts — **14 hits**
- L7-11: AuthType enum `GEMINI_API_KEY`, `USE_VERTEX_AI`, `USE_GEMINI`, `LOGIN_WITH_GOOGLE`
- L51: Default model `'gemini-2.5-flash'`
- L266-290: Voice settings defaults (`gemini-live`, `geminiVoice: 'Aoede'`)
- L403: `geminiVoice?: string` interface property

### hiveConfig.ts — **12 hits**
- L8: import `GeminiUserTier`
- L47: `GeminiClient` interface
- L59,73: `respectGeminiIgnore` property
- L109: `getGeminiClient()` method
- L194: default model `'gemini-2.0-flash'`
- L196,320: `process.env.GOOGLE_AI_KEY`

### sessionUtils.ts — 5 hits
- L12,167,612,655: `'gemini'` as message type

### cleanup.ts — 1 hit (comment URL)
### startupWarnings.ts — 1 hit (`'gemini-cli-warnings.txt'`)
### installationInfo.ts — 1 hit (comment)
### processUtils.ts — 1 hit (`GEMINI_CLI_NO_RELAUNCH`)

---

## 4. src/tui/ui/commands/ + src/tui/core/ + src/tui/transport/ + src/tui/services/ (~30 hits)

### hiveCommands.ts — **7 hits**
- L71: default model `'gemini-2.0-flash'`
- L217: `'GOOGLE_AI_KEY'` in display string
- L223,410,415,420: Gemini model/voice display strings

### clearCommand.ts — 4 hits
- L14,35,43: `geminiClient` variable + `.resetChat()`
- L28: Comment "initialized by GeminiChat"

### aboutCommand.ts — 3 hits
- L30: `process.env['GOOGLE_CLOUD_PROJECT']`
- L34-35: `getCachedGoogleAccount()`

### helpCommand.ts — 1 hit
- L9: `'For help on gemini-cli'`

### memoryCommand.ts — 1 hit
- L72: `'GEMINI.md files'`

### transport/HiveFileService.ts — **~8 hits**
- L7: Comment "remplace le FileDiscoveryService de Gemini CLI"
- L23,29,99,109: `respectGeminiIgnore` property
- L51,66-67: `.geminiignore` file loading logic

### core/initializer.ts — 1 hit (comment)
### services/ — 0 hits (clean)

---

## 5. src/tui/ui/utils/ + src/tui/ui/themes/ + rest (~45 hits)

### themes/builtin/light/googlecode-light.ts — **35 hits**
- Theme complet "Google Code" avec `googleCodeColors`, `GoogleCode`

### themes/theme-manager.ts — 2 hits
- L10: import `GoogleCode`
- L85: `GoogleCode` reference

### utils/rewindFileOps.ts — 3 hits
- L45,96,220: `msg.type === 'gemini'` message type check

### utils/clipboardUtils.ts — 2 hits (comment + URL `ai.google.dev`)
### utils/markdownUtilities.ts — 1 hit (comment "LLM like Gemini")
### utils/textUtils.ts — 1 hit (URL `github.com/google-gemini`)

---

## Fichiers 100% Propres (aucune occurrence)

- `src/tui/index.tsx` ✅
- `src/tui/deferred.ts` ✅
- `src/tui/generated/` ✅
- `src/tui/ui/components/messages/` (26 fichiers) ✅
- `src/tui/ui/components/views/` (sauf McpStatus) ✅
- `src/tui/core/connection.ts` ✅
- `src/tui/core/theme.ts` ✅
- `src/tui/transport/HiveTransport.ts` ✅
- `src/tui/services/` (4 fichiers) ✅
- `src/tui/config/settingPaths.ts` ✅
- `src/tui/config/footerItems.ts` ✅
- `src/tui/config/trustedFolders.ts` ✅
- `src/tui/config/settings-validation.ts` ✅
- `src/tui/config/settingsSchema.ts` ✅

---

## Non-HIVE-MIND Code (logique copiée de gemini-cli)

| Priorité | Fichier | Description |
|:--------:|---------|-------------|
| 🔴 | `HiveFileService.ts` | Logique `.geminiignore` complète portée de gemini-cli |
| 🔴 | `settings.ts` | Logique Google Cloud Shell (`gcloud config`, `GOOGLE_CLOUD_PROJECT`) |
| 🔴 | `useAgentStream.ts` | `geminiMessageBufferRef` — variable entièrement gemini-cli |
| 🔴 | `useExecutionLifecycle.ts` | `addShellCommandToGeminiHistory()` — fonction gemini-cli |
| 🔴 | `sessionUtils.ts` | `'gemini'` comme type de message (pas `'assistant'`) |
| 🟠 | `hiveSettingsSchema.ts` | AuthType enum avec valeurs Gemini/Google/Vertex |
| 🟠 | `useSessionResume.ts` | `isGeminiClientInitialized` — pattern gemini-cli |
| 🟠 | `useToolScheduler.ts` | `responseSubmittedToGemini` — propriété gemini-cli |
| 🟡 | `VoiceModelDialog.tsx` | 22 refs Gemini (légitime pour voice backend) |
| 🟡 | `hiveCommands.ts` | Noms de modèles Gemini dans display strings |
| 🟢 | Comments/URLs | ~15 commentaires + URLs github.com/google-gemini |
