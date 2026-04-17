import { Kind, normalizeKinds } from './kinds.js';

function createRoot() {
    return { type: 'root', suites: [], parent: null };
}

let root = createRoot();
/** @type {any[]} */
let suiteStack = [root];

export function resetRegistry() {
    root = createRoot();
    suiteStack = [root];
}

export function getRoot() {
    return root;
}

function currentSuite() {
    return suiteStack[suiteStack.length - 1];
}

/**
 * @param {string} title
 * @param {object | (() => void)} optsOrFn
 * @param {(() => void) | undefined} maybeFn
 */
export function describe(title, optsOrFn, maybeFn) {
    let opts = {};
    let fn;
    if (typeof optsOrFn === 'function') {
        fn = optsOrFn;
    } else {
        opts = optsOrFn ?? {};
        fn = /** @type {() => void} */ (maybeFn);
    }
    if (typeof fn !== 'function') {
        throw new TypeError('describe(): suite body must be a function');
    }

    const kinds = normalizeKinds(opts.kinds);
    const parent = currentSuite();
    const suite = {
        type: 'suite',
        title,
        kinds,
        suites: [],
        tests: [],
        parent,
    };
    parent.suites.push(suite);
    suiteStack.push(suite);
    try {
        fn();
    } finally {
        suiteStack.pop();
    }
}

/**
 * @param {string} title
 * @param {object | (() => void | Promise<void>)} optsOrFn
 * @param {(() => void | Promise<void>) | undefined} maybeFn
 */
export function it(title, optsOrFn, maybeFn) {
    let opts = {};
    let fn;
    if (typeof optsOrFn === 'function') {
        fn = optsOrFn;
    } else {
        opts = optsOrFn ?? {};
        fn = /** @type {() => void | Promise<void>} */ (maybeFn);
    }
    if (typeof fn !== 'function') {
        throw new TypeError('it(): test body must be a function');
    }

    const suite = currentSuite();
    if (!suite || suite.type === 'root') {
        throw new Error('it() must be used inside describe()');
    }

    const kinds = normalizeKinds(opts.kinds);
    suite.tests.push({
        type: 'test',
        title,
        kinds,
        fn,
        suite,
    });
}

export function effectiveSuiteKinds(suite) {
    if (suite.kinds?.length) return suite.kinds;
    let p = suite.parent;
    while (p && p.type === 'suite') {
        if (p.kinds?.length) return p.kinds;
        p = p.parent;
    }
    return [Kind.UNIT];
}

export function effectiveKindsForTest(test) {
    if (test.kinds.length) return test.kinds;
    return effectiveSuiteKinds(test.suite);
}

export function suiteBreadcrumb(suite) {
    const parts = [];
    let s = suite;
    while (s && s.type === 'suite') {
        parts.unshift(s.title);
        s = s.parent?.type === 'suite' ? s.parent : null;
    }
    return parts.join(' › ');
}

export function collectTestsDFS() {
    /** @type {any[]} */
    const acc = [];

    function walk(suite) {
        for (const t of suite.tests) {
            acc.push({
                test: t,
                breadcrumb: suiteBreadcrumb(suite),
                suite,
            });
        }
        for (const s of suite.suites) {
            walk(s);
        }
    }

    for (const s of root.suites) {
        walk(s);
    }
    return acc;
}
