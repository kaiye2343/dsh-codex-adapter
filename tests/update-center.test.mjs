import test from 'node:test';
import assert from 'node:assert/strict';
import { compareVersions, updateStatus } from '../src/update-center.mjs';

test('compareVersions orders releases and prereleases', () => {
  assert.equal(compareVersions('0.2.4', '0.2.3'), 1);
  assert.equal(compareVersions('0.2.3', '0.2.4'), -1);
  assert.equal(compareVersions('0.2.4', '0.2.4'), 0);
  assert.equal(compareVersions('0.3.0-rc.1', '0.3.0'), -1);
});

test('updateStatus flags a commit advance on the same semver', () => {
  const status = updateStatus({
    current: '0.2.14',
    currentCommit: 'a1b2c3d4e5f6',
    latestVersion: '0.2.14',
    latestCommit: 'f6e5d4c3b2a1',
  });
  assert.equal(status.update_available, true);
  assert.equal(status.current_commit, 'a1b2c3d');
  assert.equal(status.latest_commit, 'f6e5d4c');
  assert.equal(status.install_command, 'git pull --ff-only origin main && npm run build');
  assert.ok(!status.install_command.includes('@zoraxylia'));
});

test('updateStatus flags a semver advance and sorts releases descending', () => {
  const status = updateStatus({
    current: '0.2.14',
    currentCommit: 'a1b2c3d4e5f6',
    latestVersion: '0.2.15',
    latestCommit: 'a1b2c3d4e5f6',
    releases: [
      { version: '0.2.13', publishedAt: '2026-01-01T00:00:00Z' },
      { version: '0.2.15', publishedAt: '2026-01-03T00:00:00Z' },
      { version: '0.2.14', publishedAt: '2026-01-02T00:00:00Z' },
    ],
  });
  assert.equal(status.update_available, true);
  assert.deepEqual(status.versions.map((v) => v.version), ['0.2.15', '0.2.14', '0.2.13']);
  assert.equal(status.rollback_available, true);
});

test('updateStatus is quiet when version and commit both match', () => {
  const status = updateStatus({
    current: '0.2.14',
    currentCommit: 'a1b2c3d4e5f6',
    latestVersion: '0.2.14',
    latestCommit: 'a1b2c3d4e5f6',
  });
  assert.equal(status.update_available, false);
});
