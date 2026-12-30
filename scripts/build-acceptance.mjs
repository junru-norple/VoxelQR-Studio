import { copyFile, mkdir, stat, readFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { assertPathInside, resolveInsideProject, workspaceRoot } from './root-containment.mjs';

const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const build = resolveInsideProject(path.join(workspaceRoot, 'build', 'v' + version), 'VERSIONED_BUILD');
const sources = [
  {
    source: resolveInsideProject(path.join(build, 'single', 'index.html'), 'ACCEPTANCE_WEB_SOURCE'),
    name: 'VoxelQR-Studio-Web.html',
    minimumBytes: 100_000,
  },
  {
    source: resolveInsideProject(path.join(build, 'windows', 'VoxelQR-Studio.exe'), 'ACCEPTANCE_WINDOWS_SOURCE'),
    name: 'VoxelQR-Studio.exe',
    minimumBytes: 10_000_000,
  },
];
const targetDirectory = resolveInsideProject(path.join(workspaceRoot, 'acceptance'), 'ACCEPTANCE_DIRECTORY');
for (const entry of sources) {
  const metadata = await stat(entry.source);
  if (!metadata.isFile() || metadata.size < entry.minimumBytes) throw new Error(`ACCEPTANCE_ARTIFACT_TOO_SMALL:${entry.name}:${metadata.size}`);
}
await mkdir(targetDirectory, { recursive: true });
const sha256 = async (file) => createHash('sha256').update(await readFile(file)).digest('hex');
const outputs = [];
for (const entry of sources) {
  const target = assertPathInside(targetDirectory, path.join(targetDirectory, entry.name), 'ACCEPTANCE_TARGET');
  await copyFile(entry.source, target);
  const metadata = await stat(target);
  const checksum = await sha256(target);
  if (checksum !== await sha256(entry.source)) throw new Error(`ACCEPTANCE_COPY_MISMATCH:${entry.name}`);
  outputs.push({ path: target, bytes: metadata.size, sha256: checksum });
}
console.log(JSON.stringify({ ACCEPTANCE_BUILD_GATE: 'BUILT', version, outputs }, null, 2));
