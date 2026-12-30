import './styles.css';
import { icon, prismMark } from './icons';
import { verifyPng } from './core/verifyPng';
import { createStudioQr, type CanonicalQr, type PayloadType } from './core/qr';
import { t, type Locale, type MessageKey } from './i18n';
import {
  VoxelGarden,
  TOP_DOWN_EXPORT_MARGIN_MODULES,
  type GardenStats,
  type HeroAreaWindowMetric,
  type ProjectedCompositionMetric,
} from './scene/VoxelGarden';
import {
  KITTY_AUTHORING_SCALE,
  KITTY_VISUAL_FOOTPRINT_RADIUS_LOCAL,
  KITTY_VISUAL_X_SCALE,
  KITTY_VISUAL_Y_SCALE,
  KITTY_VISUAL_Z_SCALE,
  WANDERER_AUTHORING_SCALE,
  WANDERER_CHARACTER_SCALE,
  WANDERER_SILHOUETTE_DEPTH_SCALE,
} from './scene/v8Hero';
import {
  R3_KITTY_FOOT_CONTACT_Y,
  R3_KITTY_VISUAL_FOOTPRINT_RADIUS_LOCAL,
  R3_KITTY_VISUAL_X_SCALE,
  R3_KITTY_VISUAL_Y_SCALE,
  R3_KITTY_VISUAL_Z_SCALE,
  R3_WANDERER_FOOT_CONTACT_Y,
  R4_KITTY_LINEAR_SCALE,
  R4_WANDERER_LINEAR_SCALE,
} from './scene/r4CharacterContract';
import {
  R6_KITTY_SCAN_FOOTPRINT_RADIUS_LOCAL as KITTY_SCAN_FOOTPRINT_RADIUS_LOCAL,
} from './scene/r6KittyNaturalMotion';
import {
  R5_KITTY_LINEAR_SCALE_FROM_R3,
  R5_KITTY_LINEAR_SCALE_FROM_R4,
  R5_KITTY_MASK_CAMERA,
  R5_KITTY_MASK_DENOMINATOR,
  R5_KITTY_PROJECTED_SILHOUETTE_MAX,
  R5_KITTY_PROJECTED_SILHOUETTE_MIN,
  R5_KITTY_PROJECTED_SILHOUETTE_TARGET,
  R5_KITTY_SHADOW_SAFETY_MARGIN_LOCAL,
  R5_PHYSICAL_BOARD_QUIET_ZONE_MODULES,
} from './scene/r5CharacterContract';
import { isStudioThemeId, STUDIO_THEME_IDS, THEMES, type StudioThemeId } from './themes';

type Mode = 'scene' | 'closeup' | 'scan';
type InspectionView = 'front' | 'three-quarter' | 'three-quarter-rear' | 'side' | 'left-side' | 'right-side' | 'back' | 'low' | 'top' | 'top-oblique';
type StructureEvidenceMode = 'normal' | 'color-structure' | 'grayscale' | 'leafless';

interface RuntimeStats extends GardenStats {
  liveInputP95Ms: number;
  liveInputSamples: number;
  pendingInput: boolean;
  canvasCount: number;
  qrOverlayCount: number;
}

declare global {
  interface Window {
    __VOXELQR_TEST__: {
      setTheme: (theme: StudioThemeId) => void;
      setMode: (mode: Mode) => void;
      setLocale: (locale: Locale) => void;
      setPayload: (payload: string, type?: PayloadType) => Promise<void>;
      getQr: () => CanonicalQr | null;
      setInspectionView: (view: InspectionView) => void;
      setInspectionOrbitAngle: (angleDegrees: number) => void;
      resetView: () => void;
      setStructureEvidenceMode: (mode: StructureEvidenceMode) => void;
      getStats: () => RuntimeStats;
      getTreeMotionSample: () => unknown;
      getTreeStructureEvidence: () => unknown;
      getParticleMotionSample: () => unknown;
      getKittyMotionSample: () => unknown;
      measureKittyScanNoCatPixelDiff: (options?: { includeImages?: boolean }) => unknown;
      getR4CharacterContract: () => unknown;
      getR5CorrectionContract: () => unknown;
      getProjectedComposition: () => ProjectedCompositionMetric;
      measureSemanticHeroAreaWindow: (options?: {
        startTimeSeconds?: number;
        durationSeconds?: number;
        sampleHz?: number;
        resolution?: number;
        includeWorstMask?: boolean;
        includeExtremaMasks?: boolean;
        cameraMode?: 'top-down' | 'default';
        kittySubjectLinearScaleMultiplier?: number;
      }) => HeroAreaWindowMetric;
      setDiagnosticAnimationTime: (timeSeconds: number | null) => void;
      setKittyTestSeed: (sessionSeed: string | null) => void;
      captureTopDown: () => string;
      resetPerformanceMetrics: () => void;
      sampleFidelityFrame: (frameTime: number) => void;
    };
  }
}

