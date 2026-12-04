// Regression guard for GHSA-7589-6fvf-x4pw (CVE-2026-121707): effect versions
// < 3.22.1 compile Schema.TemplateLiteral to a backtracking regex that can be
// driven into catastrophic runtime (ReDoS) by untrusted input. The backend
// resolves effect transitively through @prisma/config; this test pins the
// resolved version to the patched release so the vulnerability cannot silently
// regress.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const lockPath = fileURLToPath(new URL('../package-lock.json', import.meta.url));
const lock = JSON.parse(readFileSync(lockPath, 'utf8'));

const atLeast = (version, wanted) => {
  const v = version.split('.').map(Number);
  const w = wanted.split('.').map(Number);
  for (let i = 0; i < w.length; i += 1) {
    if ((v[i] ?? 0) > w[i]) return true;
    if ((v[i] ?? 0) < w[i]) return false;
  }
  return true;
};

test('resolved effect is patched against GHSA-7589-6fvf-x4pw', () => {
  const entry = lock.packages['node_modules/effect'];
  assert.ok(entry, 'lockfile must resolve effect');
  assert.equal(atLeast(entry.version, '3.22.1'), true,
    `effect ${entry.version} is vulnerable (< 3.22.1)`);
});
