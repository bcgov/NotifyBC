const sitePath = '/NotifyBC';
const sitePathPattern = /^(\/NotifyBC)(?:\/(preview|version\/[^/]+))?(?=\/|$)(.*)$/i;

export function getCurrentVersion(pathname) {
  const match = pathname.match(sitePathPattern);
  if (!match) throw new Error(`Unexpected documentation path: ${pathname}`);
  if (!match[2]) return 'main';
  return match[2].toLowerCase() === 'preview'
    ? 'preview'
    : match[2].slice('version/'.length);
}

export function getVersionPath(pathname, version) {
  const match = pathname.match(sitePathPattern);
  if (!match) throw new Error(`Unexpected documentation path: ${pathname}`);
  const suffix = version === 'main' ? '' : version === 'preview'
    ? '/preview'
    : `/version/${version}`;
  return `${match[1]}${suffix}${match[3] || '/'}`;
}

export function getVersionDestination(pathname, version, isDev) {
  const path = getVersionPath(pathname, version);
  return isDev && /^\d+\.\d+$/.test(version)
    ? `https://bcgov.github.io${path}`
    : path;
}

export async function loadVersions(fetchVersions) {
  const response = await fetchVersions(`${sitePath}/versions.json`);
  if (!response.ok) {
    throw new Error(`Version manifest request failed: ${response.status}`);
  }
  const versions = await response.json();
  if (!Array.isArray(versions) || !versions.every(
    version => typeof version === 'string' && /^\d+\.\d+$/.test(version),
  )) {
    throw new Error('Invalid documentation version manifest');
  }
  return [...new Set(versions)].sort((a, b) =>
    b.localeCompare(a, 'en', { numeric: true }),
  );
}