const defaultPayload = 'https://example.com/voxelqr-studio';
let locale = readPreference<Locale>('voxelqr-locale', ['zh-TW', 'en'], 'zh-TW');
let theme = readPreference<StudioThemeId>('voxelqr-theme', STUDIO_THEME_IDS, 'sakura');
// Comparison links can point at a scene without replacing a saved preference.
const previewLink = new URLSearchParams(location.hash.slice(1));
const linkedTheme = STUDIO_THEME_IDS.find(id => id === previewLink.get('scene'));
if (linkedTheme) {
  theme = linkedTheme;
  const language = previewLink.get('lang');
  if (language === 'zh-TW' || language === 'en') locale = language;
  try { history.replaceState(null, '', location.href.split('#')[0]); } catch { /* file URL restrictions */ }
}
let payloadType: PayloadType = 'url';
let mode: Mode = 'scene';
let qr = createStudioQr(defaultPayload, payloadType);
let toastTimer = 0;
let inputFrame = 0;
let latestInputAt = performance.now();
const liveInputSamples: number[] = [];
const inputWaiters: Array<() => void> = [];

function readPreference<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const stored = localStorage.getItem(key);
    return stored && allowed.includes(stored as T) ? stored as T : fallback;
  } catch {
    return fallback;
  }
}

function savePreference(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch { /* storage may be unavailable in privacy mode */ }
}

function label(key: MessageKey): string {
  return t(locale, key);
}

const themeDescriptionKeys: Record<StudioThemeId, MessageKey> = {
  sakura: 'sakuraDescription',
  summer: 'summerDescription',
  maple: 'mapleDescription',
  ginkgo: 'ginkgoDescription',
  snow: 'snowDescription',
  sunset: 'sunsetDescription',
  ocean: 'oceanDescription',
  wanderer: 'wandererDescription',
  kitty: 'kittyDescription',
};

function themeDescription(id: StudioThemeId): string {
  return label(themeDescriptionKeys[id]);
}

function percentile(values: number[], value: number): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * value) - 1)];
}

const thumbnails = import.meta.glob<string>('./thumbnails/*.png', { eager: true, query: '?inline', import: 'default' });
const cameras = ['scene', 'closeup', 'scan'] as const;
let paused = false;
let immersive = false;
let composing = false;
let inputValid = true;
let revision = 0;
let verifying = false;
let inputIssue: MessageKey | null = null;

function copy(key: MessageKey): string {
  return `<span data-i18n="${key}">${label(key)}</span>`;
}

function themeCards(): string {
  return STUDIO_THEME_IDS.map((id) => `
    <button type="button" class="theme-card" data-theme="${id}" aria-pressed="${id === theme}">
      <img src="${thumbnails[`./thumbnails/${id}.png`]}" alt="" draggable="false">
      <strong data-i18n="${id}">${label(id)}</strong>
      <span class="visually-hidden" data-theme-description data-i18n="${themeDescriptionKeys[id]}">${themeDescription(id)}</span>
      <span class="selected-check">${icon('check')}</span>
    </button>`).join('');
}

