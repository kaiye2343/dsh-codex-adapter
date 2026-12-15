// Version/update information for the installed fork.
//
// This fork ships from Git, not npm, so the settings panel checks the GitHub
// repository directly: the current `main` commit (plus any published release
// tags) is compared against the locally installed package version and checkout
// commit. Nothing here installs anything: updating is a plain
// `git pull --ff-only origin main && npm run build` in the checkout.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareSemver } from './semver.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export const FORK_REPO = 'kaiye2343/dsh-codex-adapter';
export const FORK_BRANCH = 'main';
export const GITHUB_API = 'https://api.github.com';
export const CACHE_MS = 60_000;
let cache;

export function installedVersion() {
  try {
    const pkg = JSON.parse(readFileSync(join(here, '..', 'package.json'), 'utf8'));
    return typeof pkg.version === 'string' ? pkg.version : null;
  } catch { return null; }
}

export { compareSemver };
export const compareVersions = compareSemver;

/** Short (7-char lowercase) SHA of the checked-out commit, or null. Pure fs. */
export function installedCommit() {
  const gitDir = join(here, '..', '.git');
  try {
    let sha = readFileSync(join(gitDir, 'HEAD'), 'utf8').trim();
    if (sha.startsWith('ref: ')) {
      const ref = sha.slice(5).trim();
      try {
        sha = readFileSync(join(gitDir, ref), 'utf8').trim();
      } catch {
        // Fall back to packed refs (e.g. shallow / mirror clones).
        sha = null;
        try {
          for (const line of readFileSync(join(gitDir, 'packed-refs'), 'utf8').split('\n')) {
            const m = line.match(/^([0-9a-fA-F]{40})\s+(.+?)\s*$/);
            if (m && m[2] === ref) { sha = m[1]; break; }
          }
        } catch {}
      }
    }
    return /^[0-9a-fA-F]{40}$/.test(sha ?? '') ? sha.toLowerCase().slice(0, 7) : null;
  } catch { return null; }
}

function shortCommit(commit) {
  return typeof commit === 'string' && commit.trim() !== '' ? commit.trim().toLowerCase().slice(0, 7) : null;
}

export function updateStatus({
  current,
  currentCommit = null,
  latestVersion = null,
  latestCommit = null,
  releases = [],
  repo = FORK_REPO,
  branch = FORK_BRANCH,
  fetchedAt = Date.now(),
} = {}) {
  const normCurrentCommit = shortCommit(currentCommit);
  const normLatestCommit = shortCommit(latestCommit);
  const versionUpdate = Boolean(current && latestVersion && compareVersions(latestVersion, current) > 0);
  const commitUpdate = Boolean(normCurrentCommit && normLatestCommit && normLatestCommit !== normCurrentCommit);
  const update_available = versionUpdate || commitUpdate;
  const rollback_available = Boolean(
    normCurrentCommit
    || (current && releases.some((r) => r?.version && compareVersions(r.version, current) < 0)),
  );
  const versions = (releases ?? [])
    .map((r) => ({ version: typeof r?.version === 'string' ? r.version : null, publishedAt: r?.publishedAt ?? r?.published_at ?? null }))
    .filter((v) => v.version && /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(v.version))
    .sort((a, b) => compareVersions(b.version, a.version))
    .slice(0, 20);
  return {
    source: 'github',
    repo,
    branch,
    repo_url: `https://github.com/${repo}`,
    current: current ?? null,
    current_commit: normCurrentCommit,
    latest: latestVersion ?? null,
    latest_commit: normLatestCommit,
    update_available,
    rollback_available,
    versions,
    fetched_at: new Date(fetchedAt).toISOString(),
    install_command: `git pull --ff-only origin ${branch} && npm run build`,
    rollback_command: 'git checkout <commit-or-tag> && npm run build',
  };
}

async function fetchJson(url, { headers = {}, timeoutMs = 8000 } = {}) {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), headers });
  if (!res.ok) throw new Error(`GitHub API HTTP ${res.status}`);
  return res.json();
}

export async function fetchUpdateStatus({
  repo = FORK_REPO,
  branch = FORK_BRANCH,
  apiBase = GITHUB_API,
  rawBase = 'https://raw.githubusercontent.com',
  timeoutMs = 8000,
} = {}) {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.value;
  const headers = { accept: 'application/vnd.github+json', 'user-agent': 'dsh-codex-adapter' };

  const commit = await fetchJson(`${apiBase}/repos/${repo}/commits/${branch}`, { headers, timeoutMs });
  if (typeof commit?.sha !== 'string' || commit.sha === '') {
    throw new Error(`GitHub commit response for ${repo}/${branch} is missing a sha`);
  }
  const latestCommit = commit.sha;

  let latestVersion = null;
  try {
    const pkg = await fetchJson(`${rawBase}/${repo}/${branch}/package.json`, {
      headers: { accept: 'application/json', 'user-agent': 'dsh-codex-adapter' },
      timeoutMs,
    });
    if (typeof pkg?.version === 'string') latestVersion = pkg.version;
  } catch {}
  if (latestVersion == null) latestVersion = installedVersion();

  let releases = [];
  try {
    const list = await fetchJson(`${apiBase}/repos/${repo}/releases?per_page=10`, { headers, timeoutMs });
    if (Array.isArray(list)) {
      releases = list
        .filter((r) => r?.tag_name)
        .map((r) => ({ version: String(r.tag_name).replace(/^v/, ''), publishedAt: r.published_at ?? null }));
    }
  } catch {}

  const value = updateStatus({
    current: installedVersion(),
    currentCommit: installedCommit(),
    latestVersion,
    latestCommit,
    releases,
    repo,
    branch,
    fetchedAt: Date.now(),
  });
  cache = { at: Date.now(), value };
  return value;
}

export function clearUpdateCache() { cache = undefined; }
