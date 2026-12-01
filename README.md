# Blue Blaze Chess

> Temporary project name. The permanent company and product identity will be selected later.

Blue Blaze Chess is an experimental browser-based chess game being developed toward a polished, reliable player experience. The current repository is an early prototype; it is not yet a production release.

## Current prototype

- Interactive 8×8 chessboard
- Legal move generation through chess.js
- Browser-based computer opponent integration (Stockfish worker)
- Move history, undo, difficulty selection and settings
- Promotion and game-result dialogs

## Run locally

1. Clone or download this repository.
2. Open `Index.html` in a modern browser.
3. Keep an internet connection available: the current prototype loads chess.js, fonts, audio and its Stockfish worker from external CDNs.

A local static server is recommended over opening the file directly. No build step is currently required.

## Development quality checks

GitHub Actions runs on pushes and pull requests. It checks that local HTML asset references resolve with exact filename casing and validates JavaScript syntax with Node.js:

```bash
node scripts/verify-assets.mjs
node --check Script.js
```

These are baseline static checks, not a substitute for browser testing or chess-rule test coverage. Those remain planned engineering tasks.

## Project documentation

- [Engineering audit](docs/ENGINEERING_AUDIT.md)
- [Product blueprint](docs/PRODUCT_BLUEPRINT.md)
- [Technical architecture](docs/TECHNICAL_ARCHITECTURE.md)
- [Delivery roadmap](docs/DELIVERY_ROADMAP.md)

## Status

Active redevelopment. Work is taking place on the `product/foundation-blueprint` branch while the original default branch is kept unchanged until changes are reviewed.

## License

See [LICENSE](LICENSE). Third-party dependencies and media remain subject to their respective licenses and terms; verify those before a public production release.