// A fixed sequence keeps the tiny out-of-focus voxels in the same places
// when switching themes or languages. They sit behind the WebGL canvas.
function atmosphere(): string {
  const fraction = (n: number) => (Math.sin(n * 132.713) * 3198.24) % 1;
  const noise = (n: number) => Math.abs(fraction(n));
  return Array.from({ length: 68 }, (_, i) => {
    const size = 1.2 + Math.pow(noise(i + 73), 5) * 5;
    return `<b style="left:${(noise(i + 2) * 99).toFixed(2)}%;top:${(5 + noise(i + 315) * 85).toFixed(2)}%;width:${size.toFixed(1)}px;opacity:${(.15 + noise(i + 55) * .65).toFixed(2)};animation-delay:-${i * 1.43}s"></b>`;
  }).join('');
}

function appMarkup(): string {
  return `
    <main class="workspace">
      <header class="studio-header">
        <div class="brand">
          ${prismMark}
          <strong>VoxelQR <span>Studio</span></strong>
        </div>
        <div class="offline-badge"><i aria-hidden="true"></i>${copy('offline')}</div>
        <div class="language-toggle" role="group" data-aria="language">
          ${icon('globe')}
          <button type="button" data-locale="zh-TW" lang="zh-Hant">繁中</button>
          <button type="button" data-locale="en" lang="en">EN</button>
        </div>
      </header>
      <section class="stage" id="garden-stage" aria-label="Interactive 3D QR scene" data-same-scene="true">
        <div class="atmosphere" aria-hidden="true">
          <div class="floor"></div>
          <div class="motes">${atmosphere()}</div>
        </div>
        <div class="viewport">
          <canvas id="garden-canvas" aria-label="Interactive 3D voxel QR scene"></canvas>
          <p class="empty-note" data-i18n="noContent">${label('noContent')}</p>
        </div>
        <div class="stage-heading">
          <div class="scene-title">
            <div class="scene-position">
              <span id="scene-index"></span>
              <span class="scene-track" aria-hidden="true"><i></i></span>
              <span>${String(STUDIO_THEME_IDS.length).padStart(2, '0')}</span>
            </div>
            <div class="scene-name">
              <h1 id="theme-title" aria-live="polite">${label(theme)}</h1>
              <div class="arrows">
                <button type="button" id="previous" data-aria="previousTheme">${icon('previous')}</button>
                <button type="button" id="next" data-aria="nextTheme">${icon('next')}</button>
              </div>
            </div>
          </div>
          <div class="stage-actions">
            <button id="reset-view" class="round" type="button" data-aria="reset">${icon('reset')}</button>
            <button id="pause-motion" class="round" type="button"></button>
            <button id="fullscreen" class="round" type="button"></button>
          </div>
        </div>
        <div class="foot-controls">
          <div class="interaction">${icon('rotate')}${copy('drag')}<i></i>${copy('zoom')}</div>
          <div class="mode-switch" role="group" data-aria="view">
            ${cameras.map((view) => `<button type="button" data-mode="${view}" aria-pressed="${view === mode}">
              ${icon(view)}${copy(view)}</button>`).join('')}
          </div>
          <div class="matrix">${icon('matrix')}<span id="matrix-size"></span></div>
        </div>
      </section>
      <aside class="grow-panel" aria-labelledby="controls-title">
        <section class="input-section">
          <div class="panel-heading">
            <h2 id="controls-title"><label for="payload-input">${copy('content')}</label></h2>
            <div class="segmented" role="group" data-aria="inputType">
              <button type="button" data-payload-type="url">${copy('url')}</button>
              <button type="button" data-payload-type="text">${copy('text')}</button>
            </div>
          </div>
          <div class="input-box">
            <span id="input-icon"></span>
            <textarea id="payload-input" rows="1" spellcheck="false" autocapitalize="off" autocomplete="off"
              aria-describedby="encoded-output input-error">${defaultPayload}</textarea>
            <button type="button" id="clear-input" data-aria="clear">${icon('clear')}</button>
          </div>
          <div class="input-meta">
            <span class="visually-hidden"><i id="sync-dot"></i><span id="sync-status" role="status"></span></span>
            <span class="encoded">${icon('check')}${copy('encoded')}<output id="encoded-output" for="payload-input" dir="auto">${qr.payload}</output></span>
            <span id="input-error" role="alert"></span>
          </div>
        </section>
        <section class="theme-library" aria-labelledby="theme-label">
          <div class="panel-heading">
            <h2 id="theme-label">${copy('themes')}</h2>
            <button type="button" id="all-themes" aria-haspopup="dialog">${copy('allThemes')}${icon('next')}</button>
          </div>
          <div class="theme-grid">${themeCards()}</div>
        </section>
        <section class="export-actions">
          <button type="button" id="export-qr">${icon('download')}${copy('exportQr')}</button>
          <button type="button" id="export-scene">${icon('photo')}${copy('exportScene')}</button>
          <button type="button" id="edit-content">${copy('edit')}</button>
        </section>
      </aside>
      <dialog id="theme-picker" aria-labelledby="picker-title">
        <div class="panel-heading">
          <h2 id="picker-title">${copy('allThemes')}</h2>
          <button class="round" type="button" id="close-picker" data-aria="close">${icon('clear')}</button>
        </div>
      </dialog>
    </main>
    <div id="toast" class="toast" role="status" aria-live="polite"></div>`;
}

