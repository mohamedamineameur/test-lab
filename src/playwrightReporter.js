/**
 * Playwright reporter matching lab-test terminal style (English + ANSI colors).
 * Usage in playwright.config.{mjs,ts}:
 *
 *   export default defineConfig({
 *     reporter: [['./src/playwrightReporter.js', { force: true }]],
 *   });
 *
 * Optional leading tags in test titles: "[e2e] checkout flow" → badge [e2e].
 * Tags must be one of: unit, integration, backend, frontend, e2e (comma-separated inside brackets).
 */
import { ALL_KINDS } from './kinds.js';
import { formatDurationMs, summaryLine } from './format.js';
import { createTheme } from './theme.js';

const KIND_SET = new Set(ALL_KINDS);
const TITLE_TAG = /^\[([\w,+ ]+)\]\s*/;

function parseTitleTags(title) {
    const m = title.match(TITLE_TAG);
    if (!m) return { title, kinds: [] };
    const kinds = m[1]
        .split(',')
        .map((s) => s.trim())
        .filter((k) => KIND_SET.has(k));
    return { title: title.slice(m[0].length), kinds };
}

export default class LabPlaywrightReporter {
    /**
     * @param {import('@playwright/test/reporter').FullConfig} config
     * @param {Record<string, string | number | boolean>} [options]
     */
    constructor(_config, options = {}) {
        void _config;
        this._theme = createTheme(options);
        this._passed = 0;
        this._failed = 0;
        this._skipped = 0;
        this._t0 = 0;
        /** @type {string | null} */
        this._lastSuitePath = null;
    }

    onBegin() {
        this._t0 = performance.now();
        this._lastSuitePath = null;
        const theme = this._theme;
        console.log(
            `${theme.boldMagenta('lab-test (Playwright)')} ${theme.dim('— browser runs')}`
        );
        console.log('');
    }

    /**
     * @param {import('@playwright/test/reporter').TestCase} test
     * @param {import('@playwright/test/reporter').TestResult} result
     */
    onTestEnd(test, result) {
        const theme = this._theme;
        const durationMs = result.duration;
        const { title, kinds } = parseTitleTags(test.title);
        const badge = kinds.length ? theme.gray(` [${kinds.join(', ')}]`) : '';
        const timing = theme.dim(`  ${formatDurationMs(durationMs)}`);
        const suitePath = test
            .titlePath()
            .slice(0, -1)
            .filter(Boolean)
            .join(' › ');

        if (suitePath && suitePath !== this._lastSuitePath) {
            if (this._lastSuitePath) console.log('');
            console.log(theme.bold(suitePath));
            this._lastSuitePath = suitePath;
        } else if (!suitePath) {
            this._lastSuitePath = '';
        }

        if (result.status === 'passed') {
            this._passed += 1;
            console.log(`  ${theme.pass('✓')} ${title}${badge}${timing}`);
        } else if (result.status === 'skipped') {
            this._skipped += 1;
            console.log(`  ${theme.skip('○')} ${title}${badge}  ${theme.dim('(skipped)')}`);
        } else {
            this._failed += 1;
            console.log(`  ${theme.fail('✗')} ${title}${badge}${timing}`);
            const err = result.error;
            if (err?.message) {
                for (const line of err.message.split('\n')) {
                    console.log(`    ${theme.fail(line)}`);
                }
            }
            if (err?.stack) {
                for (const line of err.stack.split('\n').slice(1, 10)) {
                    console.log(theme.dim(`    ${line}`));
                }
            }
        }
    }

    onEnd() {
        const theme = this._theme;
        const durationMs = performance.now() - this._t0;
        const stats = {
            passed: this._passed,
            failed: this._failed,
            skipped: this._skipped,
            durationMs,
        };
        console.log('');
        const line = summaryLine(stats);
        if (this._failed > 0) {
            console.log(theme.boldRed(`Failed — ${line}`));
        } else if (this._passed === 0 && this._skipped > 0) {
            console.log(theme.boldYellow(`No tests ran — ${line}`));
        } else {
            console.log(theme.boldGreen(`Passed — ${line}`));
        }
    }
}
