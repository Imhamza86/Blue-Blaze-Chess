# Proposed Technical Architecture — Blue Blaze Chess

**Status:** Proposal for implementation planning; not a claim about the current codebase.

## 1. Architecture strategy
Start with a modular, client-first web application for solo play. Keep chess rules, engine communication, application state and presentation separate. Add a backend only when a feature genuinely requires shared state or identity.

## 2. Proposed stack
| Concern | Proposed choice | Reason / gate |
|---|---|---|
| Language | TypeScript | Safer state and interface contracts |
| App tooling | Vite | Lightweight, fast build and static deployment |
| UI | React | Components for board, panels, dialogs and responsive layouts |
| Styling | CSS modules or organized CSS + design tokens | Visual control without unnecessary framework weight |
| Chess rules | chess.js | Legal moves, FEN, PGN and game-state API; verify version/API with tests |
| Computer opponent | Stockfish WebAssembly in a dedicated Worker | Pin exact build and verify GPLv3 distribution obligations before shipping |
| Tests | Vitest + Testing Library; Playwright | Unit, component and end-to-end coverage |
| Quality | ESLint + Prettier + TypeScript strict mode | Consistent and statically checked code |
| PWA | Web manifest + service worker | Installable web experience and controlled offline caching |
| CI | GitHub Actions | Repeatable install, lint, typecheck, test and build gates |
| Hosting | Static hosting/CDN for solo release | No backend needed for local-only play |

These are recommendations, not locked choices. A short proof-of-concept should validate engine packaging, mobile performance and licensing before committing to the full stack.

## 3. Proposed application boundaries
### Presentation
- App shell, navigation, responsive layout and theme.
- Chessboard, square, piece and coordinate rendering.
- Move list, clocks, player panels, settings and dialogs.
- Accessible keyboard/touch interaction and live announcements.

### Application layer
- Start, restart, resign, undo and rematch commands.
- Human move submission and promotion-choice workflow.
- AI turn orchestration and cancellation.
- Settings, local game save/restore and navigation state.

### Chess domain
- A single authoritative chess.js game instance per active game.
- Legal move validation, SAN/PGN/FEN generation and parsing.
- Check, checkmate, stalemate and draw state.
- Domain-level move records and deterministic state transitions.

### Engine adapter
- Worker creation and disposal.
- UCI protocol handshake: uci/uciok and isready/readyok.
- Position and search commands.
- Search IDs/generation tokens to ignore stale output.
- Timeouts, worker errors, engine restart and fallback UI.
- Difficulty presets based on measured time/depth limits, not labels alone.

### Infrastructure
- Validated settings persistence.
- PWA asset caching and versioning.
- Error reporting with privacy-safe diagnostics.
- CI, deployment and release metadata.

## 4. Proposed source layout
```text
blue-blaze-chess/
├── public/icons/ pieces/ engine/
├── src/
│   ├── app/
│   ├── components/board/ game/ dialogs/ common/
│   ├── features/game/ settings/ history/
│   ├── domain/chess/ game/
│   ├── engine/engine-client.ts engine.worker.ts uci-parser.ts
│   ├── services/storage/ diagnostics/
│   ├── styles/tokens.css globals.css
│   └── main.tsx
├── tests/unit/ integration/ e2e/
├── docs/
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

This is a target structure. Adopt it incrementally; do not move files just to match a diagram before the build and test setup exists.

## 5. Critical state and engine contracts
- The chess domain is the sole authority for the board position and legal moves.
- The UI never edits board state directly.
- Every player action is a command that either produces a legal state transition or a clear rejection.
- A promotion move is pending until a valid promotion piece is selected.
- Every engine search is associated with a game generation and search identifier.
- Restart, undo, new position and unmount cancel the prior search.
- Engine output is parsed and validated before it can become a chess move.
- Engine failure must never silently corrupt or freeze the game.
- Persisted data is versioned, validated and recoverable from malformed storage.

## 6. Future online architecture (not part of release 1)
When online play is approved, add an API service for accounts/profiles/invitations, a WebSocket gateway, server-authoritative chess rules and clocks, durable game/event persistence, abuse prevention, reporting/blocking/moderation, secure authentication and operational monitoring/backups. Never trust a browser client to decide the authoritative result of an online game.

## 7. Engineering quality gates
Every pull request should pass dependency install from lockfile, formatting/lint, strict typecheck, unit/integration tests, production build, browser end-to-end smoke tests and dependency/license review.

Core gameplay tests must include opening moves, illegal moves, castling, en passant, all promotion choices, check, checkmate, stalemate, repetition, insufficient material, undo, restart during engine search, engine timeout and malformed persisted settings.

## 8. Architecture decisions still required
- Framework and exact versions.
- chess.js version and supported API.
- Stockfish distribution, build, license obligations and worker packaging.
- PWA/offline scope.
- Hosting and deployment environment.
- Whether first release includes local two-player and clocks.
- Data and analytics policy.

No accounts, online matchmaking, rating service or paid features should be added until their security, privacy, moderation and operational requirements are designed.