const app = required<HTMLDivElement>('#app');
app.innerHTML = appMarkup();
const payloadInput = required<HTMLTextAreaElement>('#payload-input');
const gardenCanvas = required<HTMLCanvasElement>('#garden-canvas');
const grid = required<HTMLElement>('.theme-grid');
const picker = required<HTMLDialogElement>('#theme-picker');
const qrButton = required<HTMLButtonElement>('#export-qr');
const output = required<HTMLOutputElement>('#encoded-output');
const garden = new VoxelGarden(gardenCanvas, qr, theme);
applyStageTheme();
bindEvents();
setPayloadType(payloadType, false);
renderLocale();
renderValidity();
revealTheme();
if ((linkedTheme === 'kitty' || linkedTheme === 'wanderer') && previewLink.get('view') === 'closeup') setMode('closeup');

function required<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`MISSING_ELEMENT:${selector}`);
  return element;
}

function bindEvents(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-payload-type]').forEach((button) => {
    button.addEventListener('click', () => setPayloadType(button.dataset.payloadType as PayloadType));
  });
  document.querySelectorAll<HTMLButtonElement>('[data-locale]').forEach((button) => {
    button.addEventListener('click', () => setLocale(button.dataset.locale as Locale));
  });
  grid.querySelectorAll<HTMLButtonElement>('[data-theme]').forEach((button) => {
    button.addEventListener('click', () => {
      setTheme(button.dataset.theme ?? '');
      if (picker.open) picker.close();
    });
  });
  document.querySelectorAll<HTMLButtonElement>('button[data-mode]').forEach((button) => {
    button.addEventListener('click', () => setMode(button.dataset.mode as Mode));
  });
  const changeTheme = (offset: number) => {
    const count = STUDIO_THEME_IDS.length;
    const from = STUDIO_THEME_IDS.indexOf(theme);
    setTheme(STUDIO_THEME_IDS[(from + count + offset) % count]);
  };
  required('#previous').addEventListener('click', () => changeTheme(-1));
  required('#next').addEventListener('click', () => changeTheme(1));
  const reset = required<HTMLButtonElement>('#reset-view');
  reset.hidden = true;
  const showReset = () => { if (mode === 'scene') reset.hidden = false; };
  gardenCanvas.addEventListener('pointerdown', showReset);
  gardenCanvas.addEventListener('wheel', showReset, { passive: true });
  required('#reset-view').addEventListener('click', resetView);
  required('#edit-content').addEventListener('click', () => setMode('scene'));
  required('#pause-motion').addEventListener('click', () => {
    paused = !paused;
    app.classList.toggle('paused', paused);
    garden.setPaused(paused);
    renderTools();
  });
  required('#fullscreen').addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', () => displayFullscreen(Boolean(document.fullscreenElement)));
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || picker.open) return;
    if (immersive) void toggleFullscreen();
    else if (mode === 'scan') setMode('scene');
  });
  required('#all-themes').addEventListener('click', () => {
    picker.append(grid);
    picker.showModal();
    grid.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
  });
  required('#close-picker').addEventListener('click', () => picker.close());
  picker.addEventListener('click', (event) => {
    if (event.target === picker) picker.close();
  });
  picker.addEventListener('close', () => {
    required('.theme-library').append(grid);
    revealTheme();
  });
  window.matchMedia('(max-width: 800px)').addEventListener('change', () => {
    if (picker.open) picker.close();
    revealTheme();
  });
  required('#clear-input').addEventListener('click', () => {
    payloadInput.value = '';
    payloadInput.focus();
    scheduleLiveUpdate();
  });
  qrButton.addEventListener('click', exportQr);
  required('#export-scene').addEventListener('click', exportScene);
  payloadInput.addEventListener('compositionstart', () => {
    composing = true;
    scheduleLiveUpdate();
  });
  payloadInput.addEventListener('compositionend', () => {
    composing = false;
    scheduleLiveUpdate();
  });
  payloadInput.addEventListener('input', scheduleLiveUpdate);
}

