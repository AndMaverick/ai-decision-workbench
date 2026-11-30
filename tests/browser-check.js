'use strict';
// Optional. Drives the real page with keyboard input.
// Needs Playwright: npx playwright install chromium
const path = require('node:path');
const assert = require('node:assert/strict');

let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { console.log('Playwright is not installed. Skipping the browser check.'); process.exit(0); }

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 820 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + path.resolve(__dirname, '..', process.argv[2] || 'index.html'));

  // Walk to the first station and open it with the keyboard.
  await page.click('[data-action=begin]');
  await page.focus('#cv');
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => window.__atlas.ui.player.x > 230);
  await page.keyboard.up('ArrowRight');
  await page.waitForTimeout(150);
  assert.equal(await page.evaluate(() => window.__atlas.ui.near && window.__atlas.ui.near.id), 'pitch');
  await page.keyboard.press('e');
  await page.waitForSelector('#dlg[open]');
  await page.fill('textarea[data-bind="atlas.pitch"]', 'We should use AI on our support tickets.');
  assert.ok((await page.textContent('#dlg-rip')).includes('louder than the problem'));
  await page.keyboard.press('Escape');

  // A jump lands on the first ledge and picks up a field note.
  await page.waitForFunction(() => !window.__atlas.ui.dlg);
  await page.focus('#cv');
  await page.evaluate(() => { const p = window.__atlas.ui.player; p.x = 500; p.y = 440; });
  await page.keyboard.down('Space'); await page.waitForTimeout(80); await page.keyboard.up('Space');
  await page.waitForTimeout(900);
  assert.equal(await page.evaluate(() => window.__atlas.ui.player.y), 330);
  assert.deepEqual(await page.evaluate(() => Object.keys(window.__atlas.ui.found)), ['n1']);

  // A choice in the Market changes what the Garden shows.
  await page.evaluate(() => window.__atlas.loadState(WB.emptyState(), 'market'));
  await page.click('[data-station=ledger]');
  await page.check('input[data-bind-radio="atlas.market.pick"][value=buy]');
  await page.check('input[data-bind-radio="atlas.market.reason"][value=fast]');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(900);
  assert.equal(await page.evaluate(() => window.__atlas.ui.stirred.garden), true);

  // With the evidence missing the gate stays closed; with it in, it opens.
  await page.evaluate(() => window.__atlas.loadState(WB.exampleState(), 'gate'));
  assert.equal(await page.evaluate(() => window.__atlas.world().gate.open), false);
  await page.click('[data-station=evidence]');
  await page.fill('input[data-bind="gate.evalCompleted"]', '120');
  for (const r of ['build', 'buy', 'redesign']) await page.check(`input[data-bind-check="routes.${r}.measured"]`);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => window.__atlas.world().gate.open), true);

  // The outputs download.
  await page.evaluate(() => window.__atlas.enterRoom('control'));
  await page.click('[data-station=brief]');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#dlg [data-action=dl-brief]')]);
  assert.match(download.suggestedFilename(), /^decision-brief-\d{4}-\d{2}-\d{2}\.html$/);

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('Browser check passed.');
})().catch((e) => { console.error(e); process.exit(1); });
