import { formatDurationMs, summaryLine } from './format.js';
import { createTheme } from './theme.js';

export function createReporter(options = {}) {
    const theme = createTheme(options);
    const out = (...lines) => {
        for (const line of lines) console.log(line);
    };

    return {
        banner() {
            out(`${theme.boldCyan('lab-test')} ${theme.dim('— minimal tagged runner')}`);
            out('');
        },

        /** @param {{ title: string, kinds: string[] }} suite */
        suiteHeader(suite) {
            const kinds =
                suite.kinds.length > 0 ? theme.dim(`  [${suite.kinds.join(', ')}]`) : '';
            out(`${theme.bold(suite.title)}${kinds}`);
        },

        /**
         * @param {{ title: string, kinds: string[], durationMs: number }} p
         */
        testPassed(p) {
            const badge = p.kinds.length ? theme.gray(` [${p.kinds.join(', ')}]`) : '';
            const timing = theme.dim(`  ${formatDurationMs(p.durationMs)}`);
            out(`  ${theme.pass('✓')} ${p.title}${badge}${timing}`);
        },

        /**
         * @param {{ title: string, kinds: string[], durationMs: number, error: Error }} p
         */
        testFailed(p) {
            const badge = p.kinds.length ? theme.gray(` [${p.kinds.join(', ')}]`) : '';
            const timing = theme.dim(`  ${formatDurationMs(p.durationMs)}`);
            out(`  ${theme.fail('✗')} ${p.title}${badge}${timing}`);
            const msg = p.error?.message ?? String(p.error);
            for (const line of msg.split('\n')) {
                out(`    ${theme.fail(line)}`);
            }
            if (p.error?.stack && !(p.error?.name === 'AssertionError')) {
                for (const line of String(p.error.stack).split('\n').slice(1, 8)) {
                    out(theme.dim(`    ${line}`));
                }
            }
        },

        testSkipped(p) {
            const badge = p.kinds.length ? theme.gray(` [${p.kinds.join(', ')}]`) : '';
            out(`  ${theme.skip('○')} ${p.title}${badge}  ${theme.dim('(filtered out)')}`);
        },

        summary(stats) {
            out('');
            const line = summaryLine(stats);
            if (stats.failed > 0) {
                out(theme.boldRed(`Failed — ${line}`));
            } else if (stats.passed === 0 && stats.skipped > 0) {
                out(theme.boldYellow(`No tests ran — ${line}`));
            } else {
                out(theme.boldGreen(`Passed — ${line}`));
            }
        },
    };
}