function setPayloadType(next: PayloadType, update = true): void {
  payloadType = next;
  document.querySelectorAll<HTMLButtonElement>('[data-payload-type]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.payloadType === next));
  });
  required('#input-icon').innerHTML = icon(next);
  payloadInput.inputMode = next === 'url' ? 'url' : 'text';
  payloadInput.placeholder = next === 'url' ? label('payloadHintUrl') : label('payloadHintText');
  if (update) scheduleLiveUpdate();
}

// Invalidate synchronously. A queued frame or an older PNG decode must never
// re-enable the previous payload after the user edits or clears the field.
function scheduleLiveUpdate(): void {
  latestInputAt = performance.now();
  revision++;
  required('#toast').classList.remove('is-visible');
  inputValid = false;
  inputIssue = null;
  renderValidity();
  if (!inputFrame) inputFrame = requestAnimationFrame(commitLiveUpdate);
}

function commitLiveUpdate(): void {
  inputFrame = 0;
  if (composing) return;
  try {
    const next = createStudioQr(payloadInput.value, payloadType);
    garden.setQr(next);
    qr = next;
    inputValid = true;
    liveInputSamples.push(performance.now() - latestInputAt);
    if (liveInputSamples.length > 240) liveInputSamples.shift();
  } catch (error) {
    const reason = error instanceof Error ? error.message : '';
    inputIssue = reason === 'PAYLOAD_TOO_LONG' ? 'tooLong' : reason === 'EMPTY_PAYLOAD' ? 'noContent' : 'failed';
    if (mode === 'scan') setMode('scene');
  } finally {
    renderValidity();
    inputWaiters.splice(0).forEach((resolve) => resolve());
  }
}

function waitForInputCommit(): Promise<void> {
  if (!inputFrame && !composing) return Promise.resolve();
  return new Promise((resolve) => inputWaiters.push(resolve));
}

function renderValidity(): void {
  const state = inputValid ? 'synchronized' : inputIssue ? 'needsInput' : 'syncing';
  app.dataset.state = state;
  required('#matrix-size').textContent = inputValid ? `${qr.size} × ${qr.size}` : '';
  required<HTMLElement>('#sync-dot').dataset.state = state;
  required('#sync-status').textContent = label(state);
  required('#input-error').textContent = inputIssue ? label(inputIssue) : '';
  required('.empty-note').textContent = label(inputIssue ?? 'noContent');
  output.textContent = output.title = inputValid ? qr.payload : '';
  payloadInput.setAttribute('aria-invalid', String(Boolean(inputIssue)));
  required<HTMLButtonElement>('#clear-input').disabled = !payloadInput.value;
  required<HTMLButtonElement>('button[data-mode="scan"]').disabled = !inputValid;
  required<HTMLButtonElement>('#export-scene').disabled = !inputValid;
  qrButton.disabled = !inputValid || verifying;
  qrButton.setAttribute('aria-busy', String(verifying));
  qrButton.querySelector('span')!.textContent = label(verifying ? 'checking' : 'exportQr');
}

function revealTheme(): void {
  const card = grid.querySelector<HTMLElement>('[aria-pressed="true"]');
  if (!card || picker.open || grid.scrollWidth <= grid.clientWidth) return;
  const center = card.getBoundingClientRect().left - grid.getBoundingClientRect().left + card.offsetWidth / 2;
  grid.scrollLeft += center - grid.clientWidth / 2;
}

