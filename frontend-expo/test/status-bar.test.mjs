// Regression guard for the expo-status-bar deprecation:
// the imperative methods setStatusBarBackgroundColor and
// setStatusBarTranslucent are deprecated in favor of the declarative
// <StatusBar /> component's props. Both methods were removed entirely
// by expo-status-bar@56, so any call site is a runtime crash on the
// pinned 58.x line. These tests keep the codebase on the supported
// declarative API.
//
// Runs on Node's built-in test runner (`npm test` -> `node --test`),
// no additional dependencies required.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {readdirSync, readFileSync} from 'node:fs';

// frontend-expo root (parent of this test/ directory)
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);
// `test` is skipped so this guard does not match its own fixtures.
const SKIP_DIRS = new Set(['node_modules', '.expo', '.git', 'test']);

function* walk(dir) {
  for (const entry of readdirSync(dir, {withFileTypes: true})) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) yield* walk(path.join(dir, entry.name));
    } else if (SOURCE_EXTENSIONS.has(path.extname(entry.name))) {
      yield path.join(dir, entry.name);
    }
  }
}

// Methods deprecated (then removed) upstream in favor of the StatusBar
// component's declarative props.
const DEPRECATED_METHODS = [
  'setStatusBarBackgroundColor',
  'setStatusBarTranslucent',
];
// Imperative statics that never existed on expo-status-bar's <StatusBar />
// component (they belong to react-native's StatusBar or were removed);
// calling them on the expo-status-bar binding is a runtime TypeError.
const NON_COMPONENT_STATICS = [
  ...DEPRECATED_METHODS,
  'setBackgroundColor',
  'setTranslucent',
  'setBarStyle',
  'setHidden',
];

test('expo-status-bar: no deprecated imperative status-bar calls in frontend source', () => {
  const offenders = [];
  for (const file of walk(ROOT)) {
    const source = readFileSync(file, 'utf8');
    for (const method of DEPRECATED_METHODS) {
      if (source.includes(method)) {
        offenders.push(`${path.relative(ROOT, file)}: ${method}`);
      }
    }
  }
  assert.deepEqual(
    offenders,
    [],
    `Deprecated imperative expo-status-bar methods found. Use the declarative ` +
      `<StatusBar /> component props instead:\n${offenders.join('\n')}`,
  );
});

test('expo-status-bar: only the declarative StatusBar component is imported', () => {
  const offenders = [];
  for (const file of walk(ROOT)) {
    const source = readFileSync(file, 'utf8');
    const importMatch = source.match(
      /import\s*{([^}]*)}\s*from\s*['"]expo-status-bar['"]/,
    );
    if (!importMatch) continue;
    const bindings = importMatch[1].split(',').map((b) => b.trim()).filter(Boolean);
    if (!bindings.includes('StatusBar')) {
      offenders.push(
        `${path.relative(ROOT, file)}: imports ${bindings.join(', ')} from 'expo-status-bar' ` +
          `instead of the declarative StatusBar component`,
      );
    }
    // No imperative member calls on the component either.
    for (const method of NON_COMPONENT_STATICS) {
      const callPattern = new RegExp(`StatusBar\\s*\\.\\s*${method}\\s*\\(`);
      if (callPattern.test(source)) {
        offenders.push(`${path.relative(ROOT, file)}: imperative StatusBar.${method}() call`);
      }
    }
  }
  assert.deepEqual(
    offenders,
    [],
    `expo-status-bar must be used via its declarative <StatusBar /> component:\n${offenders.join('\n')}`,
  );
});
