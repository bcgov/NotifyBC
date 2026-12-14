import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export async function readDeployedVersions(repositoryUrl) {
  const directory = await mkdtemp(join(tmpdir(), 'notifybc-versions-'));
  const options = {
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    timeout: 120000,
  };
  try {
    await execFileAsync('git', ['init', '--bare', '--quiet', directory], options);
    await execFileAsync('git', [
      '--git-dir', directory, 'fetch', '--depth=1', '--filter=blob:none',
      '--no-tags', repositoryUrl, 'gh-pages',
    ], options);
    const root = await execFileAsync('git', [
      '--git-dir', directory, 'ls-tree', '-d', '--name-only', 'FETCH_HEAD', '--', 'version',
    ], options);
    if (!root.stdout.trim()) return [];
    const versions = await execFileAsync('git', [
      '--git-dir', directory, 'ls-tree', '-d', '--name-only', 'FETCH_HEAD:version',
    ], options);
    return versions.stdout.split(/\r?\n/).filter(Boolean);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

export function versionsManifestPlugin(repositoryUrl) {
  let pending;
  return {
    name: 'notifybc-versions-manifest',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.method !== 'GET' || request.url.split('?')[0] !== '/NotifyBC/versions.json') {
          next();
          return;
        }
        pending ??= readDeployedVersions(repositoryUrl).finally(() => {
          pending = undefined;
        });
        pending.then(versions => {
          response.setHeader('Content-Type', 'application/json');
          response.end(JSON.stringify(versions));
        }).catch(error => {
          server.config.logger.error(`Unable to load documentation versions: ${error.message}`);
          response.statusCode = 500;
          response.end('Unable to load documentation versions');
        });
      });
    },
  };
}
