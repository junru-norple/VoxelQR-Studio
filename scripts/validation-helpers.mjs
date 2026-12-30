import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import http from 'node:http';
import { TextDecoder } from 'node:util';
import { loadProductLocaleContract } from './phase0-a/public-contracts.mjs';
import path from 'node:path';
import jsQR from 'jsqr';
import { PNG } from 'pngjs';
import { chromium } from '@playwright/test';
import {
  assertIncidentRootsAbsent,
  assertPathInside,
  assertR6ProcessEnvironment,
  hostProjectRoot,
  resolveInsideProject,
  sourceRoot,
  workspaceRoot as containedWorkspaceRoot,
} from './root-containment.mjs';

export const projectRoot = sourceRoot;
export const workspaceRoot = containedWorkspaceRoot;
const { version } = JSON.parse(await readFile(path.join(sourceRoot, 'package.json'), 'utf8'));
export const validationVersion = 'v' + version;
export const extended = process.argv.includes('--extended');
export const buildRoot = resolveInsideProject(path.join(workspaceRoot, 'build', validationVersion), 'BUILD_ROOT');
export const acceptanceRoot = resolveInsideProject(path.join(workspaceRoot, 'acceptance'), 'ACCEPTANCE_ROOT');
export const validationRoot = resolveInsideProject(path.join(workspaceRoot, 'validation', validationVersion), 'VALIDATION_ROOT');
export const previewRoot = resolveInsideProject(path.join(workspaceRoot, 'evidence', validationVersion, 'runtime'), 'PREVIEW_ROOT');
export const projectHostRoot = hostProjectRoot;
export const r6ProcessEnvironment = assertR6ProcessEnvironment();
export const incidentRootState = assertIncidentRootsAbsent();
const programFilesRoot = process.env.ProgramFiles
  ?? process.env.PROGRAMFILES
  ?? path.join(path.parse(process.cwd()).root, 'Program Files');
export const chromePath = process.env.CHROME_PATH
  ?? path.join(programFilesRoot, 'Google', 'Chrome', 'Application', 'chrome.exe');
export const themes = ['sakura', 'summer', 'maple', 'ginkgo', 'snow', 'sunset', 'ocean', 'wanderer', 'kitty'];
export const payloadCases = [
  { name: 'short-url', type: 'url', payload: 'https://example.com' },
  { name: 'long-url', type: 'url', payload: 'https://example.com/garden/voxel/seasonal/collection/2026/details?source=portfolio&medium=qr' },
  { name: 'url-query', type: 'url', payload: 'https://example.com/search?q=voxel%20garden&lang=zh-TW&safe=true' },
  { name: 'url-fragment', type: 'url', payload: 'https://example.com/gallery#ocean-waves' },
  { name: 'english-text', type: 'text', payload: 'A small garden can hold a large idea.' },
  { name: 'traditional-chinese', type: 'text', payload: '把一段文字，種成可以掃描的庭園。' },
  { name: 'mixed-text', type: 'text', payload: 'VoxelQR Studio｜春 2026｜Offline First' },
  { name: 'unicode-symbols', type: 'text', payload: 'QR → voxels ✓ 3D ◇ 波／雪／花 ♫' },
];

export function assert(condition, message) {
  if (!condition) throw new Error(message);
}

export function decodePng(buffer) {
  const image = PNG.sync.read(buffer);
  const decoded = jsQR(new Uint8ClampedArray(image.data), image.width, image.height, { inversionAttempts: 'dontInvert' });
  if (!decoded) return null;
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(Uint8Array.from(decoded.binaryData));
}

export function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

export async function ensureEvidenceDirs() {
  await mkdir(previewRoot, { recursive: true });
  await mkdir(path.join(validationRoot, 'downloads'), { recursive: true });
}

export async function writeEvidence(name, value) {
  const target = assertPathInside(validationRoot, path.join(validationRoot, name), 'EVIDENCE_TARGET');
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  return target;
}

export async function waitForGarden(page) {
  await page.waitForFunction(() => Boolean(window.__VOXELQR_TEST__), undefined, { timeout: 20_000 });
  await page.waitForFunction(() => window.__VOXELQR_TEST__.getStats().drawCalls > 0, undefined, { timeout: 20_000 });
}

