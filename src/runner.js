import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { shouldRun, parseFilterKinds } from './kinds.js';
import {
    resetRegistry,
    collectTestsDFS,
    effectiveKindsForTest,
    suiteBreadcrumb,
} from './registry.js';
import { createReporter } from './reporter.js';

/**
 * @param {string[]} files absolute or cwd-relative paths to test modules
 * @param {{ filter?: Set<string> | null, reporter?: ReturnType<typeof createReporter> }} [opts]
 */
export async function runFromFiles(files, opts = {}) {
    const filter = opts.filter ?? null;
    const reporter = opts.reporter ?? createReporter();

    resetRegistry();
    for (const file of files) {
        const abs = path.isAbsolute(file) ? file : path.resolve(process.cwd(), file);
        await import(pathToFileURL(abs).href);
    }

    const items = collectTestsDFS();
    reporter.banner();

    if (items.length === 0) {
        console.log('No tests found in loaded files.');
        const durationMs = 0;
        reporter.summary({ passed: 0, failed: 0, skipped: 0, durationMs });
        return { passed: 0, failed: 0, skipped: 0, durationMs };
    }
    let passed = 0;
    let failed = 0;
    let skipped = 0;
    const t0 = performance.now();

    /** @type {string | null} */
    let lastSuitePath = null;

    for (const { test, suite } of items) {
        const kinds = effectiveKindsForTest(test);
        const suitePath = suiteBreadcrumb(suite);
        if (lastSuitePath !== suitePath) {
            reporter.suiteHeader({ title: suitePath, kinds: suite.kinds ?? [] });
            lastSuitePath = suitePath;
        }

        if (!shouldRun(kinds, filter)) {
            skipped += 1;
            reporter.testSkipped({
                title: test.title,
                kinds,
            });
            continue;
        }

        const t1 = performance.now();
        try {
            await test.fn();
            const durationMs = performance.now() - t1;
            passed += 1;
            reporter.testPassed({
                title: test.title,
                kinds,
                durationMs,
            });
        } catch (error) {
            const durationMs = performance.now() - t1;
            failed += 1;
            reporter.testFailed({
                title: test.title,
                kinds,
                durationMs,
                error: /** @type {Error} */ (error),
            });
        }
    }

    const durationMs = performance.now() - t0;
    reporter.summary({ passed, failed, skipped, durationMs });

    return { passed, failed, skipped, durationMs };
}

/**
 * @param {{ files: string[], filter?: Set<string> | null }} options
 */
export async function run(options) {
    return runFromFiles(options.files, { filter: options.filter ?? null });
}

export async function runCli(argv) {
    const args = argv.slice(2);
    const filter = parseFilterKinds(args);
    const fileArgs = args.filter((a) => !a.startsWith('--'));

    /** @type {string[]} */
    let files;
    if (fileArgs.length > 0) {
        files = fileArgs.map((f) => path.resolve(process.cwd(), f));
    } else {
        files = discoverDefaultTestFiles(path.resolve(process.cwd(), 'example'));
    }

    if (files.length === 0) {
        console.error('No test files found. Pass paths or add example/*.test.mjs');
        return 1;
    }

    const result = await runFromFiles(files, { filter });
    return result.failed > 0 ? 1 : 0;
}

/**
 * @param {string} dir
 * @returns {string[]}
 */
export function discoverDefaultTestFiles(dir) {
    if (!fs.existsSync(dir)) return [];
    /** @type {string[]} */
    const out = [];

    function walk(d) {
        for (const name of fs.readdirSync(d)) {
            const p = path.join(d, name);
            const st = fs.statSync(p);
            if (st.isDirectory()) walk(p);
            else if (name.endsWith('.test.mjs')) out.push(p);
        }
    }

    walk(dir);
    return out.sort();
}
