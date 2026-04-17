export const Kind = Object.freeze({
    UNIT: 'unit',
    INTEGRATION: 'integration',
    BACKEND: 'backend',
    FRONTEND: 'frontend',
    E2E: 'e2e',
});

export const ALL_KINDS = Object.freeze(Object.values(Kind));

const SET = new Set(ALL_KINDS);

export function normalizeKinds(kinds) {
    if (kinds == null || kinds === undefined) return [];
    const arr = Array.isArray(kinds) ? kinds : [kinds];
    const out = [];
    for (const k of arr) {
        if (typeof k !== 'string' || !SET.has(k)) {
            throw new TypeError(
                `Invalid test kind ${JSON.stringify(k)}. Use one of: ${ALL_KINDS.join(', ')}`
            );
        }
        if (!out.includes(k)) out.push(k);
    }
    return out;
}

/** @returns {Set<string> | null} null means no filter (run all) */
export function parseFilterKinds(argv) {
    const arg = argv.find((a) => a.startsWith('--only='));
    if (!arg) return null;
    const raw = arg.slice('--only='.length);
    const parts = raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    if (parts.length === 0) return null;
    return new Set(normalizeKinds(parts));
}

export function shouldRun(effectiveKinds, filter) {
    if (!filter || filter.size === 0) return true;
    return effectiveKinds.some((k) => filter.has(k));
}
