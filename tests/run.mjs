// Browser test. Map tiles and the MP4 library are replaced by stand-ins, so it needs no network.
// Needs Chrome and Playwright: node tests/run.mjs
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH ?? 'playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.otf': 'font/otf', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  try { res.writeHead(200, { 'content-type': types[extname(path) || '.html'] }).end(await readFile(join('.', path === '/' ? 'index.html' : path))); }
  catch { res.writeHead(404).end(); }
}).listen(4199);
mkdirSync('tests/shots', { recursive: true });
const tile = readFileSync('tests/tile.png');
const muxer = readFileSync('tests/mediabunny-stand-in.js');
const cors = { 'access-control-allow-origin': '*' };

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
async function open(viewport, { tilesFail = false, noMuxer = false } = {}) {
  const page = await browser.newPage({ viewport });
  const log = { errors: [], hosts: new Set() };
  page.on('console', m => { if (m.type() === 'error') log.errors.push(m.text()); });
  page.on('pageerror', e => log.errors.push(e.message));
  await page.route(u => u.protocol === 'https:', route => {
    const url = new URL(route.request().url());
    log.hosts.add(url.host);
    if (url.host === 'cdn.jsdelivr.net') return noMuxer ? route.abort() : route.fulfill({ headers: cors, contentType: 'text/javascript', body: muxer });
    return tilesFail ? route.abort() : route.fulfill({ headers: cors, contentType: 'image/png', body: tile });
  });
  await page.goto('http://localhost:4199/');
  await page.waitForFunction(() => document.querySelector('.top .btn.primary')?.disabled === false);
  return { page, log };
}
async function exportShort(page, name) {
  await page.click('[data-tab="motion"]');
  await page.getByRole('slider', { name: 'Custom duration' }).fill('5');
  await page.click('.top .btn.primary');
  await page.getByRole('button', { name: 'Start export' }).click();
  await page.getByRole('link', { name: 'Download' }).waitFor({ timeout: 200000 });
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Download' }).click()]);
  await download.saveAs(`tests/shots/${name}-${download.suggestedFilename()}`);
  const text = await page.locator('.modal').textContent();
  await page.keyboard.press('Escape');
  return text;
}
try {
  for (const [name, viewport] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
    const { page, log } = await open(viewport);
    const shot = s => page.screenshot({ path: `tests/shots/${name}-${s}.png` });
    await page.waitForTimeout(2500); await shot('street');
    await page.click('.preset:nth-child(1)'); await page.waitForTimeout(400); await shot('themed');
    await page.click('[data-tab="map"]');
    for (const layer of ['Satellite', 'Terrain', 'No map', 'Street']) {
      await page.getByRole('button', { name: layer, exact: true }).click();
      await page.waitForTimeout(400);
    }
    await page.getByRole('button', { name: 'Use this tile layer' }).click();
    assert.ok(await page.locator('.tab-body .notice').isVisible(), 'custom layer is validated');
    await page.getByLabel('Tile URL').fill('https://example.test/{z}/{x}/{y}.png');
    await page.getByLabel('Map credit').fill('Example credit');
    await page.getByRole('button', { name: 'Use this tile layer' }).click();
    await page.waitForTimeout(500);
    assert.match(await page.locator('.attribution').textContent(), /Example credit/);
    await page.getByRole('button', { name: 'Street', exact: true }).click();
    await page.click('[data-tab="trim"]');
    await page.getByRole('button', { name: 'Hide', exact: true }).first().click();
    await page.getByRole('button', { name: 'Drop a hide-zone pin' }).click();
    const box = await page.locator('.frame').boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.locator('.zoom').getByRole('button', { name: 'Done' }).click();
    assert.equal(await page.getByText(/^Zone \d$/).count(), 2);
    if (name === 'mobile') await page.locator('.handle').click();
    await page.click('[aria-label="About and licenses"]');
    await page.getByRole('button', { name: 'Open Source Licenses' }).click();
    await page.keyboard.press('Escape');
    const done = await exportShort(page, name);
    assert.doesNotMatch(done, /before all map tiles|real time/);
    assert.deepEqual(log.errors, []);
    console.log(name, 'ok', [...log.hosts].join(' '));
    await page.close();
  }
  const failed = await open({ width: 390, height: 844 }, { tilesFail: true });
  await failed.page.locator('.map-error').waitFor();
  console.log('tile failure shows:', await failed.page.locator('.map-error').textContent());
  await failed.page.close();
  const offline = await open({ width: 390, height: 844 }, { noMuxer: true });
  assert.match(await exportShort(offline.page, 'recorded'), /recorded in real time/);
  console.log('recorder fallback ok', offline.log.errors.filter(e => !e.includes('ERR_FAILED')));
} finally { await browser.close(); server.close(); }
