import assert from 'node:assert/strict';
import test from 'node:test';
import { getCurrentVersion, getVersionDestination, getVersionPath, loadVersions } from '../.vuepress/components/versions.js';

test('loads and sorts the deployed versions without the GitHub API', async () => {
  const versions = await loadVersions(async url => {
    assert.equal(url, '/NotifyBC/versions.json');
    return { ok: true, json: async () => ['6.4', '1.15', '6.10', '6.4'] };
  });
  assert.deepEqual(versions, ['6.10', '6.4', '1.15']);
});

test('reports unavailable or invalid version manifests', async () => {
  await assert.rejects(loadVersions(async () => ({ ok: false, status: 404 })), /404/);
  await assert.rejects(loadVersions(async () => ({
    ok: true,
    json: async () => ['6.4', '../other'],
  })), /Invalid documentation version manifest/);
});

test('switches between main, preview, and versioned pages', () => {
  const paths = [
    ['/NotifyBC/docs/quickstart/', 'main'],
    ['/NotifyBC/preview/docs/quickstart/', 'preview'],
    ['/NotifyBC/version/6.4/docs/quickstart/', '6.4'],
  ];
  for (const [pathname, current] of paths) {
    assert.equal(getCurrentVersion(pathname), current);
    assert.equal(getVersionPath(pathname, 'main'), paths[0][0]);
    assert.equal(getVersionPath(pathname, 'preview'), paths[1][0]);
    assert.equal(getVersionPath(pathname, '6.4'), paths[2][0]);
  }
  assert.equal(getVersionPath('/NotifyBC/version/6.4/', 'main'), '/NotifyBC/');
  assert.equal(
    getVersionDestination('/NotifyBC/docs/quickstart/', '6.4', true),
    'https://bcgov.github.io/NotifyBC/version/6.4/docs/quickstart/',
  );
  assert.equal(
    getVersionDestination('/NotifyBC/docs/quickstart/', '6.4', false),
    '/NotifyBC/version/6.4/docs/quickstart/',
  );
});
