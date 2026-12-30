import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { Arch, Platform, build } from 'electron-builder';

const root = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(import.meta.url);
const { version } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
const electron = require('electron/package.json');
const input = path.join(root, '_workspace', 'build', 'v' + version, 'single', 'index.html');
if (!readFileSync(input, 'utf8').includes('VoxelQR Studio')) throw new Error('SINGLE_HTML_REQUIRED');

// All renderer dependencies are bundled in the one offline HTML file.
// The desktop entry and its preload use only Electron and Node built-ins.
await build({
  projectDir: root,
  targets: Platform.WINDOWS.createTarget('portable', Arch.x64),
  config: {
    extends: path.join(root, 'electron-builder.yml'),
    electronDist: path.join(path.dirname(require.resolve('electron/package.json')), 'dist'),
    electronVersion: electron.version,
    directories: { output: '_workspace/build/v' + version + '/windows' },
    beforeBuild: async () => false,
  },
  publish: 'never',
});