export async function setPayloadAndWait(page, payload, type = 'text') {
  await page.evaluate(async ({ value, payloadType }) => window.__VOXELQR_TEST__.setPayload(value, payloadType), { value: payload, payloadType: type });
  await page.waitForFunction((value) => window.__VOXELQR_TEST__.getQr()?.payload === value && window.__VOXELQR_TEST__.getStats().visual.responsiveHero.transitionSettled, payload, { timeout: 10_000 });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

export async function setScanAndWait(page) {
  await page.evaluate(() => window.__VOXELQR_TEST__.setMode('scan'));
  await page.waitForFunction(() => window.__VOXELQR_TEST__.getStats().progress === 1, undefined, { timeout: 10_000 });
  await page.waitForTimeout(80);
}

export async function setSceneAndWait(page) {
  await page.evaluate(() => window.__VOXELQR_TEST__.setMode('scene'));
  await page.waitForFunction(() => window.__VOXELQR_TEST__.getStats().progress === 0, undefined, { timeout: 10_000 });
  await page.waitForTimeout(80);
}

export async function canvasFrame(page) {
  return page.locator('#garden-canvas').screenshot();
}

export function cameraDistance(a, b) {
  return Math.hypot(...a.position.map((value, index) => value - b.position[index]));
}

export function cameraStateDistance(a, b) {
  const position = cameraDistance(a, b);
  const target = Math.hypot(...a.target.map((value, index) => value - b.target[index]));
  const quaternion = Math.min(
    Math.hypot(...a.quaternion.map((value, index) => value - b.quaternion[index])),
    Math.hypot(...a.quaternion.map((value, index) => value + b.quaternion[index])),
  );
  return { position, target, quaternion, zoom: Math.abs(a.zoom - b.zoom) };
}

export function resourcesEqual(a, b) {
  return ['geometries', 'textures', 'programs', 'sceneObjects', 'managedListeners'].every((key) => a[key] === b[key]);
}

export async function createStaticServer(rootDirectory) {
  const root = resolveInsideProject(rootDirectory, 'STATIC_SERVER_ROOT');
  const contentTypes = new Map([
    ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'], ['.css', 'text/css; charset=utf-8'],
    ['.png', 'image/png'], ['.svg', 'image/svg+xml'], ['.json', 'application/json; charset=utf-8'],
  ]);
  const server = http.createServer(async (request, response) => {
    try {
      const rawPath = decodeURIComponent(new URL(request.url ?? '/', 'http://127.0.0.1').pathname);
      const relative = rawPath === '/' ? 'index.html' : rawPath.replace(/^\/+/, '');
      let target;
      try { target = assertPathInside(root, path.resolve(root, relative), 'STATIC_SERVER_TARGET'); }
      catch { response.writeHead(403).end('Forbidden'); return; }
      const metadata = await stat(target);
      const file = metadata.isDirectory() ? path.join(target, 'index.html') : target;
      const contentType = contentTypes.get(path.extname(file).toLowerCase()) ?? 'application/octet-stream';
      response.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-store' });
      createReadStream(file).pipe(response);
    } catch {
      response.writeHead(404).end('Not found');
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  assert(address && typeof address === 'object', 'STATIC_SERVER_ADDRESS_MISSING');
  return {
    origin: `http://127.0.0.1:${address.port}`,
    close: () => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())),
  };
}

export async function readJsonEvidence(name) {
  return JSON.parse(await readFile(path.join(validationRoot, name), 'utf8'));
}

export async function assertVisibleLocaleCoherence(page, { theme = 'kitty', mode = 'scene' } = {}) {
  const { messages, themeIds } = await loadProductLocaleContract(sourceRoot);
  assert(themeIds.includes(theme), `LOCALE_COHERENCE_UNKNOWN_THEME:${theme}`);
  const results = {};
  for (const locale of ['en', 'zh-TW']) {
    const expected = messages[locale];
    await page.evaluate(({ nextTheme, nextMode }) => {
      const api = window.__VOXELQR_TEST__;
      api.setTheme(nextTheme);
      api.setMode(nextMode);
    }, { nextTheme: theme, nextMode: mode });
    await page.locator(`[data-locale="${locale}"]`).click();
    const actual = await page.evaluate(() => {
      const text = (selector) => document.querySelector(selector)?.textContent?.trim();
      return {
        lang: document.documentElement.lang,
        title: text('#theme-title'),
        selected: document.querySelector('.theme-card[aria-pressed="true"]')?.dataset.theme,
        controls: text('#controls-title'),
        preview: document.querySelector('#garden-canvas')?.getAttribute('aria-label'),
        labels: [...document.querySelectorAll('[data-i18n]')].map((node) => [node.dataset.i18n, node.textContent.trim()]),
        accessible: [...document.querySelectorAll('[data-aria]')].map((node) => [node.dataset.aria, node.getAttribute('aria-label')]),
        names: [...document.querySelectorAll('.theme-card strong')].map((node) => node.textContent.trim()),
        descriptions: [...document.querySelectorAll('[data-theme-description]')].map((node) => node.textContent.trim()),
        tools: ['#pause-motion', '#fullscreen'].map((id) => document.querySelector(id).getAttribute('aria-label')),
      };
    });
    assert(actual.lang === (locale === 'en' ? 'en' : 'zh-Hant'), `LOCALE_LANG:${locale}`);
    assert(actual.selected === theme && actual.title === expected[theme], `LOCALE_SELECTION:${locale}`);
    assert(actual.controls === expected.content && actual.preview === expected.preview, `LOCALE_HEADINGS:${locale}`);
    const keys = new Set([...actual.labels, ...actual.accessible].map(([key]) => key));
    for (const key of ['url', 'text', 'offline', 'scene', 'closeup', 'scan', 'reset', 'exportQr', 'exportScene', 'edit', 'themes', 'allThemes', 'inputType']) {
      assert(keys.has(key), `LOCALE_LABEL_MISSING:${locale}:${key}`);
    }
    for (const [key, value] of [...actual.labels, ...actual.accessible]) {
      assert(value && expected[key] === value, `LOCALE_LABEL_MISMATCH:${locale}:${key}:${value}`);
    }
    assert(actual.names.length === themeIds.length && actual.descriptions.length === themeIds.length, `LOCALE_THEME_COUNT:${locale}`);
    themeIds.forEach((id, i) => {
      assert(actual.names[i] === expected[id] && actual.descriptions[i] === expected[id + 'Description'], `LOCALE_THEME:${locale}:${id}`);
    });
    assert([expected.pause, expected.resume].includes(actual.tools[0]), `LOCALE_PAUSE:${locale}`);
    assert([expected.fullscreen, expected.exitFullscreen].includes(actual.tools[1]), `LOCALE_FULLSCREEN:${locale}`);
    results[locale] = actual;
  }
  return results;
}

// Keep ordinary regression checks small. The longer trajectory, export and
// device performance suites can be run separately with --extended.
export async function checkWebBuild(name, inspect) {
  await ensureEvidenceDirs();
  const server = await createStaticServer(path.join(buildRoot, 'web'));
  let browser;
  try {
    browser = await chromium.launch({ headless: true, executablePath: chromePath, args: ['--enable-unsafe-swiftshader'] });
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', acceptDownloads: true,
    });
    const errors = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (['http:', 'https:'].includes(url.protocol) && url.origin !== server.origin) errors.push(request.url());
    });
    page.on('websocket', socket => errors.push(socket.url()));
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error' || /shader error|program failed to link|context lost/i.test(message.text())) errors.push(message.text());
    });
    await page.goto(server.origin, { waitUntil: 'load' });
    await waitForGarden(page);
    const report = await inspect(page);
    assert(errors.length === 0, `${name}: ${errors.join(' | ')}`);
    const file = await writeEvidence(name + '-validation.json', {
      version: validationVersion, generatedAtUtc: new Date().toISOString(), ...report, errors,
    });
    console.log(JSON.stringify({ name, version: validationVersion, file, status: 'PASS' }));
  } finally {
    await browser?.close();
    await server.close();
  }
}
