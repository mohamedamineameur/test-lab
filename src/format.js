const MAX_LEN = 2000;

export function formatValue(value) {
    if (typeof value === 'string') return JSON.stringify(value);
    if (value === undefined) return 'undefined';
    if (value === null) return 'null';
    if (typeof value === 'bigint') return `${value}n`;
    if (typeof value === 'function') return `[Function ${value.name || 'anonymous'}]`;
    if (typeof value === 'symbol') return value.toString();
    try {
        const s = JSON.stringify(value, null, 0);
        if (s === undefined) return String(value);
        return truncate(s, MAX_LEN);
    } catch {
        return truncate(String(value), MAX_LEN);
    }
}

export function truncate(str, max = MAX_LEN) {
    if (str.length <= max) return str;
    return `${str.slice(0, max)}… (${str.length} chars total)`;
}

export function formatDurationMs(ms) {
    if (ms < 1) return '<1ms';
    if (ms < 1000) return `${Math.round(ms)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
}

export function expectedReceivedMessage(expected, actual, hint) {
    const prefix = hint ? `${hint}\n` : '';
    return `${prefix}Expected: ${formatValue(expected)}\nReceived: ${formatValue(actual)}`;
}

export function summaryLine({ passed, failed, skipped, durationMs }) {
    const parts = [];
    if (passed) parts.push(`${passed} passed`);
    if (failed) parts.push(`${failed} failed`);
    if (skipped) parts.push(`${skipped} skipped`);
    parts.push(`in ${formatDurationMs(durationMs)}`);
    return parts.join(', ');
}
