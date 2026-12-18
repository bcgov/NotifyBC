import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { readDeployedVersions } from '../.vuepress/versions-manifest.js';

test('reads the current deployed directories instead of local refs', async () => {
  const repository = await mkdtemp(join(tmpdir(), 'notifybc-version-test-'));
  const git = (...args) => execFileSync('git', ['-C', repository, ...args], {
    stdio: 'pipe',
  });
  try {
    git('init', '--quiet', '--initial-branch=gh-pages');
    const addVersion = async version => {
      const directory = join(repository, 'version', version);
      await mkdir(directory, { recursive: true });
      await writeFile(join(directory, 'index.html'), version);
      git('add', 'version');
      git('-c', 'user.name=Test', '-c', 'user.email=test@example.com',
        'commit', '--quiet', '-m', 'Publish version');
    };
    await addVersion('6.4');
    assert.deepEqual(await readDeployedVersions(repository), ['6.4']);
    await addVersion('6.5');
    assert.deepEqual(await readDeployedVersions(repository), ['6.4', '6.5']);
    git('rm', '-r', 'version/6.4');
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.com',
      'commit', '--quiet', '-m', 'Remove version');
    assert.deepEqual(await readDeployedVersions(repository), ['6.5']);
  } finally {
    await rm(repository, { recursive: true, force: true });
  }
});
