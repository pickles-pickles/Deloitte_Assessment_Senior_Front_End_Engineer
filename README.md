# Agent Workspace

A responsive Angular 20 single-page prototype for enterprise AI chat and agent skill configuration. It uses local mock APIs only; prompts and skills are not sent to or stored on a server.

## Design References

The supplied reference screens are included at the repository root: [Chat](figma_page_chat.png), [Agent skills](figma_page_skills.png), and [Component library](figma_component_library.png). The Design system route implements the visible tokens and prototype-state links. An editable Figma file is not included because no Figma workspace or share URL was supplied.

## Architecture

- `src/app/features/chat` owns the chat view, `ChatStore`, and `MockChatService`; `features/skills` independently owns the configuration view, `SkillsStore`, and `SkillsApiService`.
- Standalone feature components are lazy-loaded by the root router. The persistent shell, route navigation, toast host, and global visual tokens are shared.
- `ChatStore` stores immutable messages and streaming state. The mock API emits typed text chunks through RxJS; the template tracks each message by its stable ID so token updates modify the existing assistant row rather than replacing DOM nodes.
- The chat viewport follows streamed output while it is within 120 px of the bottom. Scrolling upward releases the pin; a “Latest response” control restores it.
- `SkillsStore` appends a skill optimistically, then reconciles it with the mock API response. On failure it restores the API's server snapshot. The form remains available and the toast offers a retry action.
- Reactive Forms validate skill names and instructions; a `FormArray` backs the dynamic active-skill switches. Strict TypeScript and strict Angular template checking are enabled.
- The visual system follows the supplied compact workspace layout: restrained indigo actions, cool neutral surfaces, compact navigation, and responsive stacking on narrow screens.

### Scaling

For multimodal input, keep the current message discriminant and add typed content parts such as text, image references, and audio metadata; upload binaries through a dedicated service and stream only progress/metadata through the chat store. For persistence and client caching, introduce a repository boundary behind the existing API services, use IndexedDB for bounded offline conversation snapshots, and reconcile versioned server records on reconnect. Keep transient token buffers separate from durable conversation records.

## Run Locally

Requires Node.js 20.19+ or 22.12+ and npm.

```powershell
npm ci
npm start
```

Open `http://localhost:4200`. To inspect the state examples, open **Design system** and select Empty chat, AI is typing, or Response error.

## Test Locally

Requires Node.js 20.19+ or 22.12+ and npm.

```powershell
npm ci
npx playwright install chromium
npm run test:headless
npm run e2e
```

## Verification

```powershell
cd agent-workspace
npm run lint
npx playwright install chromium
npm test -- --watch=false --browsers=ChromeHeadless
npm run e2e
npm run build
```

Jasmine tests cover chat state transitions, active-skill counts, successful saves, and optimistic rollback. Playwright verifies prompt submission, navigation, failed-save rollback, and retry.

## Docker

From the repository root:

```powershell
docker build -t agent-workspace .
docker run --rm -p 8080:80 agent-workspace
```

Nginx serves the production bundle and falls back to `index.html` for client-side routes.