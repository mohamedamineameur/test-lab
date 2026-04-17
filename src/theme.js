const RESET = '\u001b[0m';

/**
 * ANSI styles only (no external deps). Nested styles like bold+color use combined SGR codes.
 * @param {{ force?: boolean }} [opts]
 */
export function createTheme(opts = {}) {
    const enabled =
        opts.force === true ||
        (Boolean(process.stdout.isTTY) && process.env.NO_COLOR === undefined);

    /** @param {string} codes SGR parameter(s), e.g. "32" or "1;36" */
    const wrap = (codes) => (/** @type {string} */ s) =>
        enabled ? `\u001b[${codes}m${s}${RESET}` : s;

    return {
        pass: wrap('32'),
        fail: wrap('31'),
        skip: wrap('33'),
        dim: wrap('2'),
        bold: wrap('1'),
        cyan: wrap('36'),
        gray: wrap('90'),
        magenta: wrap('35'),
        boldCyan: wrap('1;36'),
        boldMagenta: wrap('1;35'),
        boldGreen: wrap('1;32'),
        boldRed: wrap('1;31'),
        boldYellow: wrap('1;33'),
    };
}
