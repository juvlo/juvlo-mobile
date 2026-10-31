// Regression guard for the dependency-security updates in juvlo-mobile:
//   - decode-uri-component -> 0.5.1 (GHSA-qr28-fpjm-wq7f)
//   - node-forge -> 1.4.1 (GHSA-hqq3-7jhf-c5jx, GHSA-jc66-7q78-782g,
//     GHSA-7wch-p9px-956x, GHSA-5x38-2vff-x55p, GHSA-8hrf-8g6f-7xwp)
// Both packages are resolved transitively: decode-uri-component via
// query-string in the Expo app (frontend-expo) lockfile, and node-forge via
// @expo/cli / @expo/code-signing-certificates (frontend-expo) and selfsigned
// (draft). This test pins the resolved versions to the patched releases so the
// vulnerabilities cannot silently regress.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const here = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = `${here}../..`;
const readLock = (rel) => JSON.parse(readFileSync(`${repoRoot}/${rel}`, 'utf8'));

const atLeast = (version, wanted) => {
  const v = version.split('.').map(Number);
  const w = wanted.split('.').map(Number);
  for (let i = 0; i < w.length; i += 1) {
    if ((v[i] ?? 0) > w[i]) return true;
    if ((v[i] ?? 0) < w[i]) return false;
  }
  return true;
};

test('resolved decode-uri-component is patched against GHSA-qr28-fpjm-wq7f', () => {
  const lock = readLock('frontend-expo/package-lock.json');
  const entry = lock.packages['node_modules/decode-uri-component'];
  assert.ok(entry, 'frontend-expo lockfile must resolve decode-uri-component');
  assert.equal(atLeast(entry.version, '0.5.1'), true,
    `decode-uri-component ${entry.version} is unpatched (< 0.5.1)`);
});

test('resolved node-forge is patched against node-forge advisories', () => {
  for (const [app, rel] of [
    ['frontend-expo', 'frontend-expo/package-lock.json'],
    ['draft', 'draft/package-lock.json'],
  ]) {
    const lock = readLock(rel);
    const entry = lock.packages['node_modules/node-forge'];
    assert.ok(entry, `${app} lockfile must resolve node-forge`);
    assert.equal(atLeast(entry.version, '1.4.1'), true,
      `node-forge ${entry.version} in ${app} is unpatched (< 1.4.1)`);
  }
});
