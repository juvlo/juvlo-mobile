// Regression guard for GHSA-27r3-jxmh-p828 (CVE-2026-111181): body-parser
// versions >= 2.0.0 and < 2.4.0 terminate the process when a decompressed
// request body is followed by trailing bytes ("Denial of Service"). The backend
// resolves body-parser transitively through express ^5.2.1; this test pins the
// resolved version to the patched release so the vulnerability cannot silently
// regress.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const lockPath = fileURLToPath(new URL('../package-lock.json', import.meta.url));
const lock = JSON.parse(readFileSync(lockPath, 'utf8'));

test('resolved body-parser is patched against GHSA-27r3-jxmh-p828', () => {
  const entry = lock.packages['node_modules/body-parser'];
  assert.ok(entry, 'lockfile must resolve body-parser');
  const [major, minor] = entry.version.split('.').map(Number);
  const patched = major > 2 || (major === 2 && minor >= 4);
  assert.equal(patched, true, `body-parser ${entry.version} is vulnerable (< 2.4.0)`);
});
