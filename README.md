# Agent Workspace

A responsive Angular 20 single-page prototype for enterprise AI chat and agent skill configuration. It uses local mock APIs only; prompts and skills are not sent to or stored on a server.

## Design References

The supplied reference screens are included in the app documentation: [Chat](docs/figma_page_chat.png), [Agent skills](docs/figma_page_skills.png), and [Component library](docs/figma_component_library.png). The Design system route implements the visible tokens and prototype-state links. An editable Figma file is not included because no Figma workspace or share URL was supplied.

## Architecture

- `src/app/features/chat` owns the chat view, `ChatStore`, and `MockChatService`; `features/skills` independently owns the configuration view, `SkillsStore`, and `SkillsApiService`.
- Standalone feature components are lazy-loaded by the root router. The persistent shell, route navigation, toast host, and global visual tokens are shared.
- `ChatStore` stores immutable messages and streaming state. The mock API emits typed text chunks through RxJS; the template tracks each message by its stable ID so token updates modify the existing assistant row rather than replacing DOM nodes.
- The chat viewport follows streamed output while it is within 120 px of the bottom. Scrolling upward releases the pin; the **Scroll to latest** control restores it.
- `SkillsStore` appends a skill optimistically, then reconciles it with the mock API response. On failure it restores the API's server snapshot. The form remains available and the toast offers a retry action.
- Reactive Forms validate skill names and instructions; a `FormArray` backs the dynamic active-skill switches. Strict TypeScript and strict Angular template checking are enabled.
- The visual system follows the supplied compact workspace layout: restrained indigo actions, cool neutral surfaces, compact navigation, and responsive stacking on narrow screens.

## Commit Categories

Every commit could use exactly one category as its prefix (`<category>: <summary>`). Choose the category that best describes the commit's primary purpose:

- `build`: Build tooling, dependencies, packaging, or CI configuration.
- `fix`: A bug fix.
- `refactor`: Internal code restructuring without intended behavior changes.
- `feat`: New user-facing functionality.
- `test`: Adding or changing tests.
- `doc`: Documentation changes.
- `chore`: The wildcard category for work that does not fit any other category.

## Technical Design

### State and data flow

- `ChatStore` owns only conversation data, streaming status, and the latest error. It uses immutable `patchState` updates so each chunk changes the existing assistant message by stable ID instead of replacing the message collection or recreating DOM nodes.
- `SkillsStore` owns skill configuration and save progress independently from chat state. Active-skill toggles update the mock server first and the store second; creation is optimistic, reconciles with the returned record, and restores the server snapshot on failure.
- Feature services are the only mock API boundary. `MockChatService` emits typed `TextChunk` values through RxJS, while `SkillsApiService` owns the in-memory server truth. This keeps components declarative and makes either service replaceable with HTTP implementations later.

### Streaming and DOM stability

- `ChatStore` appends the user message and a placeholder assistant message in one state update, then appends each chunk to that message. The stream completes with a status transition or is converted into a retryable error state through `catchError`.
- `ChatPage` reads store signals inside `afterRenderEffect`, so scroll work occurs after Angular has rendered the relevant update. A single pending `requestAnimationFrame` is reused for multiple chunks, preventing one scroll write per token.
- The `.conversation` element is the explicit scrollport. The shell, app column, page content, and chat component provide a constrained height chain; `.conversation` owns `overflow-y: auto`. This preserves mouse-wheel scrolling over bubbles and prevents the container from growing to the full content height.
- Scroll intent is stored in `followsOutput`. A scroll event disables following immediately when the distance from the bottom exceeds 120 px. It resumes when the user returns within the threshold or selects **Scroll to latest**. Pending animation frames are canceled on component destruction.

### Forms and interaction safety

- `createForm` uses typed `FormControl` values, required/maximum-length validators, and a `FormArray` for active-skill switches. The Save button remains disabled when either required field is empty or whitespace-only, and while a save is in progress.
- Submission guards prevent empty prompts, duplicate sends while streaming, and concurrent skill saves. The chat composer uses a non-nullable control and the skills form uses explicit trimmed values before creating domain records.
- The toast host exposes recoverable save failures with a retry action. UI state is never the source of truth for the mock server; rollback restores the API snapshot.

### Accessibility and responsive behavior

- Standalone routes use semantic landmarks, labeled form controls, live status announcements, keyboard submit behavior, visible focus states, and accessible switch labels.
- The desktop workspace rail collapses into compact navigation on narrow screens. Chat and skills layouts switch from two-column or wide layouts to a single-column flow without changing the underlying state model.
- Motion-heavy effects respect `prefers-reduced-motion`, and scrolling uses a single frame rather than smooth animated writes that could conflict with user input.

### Verification strategy

- Jasmine tests cover store computations, stream completion/error handling, optimistic save reconciliation, rollback, and the chat viewport's pin/pause/resume behavior.
- Playwright tests exercise real browser behavior: prompt submission, route navigation, skill save failure/retry, mobile navigation, wheel scrolling over bubbles, and pause/resume during incremental streaming.
- CI runs lint, unit tests, Chromium E2E tests, and a production build. The Docker build uses a Node build stage and an Nginx runtime stage with SPA fallback routing.

### Trade-offs and extension points

- The prototype intentionally uses in-memory mock APIs to keep the assessment deterministic. A production adapter can replace these services without moving state ownership into components.
- `ChatMessage` currently has a single text payload. Multimodal support should extend it with typed content parts and keep binary uploads in a separate service so streaming state remains lightweight.
- Durable conversation caching should sit behind a repository interface, with IndexedDB or a server cache reconciled by stable IDs. Transient token buffers should remain separate from persisted message history.
- Security and error handling could be extended, taking into acccount edge cases like
  - enormous prompt input or 
  - too big skills name and description, 
  - prevent duplicate skills(same name and same description) from being submitted etc

### Scaling

For multimodal input, keep the current message discriminant and add typed content parts such as text, image references, and audio metadata; upload binaries through a dedicated service and stream only progress/metadata through the chat store. For persistence and client caching, introduce a repository boundary behind the existing API services, use IndexedDB for bounded offline conversation snapshots, and reconcile versioned server records on reconnect. Keep transient token buffers separate from durable conversation records.
Edge cases like those mentioned in the [Trade-offs and extension points](#trade-offs-and-extension-points)

## Run Locally

Requires Node.js 20.19+ or 22.12+ and npm.

```powershell
npm ci
npm start
```

Open `http://localhost:4200`. To inspect the state examples, open **Design system** and select Empty chat, AI is typing, or Response error.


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