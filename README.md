# lab-test

**Tagged test runner for Node.js** with first-class support for **unit**, **integration**, **backend**, **frontend**, and **e2e** workflows—plus a **Playwright reporter** that matches the same terminal aesthetic. Ships with **@playwright/test** and installs **Chromium** on `postinstall`, so consumers add **one dependency** and stay productive.

![Node.js 20+](https://img.shields.io/badge/node-%3E%3D20-339933?style=flat-square)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)

---

## Table of contents

1. [Why lab-test](#why-lab-test)
2. [Requirements](#requirements)
3. [Installation](#installation)
4. [Quick start](#quick-start)
5. [Writing tests](#writing-tests)
6. [Test kinds & filtering](#test-kinds--filtering)
7. [Assertions API](#assertions-api)
8. [Running tests](#running-tests)
9. [Programmatic API](#programmatic-api)
10. [Playwright (browser tests)](#playwright-browser-tests)
11. [Terminal output & colors](#terminal-output--colors)
12. [CI/CD integration](#cicd-integration)
13. [Publishing & consuming](#publishing--consuming)
14. [Troubleshooting](#troubleshooting)
15. [Design principles & limitations](#design-principles--limitations)
16. [License](#license)

---

## Why lab-test

| Capability | Description |
|------------|-------------|
| **Single dependency** | No peer packages to wire up. `@playwright/test` is bundled; Chromium is installed via `postinstall` unless you opt out. |
| **Explicit taxonomy** | Tag suites and tests with `unit`, `integration`, `backend`, `frontend`, `e2e` for clarity and selective runs. |
| **CLI + library** | Use `lab-test` from the shell or `import` the runner and assertions from your own scripts. |
| **Readable failures** | `AssertionError` messages use **Expected / Received** formatting with JSON-style values where appropriate. |
| **Playwright parity** | Optional reporter (`lab-test/playwright`) keeps browser runs visually consistent with Node runs. |

---

## Requirements

- **Node.js ≥ 20**
- **ES modules** (`"type": "module"` in your `package.json`, or use `.mjs` test files)

---

## Installation

### From npm (once published)

```bash
npm install lab-test --save-dev
```

### From a local path (monorepo / unpublished package)

```bash
npm install ../path/to/lab-test --save-dev
```

### What gets installed

- **`lab-test`** depends on **`@playwright/test`** (which pulls the `playwright` driver).
- After install, **`postinstall`** runs: `playwright install chromium` so browser tests work without a manual step.

To **skip** browser download (CI caches, air-gapped installs, or Node-only projects):

```bash
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install
```

You can still run **Node-only** tests; Playwright specs will fail until browsers are installed (`npx playwright install chromium`).

---

## Quick start

**1.** Add a test file (e.g. `tests/math.test.mjs`):

```js
import { describe, it, assertEqual, Kind } from 'lab-test';

describe('Math', { kinds: [Kind.UNIT] }, () => {
  it('adds', () => {
    assertEqual(1 + 1, 2);
  });
});
```

**2.** Run it:

```bash
npx lab-test tests/math.test.mjs
```

Exit code **0** = all executed tests passed; **1** = at least one failure.

---

## Writing tests

### `describe(title, fn)` or `describe(title, options, fn)`

Registers a **suite**. The callback runs **synchronously** at load time to register nested suites and `it()` blocks.

```js
describe('My suite', () => {
  it('does something', () => { /* ... */ });
});
```

With **kinds** (see [Test kinds](#test-kinds--filtering)):

```js
describe('Payments API', { kinds: [Kind.BACKEND, Kind.INTEGRATION] }, () => {
  it('charges a card', { kinds: [Kind.INTEGRATION] }, async () => {
    // ...
  });
});
```

### `it(title, fn)` or `it(title, options, fn)`

Registers a **test case**. Must appear **inside** a `describe()` (top-level `it()` throws).

The body may be **async**; the runner awaits it.

```js
it('resolves a promise', async () => {
  const value = await Promise.resolve(42);
  assertEqual(value, 42);
});
```

### Suite nesting

Nested `describe()` calls are supported. Suite titles appear as breadcrumbs (e.g. `Parent › Child`).

---

## Test kinds & filtering

### Built-in kinds (`Kind`)

| Constant | String value | Typical use |
|----------|--------------|-------------|
| `Kind.UNIT` | `unit` | Pure logic, no I/O |
| `Kind.INTEGRATION` | `integration` | Multiple components, DB, HTTP |
| `Kind.BACKEND` | `backend` | APIs, services, queues |
| `Kind.FRONTEND` | `frontend` | UI-oriented (often paired with Playwright) |
| `Kind.E2E` | `e2e` | Full-stack or browser journeys |

Invalid kinds throw at registration time.

### Effective kinds on a test

- If `it(..., { kinds: [...] })` is set, those kinds apply.
- Otherwise, the test **inherits** the nearest **ancestor suite** that declared `kinds`.
- If nothing is declared up the chain, the default is **`[Kind.UNIT]`** for filtering purposes.

Suite headers in the reporter show **`kinds` only if that suite** set `kinds` explicitly. Inherited defaults are still used for `--only` matching.

### CLI filter: `--only=`

Run only tests whose **effective kinds** intersect the given set (comma-separated):

```bash
npx lab-test --only=unit
npx lab-test --only=integration,backend
npx lab-test tests/**/*.test.mjs --only=unit
```

Tests that do not match are reported as **skipped (filtered out)** and do not fail the run.

---

## Assertions API

All assertions throw **`AssertionError`** (extends `Error`) on failure.

### `assertEqual(actual, expected, message?)`

Strict equality via **`Object.is`** (so `NaN` matches `NaN`).

Optional third argument **prepends** context to the failure message.

### `assertNotEqual(actual, expected, message?)`

Fails if both values are `Object.is`-equal.

### `assertOk(value, message?)`

Fails if `value` is falsy. Default message: `Expected value to be truthy`.

### `assertMatch(value, regex, message?)`

Fails if `regex.test(String(value))` is false.

### `assertThrows(fn, expected?, message?)`

- **`fn`**: async or sync function invoked once (awaited if it returns a thenable).
- If **`expected`** is omitted: any thrown value satisfies the assertion; the error is returned.
- If **`expected`** is a **string**: error message must **include** that substring.
- If **`expected`** is a **`RegExp`**: error message must match the pattern.
- If **`expected`** is a **constructor** (e.g. `TypeError`): thrown value must be `instanceof` that class.

---

## Running tests

### CLI (`lab-test`)

Installed binary: **`lab-test`** (see `package.json` → `"bin"`).

```bash
# Explicit files (resolved relative to cwd)
npx lab-test ./tests/a.test.mjs ./tests/b.test.mjs

# With filter
npx lab-test ./tests --only=unit
```

**Default discovery** (when you pass **no** file arguments): the CLI looks under **`./example`** for files named **`*.test.mjs`** (recursive). This default targets the **dogfood layout of this repository**; in your own project, **pass explicit paths** or use the programmatic API with your own glob/discovery.

### `npm` scripts (recommended)

```json
{
  "scripts": {
    "test": "lab-test tests/**/*.test.mjs",
    "test:unit": "lab-test tests/**/*.test.mjs --only=unit"
  }
}
```

Note: the built-in CLI does **not** expand shell globs on all platforms; quoting may differ. Prefer **explicit lists** or a small Node entry script that resolves globs and calls `runFromFiles`.

---

## Programmatic API

### `run({ files, filter })`

Convenience wrapper around `runFromFiles`.

```js
import { run } from 'lab-test';

const result = await run({
  files: ['/absolute/path/to/tests/a.test.mjs'],
  filter: new Set(['unit']), // or null to run all
});

console.log(result); // { passed, failed, skipped, durationMs }
```

### `runFromFiles(files, options?)`

- **`files`**: array of paths (absolute or cwd-relative; resolved internally).
- **`options.filter`**: `Set<string>` of kind strings, or `null` / omit for no filter.
- **`options.reporter`**: custom object from `createReporter({ force: true })` if you need to capture output.

Loads each file with **`import(pathToFileURL)`**, collects registered tests, then runs them **sequentially**.

### `runCli(argv)`

Processes **`process.argv`-style** array: `runCli(process.argv)` returns exit code **`0` or `1`**.

Used internally by `src/cli.mjs`.

### `discoverDefaultTestFiles(dir)`

Returns sorted paths of **`*.test.mjs`** under `dir` (recursive). Use this to build your own file list before `runFromFiles`.

### `resetRegistry()`

Clears the internal suite tree. **`runFromFiles`** calls this automatically before each run; use **`resetRegistry`** only if you embed the runner in long-lived processes and need a clean slate.

### `parseFilterKinds(argv)`

Parses `--only=a,b` from an argv array (without `node` / script path). Returns `Set` or `null`.

### `createReporter(options?)`

- **`options.force`**: if `true`, emit ANSI colors even when stdout is not a TTY.

### `formatValue`, `formatDurationMs`, `summaryLine`

Low-level helpers used by reporters and assertions; safe to reuse in custom tooling.

---

## Playwright (browser tests)

`lab-test` does **not** replace Playwright—it provides a **reporter** that aligns browser output with the Node runner.

### 1. Configure Playwright

```js
// playwright.config.mjs
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/pw',
  reporter: [['lab-test/playwright', { force: false }]],
  use: { headless: true },
});
```

**Reporter options**

| Option | Type | Description |
|--------|------|-------------|
| `force` | `boolean` | Force colors even when not a TTY |

### 2. Title tags for kind badges

Prefix titles with **`[kind]`** or **`[kind1, kind2]`** (must match built-in kind strings):

```js
import { test, expect } from '@playwright/test';

test('[e2e] checkout completes', async ({ page }) => {
  // ...
});

test('[frontend, e2e] dashboard loads', async ({ page }) => {
  // ...
});
```

Invalid tokens inside brackets are ignored; the rest of the title is shown without the bracket prefix.

### 3. Run Playwright

```bash
npx playwright test
```

Install additional browsers if needed:

```bash
npx playwright install firefox webkit
```

---

## Terminal output & colors

- **ANSI** styling (no extra color dependency).
- Colors are **disabled** when stdout is **not a TTY**, unless `createReporter({ force: true })` or the Playwright reporter receives `{ force: true }`.
- Respect **`NO_COLOR`** (non-empty env disables styling in typical setups).

Symbols:

- **✓** passed  
- **✗** failed (with message and optional stack snippet for non-assertion errors)  
- **○** skipped (filtered by `--only`)

---

## CI/CD integration

### Node tests

```yaml
# Example: GitHub Actions
- uses: actions/setup-node@v4
  with:
    node-version: '20'
- run: npm ci
- run: npm test
```

### Skipping browser download in CI

Use cache + explicit install, or skip during `npm ci` then install in a dedicated step:

```yaml
env:
  PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: 1
- run: npm ci
- run: npx playwright install chromium
- run: npx playwright test
```

### Exit codes

- **`lab-test` CLI**: `0` success, `1` failures.
- Align your pipeline **`if: failure()`** steps accordingly.

---

## Publishing & consuming

### Before publishing

1. Bump **`version`** in `package.json`.
2. The **`files`** field in `package.json` is an **allow-list**: only `src/` (plus files npm always includes, such as `README.md` and `package.json`) is shipped—examples, local Playwright config, and other repo noise stay out of the tarball.
3. Run **`npm pack --dry-run`** to inspect the tarball before `npm publish`.

### Consuming as a dependency

```json
{
  "type": "module",
  "devDependencies": {
    "lab-test": "^1.0.0"
  }
}
```

Import path:

```js
import { describe, it, run } from 'lab-test';
```

Playwright reporter path:

```js
reporter: [['lab-test/playwright']]
```

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|--------|----------------|-----|
| `it() must be used inside describe()` | Top-level `it` | Wrap in `describe()` |
| `Invalid test kind` | Typo in `kinds` | Use `Kind.*` or exact strings from `ALL_KINDS` |
| No tests discovered by CLI | Default `./example` empty in your repo | Pass explicit `*.test.mjs` paths |
| Playwright: browser not installed | Skipped postinstall or clean cache | `npx playwright install chromium` |
| No colors in CI log | Not a TTY | Use `force: true` on reporter, or accept plain text |
| `postinstall` slow / large | Chromium download | Expected; use skip env + cached browsers in CI |

---

## Design principles & limitations

**Strengths (v1)**

- Small surface area: easy to read and fork.
- Explicit **kinds** + **filtering** for large repos.
- **Async-friendly** test bodies.

**Intentionally out of scope (today)**

- No built-in watch mode.
- No built-in parallel worker pool for Node tests (sequential execution).
- No snapshot / visual diff framework.
- No built-in HTTP mock server—bring your own `fetch`, `supertest`, or real sockets.

These may be added later without breaking the core `describe` / `it` / `Kind` model.

---

## License

MIT — full text in [`LICENSE`](./LICENSE); SPDX identifier in [`package.json`](./package.json) (`"license": "MIT"`).

---

## Contributing (optional)

Issues and PRs are welcome. Please keep changes focused and add or update tests under `example/` for Node behavior and `example/pw/` for Playwright reporter smoke checks.
