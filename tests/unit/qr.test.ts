import { describe, expect, it } from 'vitest';
import { canonicalizePayload, createCanonicalQr, createStudioQr } from '../../src/core/qr';

describe('canonical QR core', () => {
  it('normalizes a protocol-less URL and exposes the exact payload', () => {
    expect(canonicalizePayload(' example.com/path ', 'url')).toBe('https://example.com/path');
    expect(createCanonicalQr(' example.com/path ', 'url').payload).toBe('https://example.com/path');
  });

  it('preserves UTF-8 text exactly apart from surrounding whitespace', () => {
    const payload = '櫻花 Garden／春 2026';
    expect(createCanonicalQr(`  ${payload}  `, 'text').payload).toBe(payload);
  });

  it('is deterministic for identical canonical input', () => {
    const first = createCanonicalQr('https://example.com/?a=1#garden', 'url');
    const second = createCanonicalQr('https://example.com/?a=1#garden', 'url');
    expect(second.matrix).toEqual(first.matrix);
  });

  it.each([
    ['1', 3057],
    ['A', 1852],
    ['a', 1273],
    ['雪', 424],
    ['🌸', 318],
  ] as const)('honors level H capacity for %s at %i repeats', (character, limit) => {
    const payload = character.repeat(limit);
    expect(createCanonicalQr(payload, 'text')).toMatchObject({ payload, size: 177 });
    expect(() => createCanonicalQr(payload + character, 'text')).toThrow('PAYLOAD_TOO_LONG');
  });

  it('checks capacity after adding the URL scheme and trimming', () => {
    const path = 'a'.repeat(1273 - 'https://'.length);
    expect(createCanonicalQr(` ${path} `, 'url').payload).toBe(`https://${path}`);
    expect(() => createCanonicalQr(`${path}a`, 'url')).toThrow('PAYLOAD_TOO_LONG');
  });

  it('rejects empty and oversized pastes', () => {
    expect(() => createCanonicalQr(' ', 'text')).toThrow('EMPTY_PAYLOAD');
    expect(() => createCanonicalQr('1a'.repeat(500_000), 'text')).toThrow('PAYLOAD_TOO_LONG');
  });
});

describe('minimum studio symbol size', () => {
  it.each(['VOXEL', '1', '花'])('keeps an alignment target for short text %s', payload => {
    const qr = createStudioQr(payload, 'text');
    expect(qr.payload).toBe(payload);
    expect(qr.size).toBe(25);
    expect(qr.reserved?.[18 * qr.size + 18]).toBe(1);
    expect(qr.matrix[18][18]).toBe(true);
  });
  it('keeps the original matrix for larger codes', () => {
    const payload = 'https://example.com/voxelqr-studio';
    expect(createStudioQr(payload, 'url')).toEqual(createCanonicalQr(payload, 'url'));
  });
});
