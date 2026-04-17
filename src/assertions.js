import { expectedReceivedMessage, formatValue } from './format.js';

export class AssertionError extends Error {
    constructor(message) {
        super(message);
        this.name = 'AssertionError';
    }
}

export function assertEqual(actual, expected, message) {
    if (Object.is(actual, expected) || (actual !== actual && expected !== expected)) {
        return;
    }
    throw new AssertionError(expectedReceivedMessage(expected, actual, message));
}

export function assertNotEqual(actual, expected, message) {
    if (!Object.is(actual, expected) && !(actual !== actual && expected !== expected)) {
        return;
    }
    const hint = message ? `${message}\n` : '';
    throw new AssertionError(
        `${hint}Expected values to differ, but both were: ${formatValue(actual)}`
    );
}

export function assertOk(value, message = 'Expected value to be truthy') {
    if (value) return;
    throw new AssertionError(`${message}\nReceived: ${formatValue(value)}`);
}

export function assertMatch(value, regex, message) {
    if (regex.test(String(value))) return;
    const hint = message ? `${message}\n` : '';
    throw new AssertionError(
        `${hint}Expected string to match ${regex}\nReceived: ${formatValue(String(value))}`
    );
}

export async function assertThrows(fn, expected, message) {
    if (typeof fn !== 'function') {
        throw new AssertionError('assertThrows: first argument must be a function');
    }
    let threw = false;
    let err;
    try {
        await fn();
    } catch (e) {
        threw = true;
        err = e;
    }
    if (!threw) {
        const hint = message ? `${message}\n` : '';
        throw new AssertionError(`${hint}Expected function to throw, but it did not`);
    }
    if (expected === undefined) return err;
    if (typeof expected === 'string') {
        if (String(err?.message ?? err).includes(expected)) return err;
        throw new AssertionError(
            `${message ? `${message}\n` : ''}Expected error message to include ${formatValue(
                expected
            )}\nReceived: ${formatValue(String(err?.message ?? err))}`
        );
    }
    if (expected instanceof RegExp) {
        if (expected.test(String(err?.message ?? err))) return err;
        throw new AssertionError(
            `${message ? `${message}\n` : ''}Expected error message to match ${expected}\nReceived: ${formatValue(
                String(err?.message ?? err)
            )}`
        );
    }
    if (typeof expected === 'function' && err instanceof expected) return err;
    if (typeof expected === 'function') {
        throw new AssertionError(
            `${message ? `${message}\n` : ''}Expected instance of ${expected.name}, got ${err?.constructor?.name ?? formatValue(err)}`
        );
    }
    return err;
}
