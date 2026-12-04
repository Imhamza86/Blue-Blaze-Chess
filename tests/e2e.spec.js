const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const chessSource = fs.readFileSync(require.resolve('chess.js'), 'utf8');

async function preparePage(page, options = {}) {
  page.on('pageerror', error => console.log('BROWSER_PAGE_ERROR:', error.message));
  page.on('console', message => { if (message.type() === 'error') console.log('BROWSER_CONSOLE_ERROR:', message.text()); });
  await page.route('**/chess.js*', route =>
    route.fulfill({ status: 200, contentType: 'application/javascript', body: chessSource })
  );
  if (options.mockWorker !== false) {
    await page.addInitScript(() => {
      class DeterministicChessWorker {
        constructor() { this.listeners = {}; }
        addEventListener(type, callback) { (this.listeners[type] ||= []).push(callback); }
        emit(type, data) { (this.listeners[type] || []).forEach(callback => callback({ data })); }
        postMessage(command) {
          if (command === 'uci') setTimeout(() => this.emit('message', 'uciok'), 0);
          if (command === 'isready') setTimeout(() => this.emit('message', 'readyok'), 0);
          if (command.startsWith('go depth')) setTimeout(() => this.emit('message', 'bestmove e7e5'), 80);
          if (command === 'stop') setTimeout(() => this.emit('message', 'bestmove 0000'), 0);
        }
        terminate() {}
      }
      window.Worker = DeterministicChessWorker;
      HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
      HTMLMediaElement.prototype.pause = function () {};
    });
  } else {
    await page.addInitScript(() => {
      HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
      HTMLMediaElement.prototype.pause = function () {};
    });
  }
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => typeof window.Chess)).toBe('function');
  await expect(page.locator('#chessBoard .square')).toHaveCount(64, { timeout: 15000 });
  await expect(page.locator('#chessBoard .piece')).toHaveCount(32);
  await expect(page.locator('#loadingScreen')).toBeHidden();
  await expect(page.locator('#gameContainer')).toHaveCSS('opacity', '1');
}

test('loads a complete chessboard and initial position', async ({ page }, testInfo) => {
  await preparePage(page);
  await page.screenshot({ path: testInfo.outputPath('initial-board.png'), fullPage: true });
  await expect(page.locator('#playerStatus')).toContainText('YOUR TURN');
  await expect(page.locator('[data-square="e2"] .piece')).toHaveAttribute('data-piece', 'wp');
  await expect(page.locator('[data-square="e7"] .piece')).toHaveAttribute('data-piece', 'bp');
});

test('plays a move, receives an AI reply, reviews history and returns live', async ({ page }) => {
  await preparePage(page);
  await page.locator('[data-square="e2"]').click();
  await page.locator('[data-square="e4"]').click();
  await expect(page.locator('[data-square="e4"] .piece')).toHaveAttribute('data-piece', 'wp');
  await expect(page.locator('[data-square="e5"] .piece')).toHaveAttribute('data-piece', 'bp');
  await expect(page.getByRole('button', { name: 'Review move 1: e4' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Review move 2: e5' })).toBeVisible();

  await page.getByRole('button', { name: 'Review move 1: e4' }).click();
  await expect(page.locator('#moveHistoryHint')).toContainText('after 1 move');
  await expect(page.locator('[data-square="e7"] .piece')).toHaveAttribute('data-piece', 'bp');
  await expect(page.locator('[data-square="e5"] .piece')).toHaveCount(0);

  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-square="e5"] .piece')).toHaveAttribute('data-piece', 'bp');
  await page.getByRole('button', { name: 'LIVE POSITION' }).click();
  await expect(page.locator('#livePositionBtn')).toBeHidden();
  await expect(page.locator('#playerStatus')).toContainText('YOUR TURN');
});

test('undo restores the initial position after the AI reply', async ({ page }) => {
  await preparePage(page);
  await page.locator('[data-square="e2"]').click();
  await page.locator('[data-square="e4"]').click();
  await expect(page.locator('[data-square="e5"] .piece')).toHaveAttribute('data-piece', 'bp');
  await page.getByRole('button', { name: 'UNDO MOVE' }).click();
  await expect(page.locator('[data-square="e2"] .piece')).toHaveAttribute('data-piece', 'wp');
  await expect(page.locator('[data-square="e4"] .piece')).toHaveCount(0);
  await expect(page.locator('#moveList .move-item')).toHaveCount(0);
});

test('new game resets board and move-review state', async ({ page }) => {
  await preparePage(page);
  await page.locator('[data-square="e2"]').click();
  await page.locator('[data-square="e4"]').click();
  await expect(page.locator('[data-square="e5"] .piece')).toHaveAttribute('data-piece', 'bp');
  await page.getByRole('button', { name: 'NEW GAME' }).click();
  await expect(page.locator('#chessBoard .piece')).toHaveCount(32);
  await expect(page.locator('#livePositionBtn')).toBeHidden();
  await expect(page.locator('#moveList .move-item')).toHaveCount(0);
});

test('mobile board fits the viewport without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await preparePage(page);
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
    board: document.querySelector('#chessBoard').getBoundingClientRect().width
  }));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.board).toBeGreaterThan(300);
  expect(dimensions.board).toBeLessThanOrEqual(dimensions.viewport);
});


test('copies a portable PGN after a completed turn', async ({ page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await preparePage(page);
  await page.locator('[data-square="e2"]').click();
  await page.locator('[data-square="e4"]').click();
  await expect(page.locator('[data-square="e5"] [data-piece="bp"]')).toBeVisible();
  await page.getByRole('button', { name: 'COPY PGN' }).click();
  await expect(page.locator('#actionFeedback')).toContainText('PGN copied');
  const pgn = await page.evaluate(() => navigator.clipboard.readText());
  expect(pgn).toContain('1. e4 e5');
});


test('real Stockfish worker initializes and answers a legal move', async ({ page }, testInfo) => {
  test.setTimeout(60000);
  test.skip(testInfo.project.name === 'mobile-chromium', 'Real engine smoke test runs once on desktop Chromium.');
  await preparePage(page, { mockWorker: false });
  await expect(page.locator('#aiStatus')).toContainText('AWAITING', { timeout: 30000 });
  await page.locator('[data-square="e2"]').click();
  await page.locator('[data-square="e4"]').click();
  await expect(page.locator('#aiStatus')).toContainText('AWAITING', { timeout: 45000 });
  await expect(page.locator('[data-square="e5"] .piece')).toHaveCount(1);
  await expect(page.locator('#moveList .move-item')).toHaveCount(1);
});
