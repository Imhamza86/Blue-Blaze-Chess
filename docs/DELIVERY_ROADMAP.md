# Delivery Roadmap — Blue Blaze Chess

This roadmap is ordered by risk reduction and player value. Dates are intentionally not promised until the first build and test baseline exists.

## Milestone 0 — Baseline and product decisions
- [x] Inspect current HTML, CSS, JavaScript, README and license.
- [x] Record confirmed source-level defects and limitations.
- [x] Create an isolated working branch.
- [x] Write product blueprint.
- [x] Write initial engineering audit.
- [ ] Confirm stack with an engine-packaging proof of concept.
- [ ] Verify dependency and engine licensing.
- [ ] Capture baseline screenshots and test current site in desktop/mobile browsers.

## Milestone 1 — Build foundation
- [ ] Introduce package manager and lockfile.
- [ ] Add TypeScript, Vite and selected UI framework.
- [ ] Add lint, format, typecheck and test scripts.
- [ ] Add CI workflow.
- [ ] Establish design tokens, app shell and responsive layout.
- [ ] Confirm production build and static deployment.
**Exit criteria:** clean install, all CI checks pass, app loads on supported desktop and mobile browsers.

## Milestone 2 — Correct chess core
- [ ] Create canonical game domain service.
- [ ] Implement legal move input and selection.
- [ ] Implement all four promotion choices.
- [ ] Implement SAN/PGN/FEN and accurate move history.
- [ ] Implement undo/restart/resign/rematch lifecycle.
- [ ] Cover chess rule edge cases with tests.
- [ ] Add keyboard and screen-reader support.
**Exit criteria:** chess rules and lifecycle tests pass; no UI path can bypass domain validation.

## Milestone 3 — Reliable computer opponent
- [ ] Package a pinned engine build.
- [ ] Implement UCI handshake and engine-ready state.
- [ ] Implement search cancellation and stale-response protection.
- [ ] Implement difficulty profiles with measured behavior.
- [ ] Handle engine startup failure, timeout and restart.
- [ ] Test mobile memory/CPU behavior and worker lifecycle.
**Exit criteria:** repeatable AI games with no stuck turns or stale moves in supported browsers.

## Milestone 4 — Premium solo experience
- [ ] Finalize brand identity and original visual assets.
- [ ] Design polished board, pieces, move feedback and player panels.
- [ ] Implement mobile-first touch controls.
- [ ] Add themes, sound, animation and reduced-motion settings.
- [ ] Add onboarding, game-end summary and rematch.
- [ ] Add local game history and optional export/import.
- [ ] Add PWA install and offline behavior.
**Exit criteria:** usability sessions show first-time players can start and finish a game without assistance.

## Milestone 5 — Public web release
- [ ] Privacy and support pages.
- [ ] License/dependency notices and third-party asset register.
- [ ] Performance, accessibility and browser compatibility checks.
- [ ] Error monitoring and release rollback procedure.
- [ ] Public beta and feedback collection.
- [ ] Fix beta-blocking issues before general release.
**Exit criteria:** stable, supportable web product with transparent feature claims.

## Milestone 6 — Online play discovery
Only begin after the solo product demonstrates real usage and return behavior.
- [ ] Define threat model, fair-play expectations and moderation policy.
- [ ] Design server-authoritative game state and clock service.
- [ ] Prototype invites and reconnect behavior.
- [ ] Design identity, privacy and account recovery.
- [ ] Validate operational cost and support burden.

## Milestone 7 — Native app distribution
Only after web product quality and retention justify it.
- [ ] Select packaging/native strategy.
- [ ] Complete Android/iOS device testing.
- [ ] Prepare store listing, privacy declarations and support.
- [ ] Establish signing, release, crash reporting and update processes.

## Working agreement
- Keep original main branch intact until changes are reviewed.
- Work in small, reviewable commits on the feature branch.
- Do not claim a feature is complete until tests or manual verification prove it.
- Do not add features that undermine chess correctness, accessibility or player trust.
- Finish and verify one milestone before expanding scope.