# Release 0.4 — Move Review & Browser QA

## Product changes

- Added move-by-move position review from the move history.
- Added a clear return-to-live-position control.
- Added Left / Right arrow-key navigation while reviewing and Escape to return to the live board.
- Prevented board moves while the player is reviewing an earlier position.
- Kept position snapshots aligned with move history when undoing or starting a new game.
- Improved touch interaction and move-review controls for smaller screens.
- Removed the artificial random loading sequence; the game now initializes immediately instead of waiting through a fake progress animation.

## Browser regression coverage

The Playwright suite runs in Chromium with desktop and Pixel 7 mobile viewports. It verifies:

1. Initial board setup and starting pieces.
2. Player move followed by a deterministic AI reply.
3. Move-history review, keyboard navigation and return to the live position.
4. Undo after the AI reply.
5. New-game reset.
6. Mobile viewport fit and horizontal overflow.
7. PGN clipboard export.

The test harness uses the project's chess.js 0.10.2-compatible API from the pinned npm chess.js 0.10.3 package, and a deterministic mock UCI worker for predictable AI replies. This tests the browser UI and application integration without depending on a live Stockfish download during CI.

## QA boundary

- Playwright browser automation verifies the user interface, move flow, history, undo/reset, PGN export and responsive layout.
- The AI response in CI is deterministic and mocked. It does **not** certify the remote Stockfish 10.0.2 CDN worker, its strength, licensing, mobile performance or network reliability.
- A live end-to-end Stockfish test and manual play on real Android devices remain follow-up QA tasks.
- This is not a deployment or public-release approval.

## CI command

```bash
npm install
npx playwright install --with-deps chromium
npm run test:e2e
```
