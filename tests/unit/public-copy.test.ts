import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFile(file, 'utf8');
const publicDocumentation = [
  'README.md',
  'README_FIRST.txt',
  'RELEASE_NOTES_v1.2.1.md',
  'CHANGELOG.md',
  'docs/ARCHITECTURE.md',
  'docs/DESIGN.md',
  'docs/QR_PIPELINE.md',
  'docs/RELEASE_VALIDATION.md',
  'docs/SECURITY.md',
  'docs/TESTING.md',
] as const;
const localizedAssets = [
  'docs/assets/v1.2.1/pixel-wanderer-scene.en.png',
  'docs/assets/v1.2.1/pixel-wanderer-scene.zh-TW.png',
  'docs/assets/v1.2.1/voxel-kitty-scene.en.png',
  'docs/assets/v1.2.1/voxel-kitty-scene.zh-TW.png',
  'docs/assets/v1.2.1/scan-view.en.png',
  'docs/assets/v1.2.1/scan-view.zh-TW.png',
] as const;

describe('current public bilingual copy contract', () => {
  it('uses scene language and a bilingual default README in UI, accessibility, themes, and metadata', async () => {
    const [i18n, main, themes, readme, readmeFirst, license, licenseZh, index, packageJson, builder, notices] = await Promise.all([
      read('src/i18n.ts'), read('src/main.ts'), read('src/themes.ts'), read('README.md'),
      read('README_FIRST.txt'), read('LICENSE'), read('LICENSE.zh-TW.md'),
      read('index.html'), read('package.json'), read('electron-builder.yml'), read('THIRD_PARTY_NOTICES.md'),
    ]);
    expect(`${i18n}\n${themes}\n${readme}\n${index}`).not.toMatch(/\bgarden\b/i);
    expect(main).toContain('aria-label="Interactive 3D QR scene"');
    expect(main).toContain('aria-label="Interactive 3D voxel QR scene"');
    expect(main).not.toMatch(/aria-label="[^"]*\bgarden\b/i);
    expect(main).toContain('data-theme-description');
    expect(main).not.toContain('${palette.signature}');
    expect(`${packageJson}\n${builder}\n${notices}`).not.toMatch(/VoxelQR(?:[ _-])Garden|\bformerly\b/i);
    expect(`${license}\n${licenseZh}\n${readme}\n${readmeFirst}`).toContain('VoxelQR Studio contributors');
    expect(`${license}\n${licenseZh}\n${readme}\n${readmeFirst}`).not.toMatch(/VoxelQR(?:[ _-])Garden contributors/i);
    expect(`${readme}\n${readmeFirst}\n${notices}`).toContain('Enzo Manuel Mangano');
    expect(`${readme}\n${readmeFirst}\n${notices}`).toContain('https://github.com/enzomanuelmangano/demos');
    expect(readme).toContain('[English](#english) | [繁體中文](#traditional-chinese)');
    expect(readme).toContain('<a id="english"></a>');
    expect(readme).toContain('<a id="traditional-chinese"></a>');
    for (const credit of ['three.js authors', '2012 Ryan Day', '2009 Kazuhiko Arase', 'Wyatt Baldwin', 'Electron contributors']) {
      expect(notices).toContain(credit);
    }
    const releases = 'https://github.com/junru-norple/VoxelQR-Studio/releases/';
    const zip = releases + 'download/v1.2.1/VoxelQR-Studio-v1.2.1.zip';
    for (const doc of [readme, await read('RELEASE_NOTES_v1.2.1.md')]) {
      for (const url of [zip, zip + '.sha256', releases + 'tag/v1.2.1']) {
        expect(doc.split('](' + url + ')')).toHaveLength(3);
      }
    }
    expect(readmeFirst.split(releases + 'tag/v1.2.1')).toHaveLength(3);
    for (const asset of localizedAssets) expect(readme).toContain(asset);
    expect(readme).not.toMatch(/docs[\\/]assets[\\/]v1\.(?:0\.0|1\.[01]|2\.0)/i);
  });

  it('keeps formal public copy free of internal workflow language and obsolete names', async () => {
    const [documents, readme, readmeFirst, releaseNotes, i18n] = await Promise.all([
      Promise.all(publicDocumentation.map(read)).then((parts) => parts.join('\n')),
      read('README.md'),
      read('README_FIRST.txt'),
      read('RELEASE_NOTES_v1.2.1.md'),
      read('src/i18n.ts'),
    ]);
    expect(documents).not.toMatch(/28%\s*[–-]\s*35%/u);
    expect(documents).not.toMatch(/8%\s*[–-]\s*12%/u);
    expect(documents).not.toContain('0.08016706');
    expect(documents).not.toMatch(/\bR(?:[3-9]|[1-9][0-9])\b/u);
    expect(documents).not.toMatch(/\bcandidate\b|\brejected\b|accepted\s+(?:R5\s+appearance|baseline|v1\.1\.0\s+product\s+baseline)/i);
    expect(documents).not.toMatch(/候選|退件|人工驗收|已接受的\s*v1\.1\.0\s*產品基線/u);
    expect(documents).not.toMatch(/docs[\\/]assets[\\/]v1\.(?:0\.0|1\.[01]|2\.0)/i);
    expect(documents).not.toMatch(/Summer tree|Snow tree|Ocean waves/u);
    expect(documents).not.toMatch(/夏樹|雪樹/u);

    const englishNames = 'Sakura, Summer Grove, Maple, Ginkgo, Snow Pine, Sunset, Ocean Waves, Pixel Wanderer, and Voxel Kitty';
    const traditionalChineseNames = '櫻花、盛夏綠蔭、楓葉、銀杏、雪松、日落、海浪、像素旅兔及 Voxel Kitty';
    for (const document of [readme, readmeFirst, releaseNotes]) {
      expect(document).toContain(englishNames);
      expect(document).toContain(traditionalChineseNames);
    }
    expect(i18n).toContain("summer: 'Summer Grove'");
    expect(i18n).toContain("snow: 'Snow Pine'");
    expect(i18n).toContain("ocean: 'Ocean Waves'");
    expect(i18n).toContain("summer: '盛夏綠蔭'");
    expect(i18n).toContain("snow: '雪松'");
    expect(i18n).toContain("sunset: '日落'");
    expect(i18n).toContain("kitty: 'Voxel Kitty'");

    for (const phrase of ['Top-down scan', 'VoxelQR Studio v1.2.1', '俯視掃描', '下載 QR 圖', 'jsQR', '1001', 'VoxelQR-Studio-v1.2.1.zip']) expect(readme).toContain(phrase);
    expect(readme).not.toMatch(/occupies about 8%|Product mechanics are unchanged|產品機制與 v1\.1\.0 相同/);
  });

  it('keeps internal technical identifiers while removing public scene wording', async () => {
    const main = await read('src/main.ts');
    expect(main).toContain('#garden-canvas');
    expect(main).toContain('new VoxelGarden');
    expect(main).not.toContain('Choose a garden');
    expect(main).not.toContain('Interactive 3D QR garden');
  });
});