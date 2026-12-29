import { describe, expect, it } from 'vitest';
import { mainArchetype, suggestCards } from './deckSuggestions';

const card = (id, archetype) => ({ id, name: `Card ${id}`, archetype });
const allCards = [card(1, 'Branded'), card(2, 'Branded'), card(3, 'Branded'), card(4), card(5)];

describe('mainArchetype', () => {
    it('needs two different cards, not two copies', () => {
        expect(mainArchetype([card(1, 'Branded'), card(1, 'Branded')])).toBe(null);
        expect(mainArchetype([card(1, 'Branded'), card(2, 'Branded'), card(9, 'Elfnote')])).toBe('Branded');
        expect(mainArchetype([])).toBe(null);
    });
});

describe('suggestCards', () => {
    it('offers popular cards for an empty deck, in order, skipping unknown ones', () => {
        const { title, cards } = suggestCards({ allCards, popularIds: ['5', '999', '4'] });
        expect(title).toBe('Popular in tournament decks');
        expect(cards.map((c) => c.id)).toEqual([5, 4]);
    });

    it('offers the whole archetype, and keeps cards that already have three copies in place', () => {
        const deckCards = [card(1, 'Branded'), card(1, 'Branded'), card(1, 'Branded'), card(2, 'Branded')];
        const { title, cards } = suggestCards({ allCards, deckCards, popularIds: ['5'] });
        expect(title).toBe('More Branded cards');
        expect(cards.map((c) => c.id)).toEqual([1, 2, 3]);
    });
});
