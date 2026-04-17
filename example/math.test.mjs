import { assertEqual, describe, it, Kind } from '../src/index.js';

describe('Math', { kinds: [Kind.UNIT] }, () => {
    it('adds small integers', () => {
        assertEqual(1 + 1, 2);
    });

    it('multiplies', { kinds: [Kind.UNIT] }, () => {
        assertEqual(2 * 3, 6);
    });
});

describe('Nested suites', { kinds: [Kind.UNIT] }, () => {
    describe('Inner (integration only)', { kinds: [Kind.INTEGRATION] }, () => {
        it('runs when integration filter matches', { kinds: [Kind.INTEGRATION] }, () => {
            assertEqual(true, true);
        });
    });
});
