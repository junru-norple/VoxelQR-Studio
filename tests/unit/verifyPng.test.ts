import { PNG } from 'pngjs';
import QRCode from 'qrcode';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createStudioQr } from '../../src/core/qr';
import { verifyPng } from '../../src/core/verifyPng';
import { TOP_DOWN_EXPORT_MARGIN_MODULES, topDownExportSide } from '../../src/scene/VoxelGarden';

describe('PNG verification', () => {
  // Stand in for the browser's native-size image and canvas APIs in Node.
  // Both PNG parsing and QR decoding run on the actual encoded image.
  beforeEach(() => {
    let png: PNG;
    vi.stubGlobal('Image', class {
      src = '';
      get naturalWidth() { return png.width; }
      get naturalHeight() { return png.height; }
      async decode() {
        png = PNG.sync.read(Buffer.from(this.src.split(',')[1], 'base64'));
      }
    });
    vi.stubGlobal('document', {
      createElement: () => ({
        getContext: () => ({
          fillRect() {},
          drawImage() {},
          getImageData: () => ({ width: png.width, height: png.height, data: new Uint8ClampedArray(png.data) }),
        }),
      }),
    });
  });

  afterEach(() => { vi.unstubAllGlobals(); });

  it('requires an exact UTF-8 match including emoji, spaces, numbers and combining marks', async () => {
    const payload = '春天🌸 e\u0301 12345678901234567890';
    const png = await QRCode.toDataURL(payload, { errorCorrectionLevel: 'H' });
    expect(await verifyPng(png, payload)).toBe(true);
    expect(await verifyPng(png, payload.normalize('NFC'))).toBe(false);
    expect(await verifyPng(png, payload + ' ')).toBe(false);
  });

  it.each([
    ['X', 1, 25, 1001],
    ['X', 10, 25, 1001],
    ['X', 11, 25, 1001],
    ['1', 3057, 177, 1379],
  ] as const)('decodes the studio PNG for %s × %i at %i modules and %i pixels', async (character, count, size, side) => {
    const payload = character.repeat(count);
    const qr = createStudioQr(payload, 'text');
    expect(qr.size).toBe(size);
    const width = topDownExportSide(qr.size);
    expect(width).toBe(side);
    const png = await QRCode.toDataURL(payload, {
      errorCorrectionLevel: 'H', version: (qr.size - 17) / 4, margin: TOP_DOWN_EXPORT_MARGIN_MODULES / 2, width,
    });
    expect(await verifyPng(png, payload, qr.size + TOP_DOWN_EXPORT_MARGIN_MODULES)).toBe(true);
  });

  it('reads a dense version 40 PNG at fractional pitch without substituting the expected data', async () => {
    const payload = 'x'.repeat(1273);
    const png = await QRCode.toDataURL(payload, { errorCorrectionLevel: 'H', margin: 10, width: 1001 });
    expect(await verifyPng(png, payload, 177 + 20)).toBe(true);
    expect(await verifyPng(png, 'y'.repeat(1273), 177 + 20)).toBe(false);
  });

  it('rejects unreadable, corrupt and non-local images', async () => {
    const blank = new PNG({ width: 128, height: 128 });
    blank.data.fill(255);
    expect(await verifyPng(`data:image/png;base64,${PNG.sync.write(blank).toString('base64')}`, 'text')).toBe(false);
    expect(await verifyPng('data:image/png;base64,AAAA', 'text')).toBe(false);
    expect(await verifyPng('https://example.com/qr.png', 'text')).toBe(false);
  });
});