function setTheme(value: string): void {
  if (!isStudioThemeId(value)) return;
  if (value !== theme) {
    revision++;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      required('#theme-title').animate([
        { opacity: 0.25, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ], { duration: 280, easing: 'cubic-bezier(.21,.73,.26,1)' });
    }
  }
  theme = value;
  savePreference('voxelqr-theme', theme);
  grid.querySelectorAll<HTMLButtonElement>('[data-theme]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.theme === theme));
  });
  required('#theme-title').textContent = label(theme);
  garden.setTheme(theme);
  applyStageTheme();
  revealTheme();
}

function resetView(): void {
  setMode('scene');
  garden.resetView();
  required<HTMLButtonElement>('#reset-view').hidden = true;
}

function setMode(next: Mode): void {
  if (next === 'scan' && !inputValid) return;
  const leavingScan = mode === 'scan' && next !== mode;
  mode = next;
  document.body.dataset.mode = mode;
  document.querySelectorAll<HTMLButtonElement>('button[data-mode]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  });
  if (mode !== 'scan') garden.setCloseUp(mode === 'closeup');
  garden.setScanMode(mode === 'scan');
  if (leavingScan) revealTheme();
}

function setLocale(next: Locale): void {
  locale = next;
  savePreference('voxelqr-locale', locale);
  renderLocale();
  renderValidity();
  revealTheme();
}

function renderLocale(): void {
  document.documentElement.lang = locale === 'zh-TW' ? 'zh-Hant' : 'en';
  document.querySelectorAll<HTMLButtonElement>('[data-locale]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.locale === locale));
  });
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((element) => {
    element.textContent = label(element.dataset.i18n as MessageKey);
  });
  document.querySelectorAll<HTMLElement>('[data-aria]').forEach((element) => {
    const text = label(element.dataset.aria as MessageKey);
    element.setAttribute('aria-label', text);
    if (element instanceof HTMLButtonElement) element.title = text;
  });
  required('#theme-title').textContent = label(theme);
  required('.stage').setAttribute('aria-label', label('preview'));
  gardenCanvas.setAttribute('aria-label', label('preview'));
  required('button[data-mode="scene"]').setAttribute('title', label('sceneTip'));
  required('.interaction').setAttribute('title', label('sceneTip'));
  payloadInput.placeholder = payloadType === 'url' ? label('payloadHintUrl') : label('payloadHintText');
  renderTools();
}

function renderTools(): void {
  const tools = [
    ['#pause-motion', paused ? 'resume' : 'pause'],
    ['#fullscreen', immersive ? 'exitFullscreen' : 'fullscreen'],
  ] as const;
  for (const [selector, key] of tools) {
    const button = required<HTMLButtonElement>(selector);
    button.setAttribute('aria-label', label(key));
    button.title = label(key);
    button.innerHTML = icon(key);
  }
}

function displayFullscreen(active: boolean): void {
  immersive = active;
  document.body.classList.toggle('immersive', active);
  renderTools();
  if (!active) revealTheme();
}

async function toggleFullscreen(): Promise<void> {
  if (document.fullscreenElement) {
    await document.exitFullscreen();
    return;
  }
  if (immersive) return displayFullscreen(false);
  // A full-window scene remains available on browsers without native fullscreen.
  displayFullscreen(true);
  if (document.fullscreenEnabled) {
    try { await document.documentElement.requestFullscreen(); } catch { /* keep the full-window view */ }
  }
}

function applyStageTheme(): void {
  const palette = THEMES[theme];
  app.dataset.palette = theme;
  const index = STUDIO_THEME_IDS.indexOf(theme) + 1;
  required('#scene-index').textContent = String(index).padStart(2, '0');
  app.style.setProperty('--progress', (index / STUDIO_THEME_IDS.length * 100) + '%');
  app.style.setProperty('--ambient', palette.mid);
  app.style.setProperty('--light', palette.bright);
  app.style.setProperty('--petal', palette.highlight);
}

function downloadData(name: string, data: string): void {
  const anchor = document.createElement('a');
  anchor.download = name;
  anchor.href = data;
  anchor.click();
}

