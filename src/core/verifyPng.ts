import jsQR from 'jsqr';

// A fractional pixel pitch can confuse jsQR's locator on dense square exports.
// Sample the PNG at each module center, including the margins, then magnify
// those exact colors for a second read. No expected payload enters this step.
function retryAtModuleCenters(pixels: ImageData, modules: number) {
  const scale = 5;
  const side = modules * scale;
  const pitch = pixels.width / modules;
  const coordinates = Array.from({ length: side }, (_, i) => Math.floor((Math.floor(i / scale) + 0.5) * pitch));
  const source = new Uint32Array(pixels.data.buffer, pixels.data.byteOffset, pixels.width * pixels.height);
  const scaled = new Uint32Array(side * side);
  let offset = 0;
  for (const y of coordinates) {
    for (const x of coordinates) scaled[offset++] = source[y * pixels.width + x];
  }
  return jsQR(new Uint8ClampedArray(scaled.buffer), side, side, { inversionAttempts: 'dontInvert' });
}

/** Read the exported PNG itself. The optional width includes both quiet margins. */
export async function verifyPng(dataUrl: string, expected: string, fullWidthModules?: number): Promise<boolean> {
  if (!expected || !dataUrl.startsWith('data:image/png;base64,')) return false;

  try {
    const image = new Image();
    image.src = dataUrl;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    if (!context) return false;
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    let code = jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: 'dontInvert' });
    if (!code && fullWidthModules && pixels.width === pixels.height) {
      code = retryAtModuleCenters(pixels, fullWidthModules);
    }
    if (!code) return false;
    const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
    return utf8.decode(Uint8Array.from(code.binaryData)) === expected;
  } catch {
    return false;
  }
}
