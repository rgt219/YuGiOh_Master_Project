import { describe, expect, it } from 'vitest';
import { countArchetypes, isFromYuGiOhMeta, parsePlacement, sortDecksNewestFirst } from './metaDeckHelpers';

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

describe('parsePlacement', () => {
    it.each([
        ['Winner at Kingsford WCQ Regional', '1st place', 1, 'Kingsford WCQ Regional'],
        ['1st Place at YCS Santiago 2026', '1st place', 1, 'YCS Santiago 2026'],
        ['Runner-Up at 20th Tetsu Champion Ship', '2nd place', 2, '20th Tetsu Champion Ship'],
        ['Top 16 at Battle at the Bay', 'Top 16', 16, 'Battle at the Bay'],
        ['Top 8', 'Top 8', 8, ''],
        ['Tournament Meta Deck at Official Tournament', '', null, ''],
        ['', '', null, ''],
    ])('reads "%s"', (text, finish, place, event) => {
        expect(parsePlacement(text)).toEqual({ finish, place, event });
    });
});

describe('countArchetypes', () => {
    it('counts, sorts and limits', () => {
        const decks = ['B', 'A', 'B', 'C', 'A', 'B', 'D', 'D', 'E', 'F'].map((archetype) => ({ archetype }));
        expect(countArchetypes(decks, 3)).toEqual([{ name: 'B', count: 3, percent: 30 }, { name: 'A', count: 2, percent: 20 }, { name: 'D', count: 2, percent: 20 }]);
        expect(countArchetypes([])).toEqual([]);
    });
});