async function exportQr(): Promise<void> {
  if (!inputValid || verifying) return;
  const ticket = revision;
  verifying = true;
  renderValidity();
  try {
    const png = garden.captureTopDown();
    const matches = await verifyPng(png, qr.payload, qr.size + TOP_DOWN_EXPORT_MARGIN_MODULES);
    if (ticket !== revision || !inputValid) return;
    if (!matches) return showToast(label('verifyFailed'));
    downloadData(`VoxelQR-Studio-${theme}-top-view.png`, png);
    showToast(label('downloadedQr'));
  } catch {
    if (ticket === revision) showToast(label('verifyFailed'));
  } finally {
    verifying = false;
    renderValidity();
  }
}

function exportScene(): void {
  if (!inputValid) return;
  try {
    downloadData(`VoxelQR-Studio-${theme}-scene.png`, garden.captureScene());
    showToast(label('downloadedScene'));
  } catch {
    showToast(label('sceneFailed'));
  }
}

function showToast(message: string): void {
  const toast = required<HTMLElement>('#toast');
  toast.textContent = message;
  toast.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 3600);
}

window.__VOXELQR_TEST__ = {
  setTheme: (next) => setTheme(next),
  setMode: (next) => setMode(next),
  setLocale: (next) => setLocale(next),
  setInspectionView: (view) => garden.setInspectionView(view),
  setInspectionOrbitAngle: (angleDegrees) => garden.setInspectionOrbitAngle(angleDegrees),
  resetView,
  setStructureEvidenceMode: (mode) => garden.setStructureEvidenceMode(mode),
  setPayload: async (payload, type = 'text') => {
    setPayloadType(type, false);
    payloadInput.value = payload;
    scheduleLiveUpdate();
    await waitForInputCommit();
  },
  getQr: () => inputValid ? qr : null,
  getStats: () => ({
    ...garden.getStats(),
    liveInputP95Ms: percentile(liveInputSamples, 0.95),
    liveInputSamples: liveInputSamples.length,
    pendingInput: Boolean(inputFrame),
    canvasCount: document.querySelectorAll('canvas').length,
    qrOverlayCount: document.querySelectorAll('canvas:not(#garden-canvas), img[data-qr], svg[data-qr], .qr-overlay, .scan-mat').length,
  }),
  getTreeMotionSample: () => garden.getTreeMotionSample(),
  getTreeStructureEvidence: () => garden.getTreeStructureEvidence(),
  getParticleMotionSample: () => garden.getParticleMotionSample(),
  getKittyMotionSample: () => garden.getKittyMotionSample(),
  measureKittyScanNoCatPixelDiff: (options) => garden.measureKittyScanNoCatPixelDiff(options),
  getR4CharacterContract: () => ({
    schemaVersion: 'voxelqr-r4-character-transform-v1',
    gateBasis: 'direct R3 transform coefficients; screen-space occupancy is evidence only',
    wanderer: {
      requiredLinearScale: R4_WANDERER_LINEAR_SCALE,
      r3: {
        authoring: 1,
        character: 1,
        depth: 1,
        footContactBottomLocal: R3_WANDERER_FOOT_CONTACT_Y,
      },
      r4: {
        authoring: WANDERER_AUTHORING_SCALE,
        character: WANDERER_CHARACTER_SCALE,
        depth: WANDERER_SILHOUETTE_DEPTH_SCALE,
        linearAxes: {
          x: WANDERER_CHARACTER_SCALE,
          y: WANDERER_CHARACTER_SCALE,
          z: WANDERER_CHARACTER_SCALE * WANDERER_SILHOUETTE_DEPTH_SCALE,
        },
        footContactBottomLocal: R3_WANDERER_FOOT_CONTACT_Y,
      },
    },
    kitty: {
      requiredLinearScale: R4_KITTY_LINEAR_SCALE,
      r3: {
        authoring: 1,
        visualX: R3_KITTY_VISUAL_X_SCALE,
        visualY: R3_KITTY_VISUAL_Y_SCALE,
        visualZ: R3_KITTY_VISUAL_Z_SCALE,
        visualFootprintRadiusLocal: R3_KITTY_VISUAL_FOOTPRINT_RADIUS_LOCAL,
        scanFootprintRadiusLocal: KITTY_SCAN_FOOTPRINT_RADIUS_LOCAL,
        footContactBottomLocal: R3_KITTY_FOOT_CONTACT_Y,
      },
      r4: {
        authoring: KITTY_AUTHORING_SCALE,
        visualX: R3_KITTY_VISUAL_X_SCALE * R4_KITTY_LINEAR_SCALE,
        visualY: R3_KITTY_VISUAL_Y_SCALE * R4_KITTY_LINEAR_SCALE,
        visualZ: R3_KITTY_VISUAL_Z_SCALE * R4_KITTY_LINEAR_SCALE,
        visualFootprintRadiusLocal: R3_KITTY_VISUAL_FOOTPRINT_RADIUS_LOCAL * R4_KITTY_LINEAR_SCALE,
        scanFootprintRadiusLocal: KITTY_SCAN_FOOTPRINT_RADIUS_LOCAL,
        linearAxes: {
          x: R4_KITTY_LINEAR_SCALE,
          y: R4_KITTY_LINEAR_SCALE,
          z: R4_KITTY_LINEAR_SCALE,
        },
        footContactBottomLocal: R3_KITTY_FOOT_CONTACT_Y,
      },
    },
  }),
  getR5CorrectionContract: () => ({
    schemaVersion: 'voxelqr-r5-correction-contract-v1',
    acceptanceBasis: 'deterministic object-ID silhouette pixels divided by full physical board top mask pixels',
    aabbAcceptanceRole: 'informational-only-not-a-gate',
    kitty: {
      r4PreservedBaseline: {
        linearScaleFromR3: R4_KITTY_LINEAR_SCALE,
        modelTailPaletteAnimationStylePreserved: true,
      },
      r5: {
        linearScaleFromR4: R5_KITTY_LINEAR_SCALE_FROM_R4,
        linearScaleFromR3: R5_KITTY_LINEAR_SCALE_FROM_R3,
        actualVisualScale: {
          x: KITTY_VISUAL_X_SCALE,
          y: KITTY_VISUAL_Y_SCALE,
          z: KITTY_VISUAL_Z_SCALE,
        },
        actualVisualFootprintRadiusLocal: KITTY_VISUAL_FOOTPRINT_RADIUS_LOCAL,
        silhouette: {
          target: R5_KITTY_PROJECTED_SILHOUETTE_TARGET,
          min: R5_KITTY_PROJECTED_SILHOUETTE_MIN,
          max: R5_KITTY_PROJECTED_SILHOUETTE_MAX,
          camera: R5_KITTY_MASK_CAMERA,
          denominator: R5_KITTY_MASK_DENOMINATOR,
        },
        navigation: {
          quietZoneModules: R5_PHYSICAL_BOARD_QUIET_ZONE_MODULES,
          responsiveScaleBasis: '(N + 2 * quietZone) / (33 + 2 * quietZone)',
          shadowSafetyMarginLocal: R5_KITTY_SHADOW_SAFETY_MARGIN_LOCAL,
          fullPhysicalBoardCoverageRequired: true,
        },
        scan: {
          characterGroupRenderable: false,
          characterCapsRenderable: false,
          exactPoseSnapshotRequired: true,
          revealOnlyAfterExploreRestore: true,
        },
      },
    },
    wanderer: {
      r4ScalePreserved: true,
      continuousFullNeckLoop: true,
      knot: 'side-front',
      tails: ['short-forward-outward', 'long-side-down'],
    },
  }),
  getProjectedComposition: () => garden.getProjectedComposition(),
  measureSemanticHeroAreaWindow: (options) => garden.measureSemanticHeroAreaWindow(options),
  setDiagnosticAnimationTime: (timeSeconds) => garden.setDiagnosticAnimationTime(timeSeconds),
  setKittyTestSeed: (sessionSeed) => garden.setKittyTestSeed(sessionSeed),
  captureTopDown: () => {
    if (!inputValid) throw new Error('NO_VALID_QR');
    return garden.captureTopDown();
  },
  resetPerformanceMetrics: () => garden.resetPerformanceMetrics(),
  sampleFidelityFrame: (frameTime) => garden.sampleFidelityFrame(frameTime),
};

window.addEventListener('beforeunload', () => garden.dispose(), { once: true });
