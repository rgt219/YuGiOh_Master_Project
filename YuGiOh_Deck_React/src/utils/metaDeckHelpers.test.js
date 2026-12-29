import { describe, expect, it } from 'vitest';
import { isFromYuGiOhMeta, sortDecksNewestFirst } from './metaDeckHelpers';

const meta = (id, day) => ({ id, updatedAt: Date.UTC(2026, 11, day) });

describe('sortDecksNewestFirst', () => {
    it('puts Yu-Gi-Oh! Meta decks first by date, then the older decks by number', () => {
        const decks = [
            { id: '99', updatedAt: 5 },
            meta('6b0caf3c6eddd06c8a51ee12', 20),
            { id: '712345', updatedAt: 1 },
            meta('6a0caf3c6eddd06c8a51ee12', 28),
            { id: '8000', updatedAt: 9 },
        ];
        const want = ['6a0caf3c6eddd06c8a51ee12', '6b0caf3c6eddd06c8a51ee12', '712345', '8000', '99'];
        expect(sortDecksNewestFirst(decks).map((d) => d.id)).toEqual(want);
        expect(sortDecksNewestFirst([...decks].reverse()).map((d) => d.id)).toEqual(want);
    });
});

describe('isFromYuGiOhMeta', () => {
    it('tells the two kinds of ID apart, even an ID with only digits', () => {
        expect(isFromYuGiOhMeta({ id: '650123456789012345678901' })).toBe(true);
        expect(isFromYuGiOhMeta({ id: '712345' })).toBe(false);
        expect(isFromYuGiOhMeta({ id: '' })).toBe(false);
    });
});
