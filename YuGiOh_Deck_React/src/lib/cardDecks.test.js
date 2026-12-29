import { describe, expect, it } from 'vitest';
import { DECKS_PER_CARD, summarizeCardDecks } from './cardDecks';

const deck = (deckId, placement = 'Top 4 at Kingsford WCQ Regional') => ({ deckId, archetype: 'Angelechy', format: 'TCG', pilot: 'Oscar', placement, copies: 3, tier: 'Tier 1' });

describe('summarizeCardDecks', () => {
    it('counts every deck but keeps only the newest', () => {
        const result = summarizeCardDecks({ formatStats: [{ totalDecksInFormat: 2283 }, { totalDecksInFormat: 1005 }], containingDecks: Array.from({ length: 100 }, (_, i) => deck(String(700000 + i))) });
        expect(result.total).toBe(100);
        expect(result.decksChecked).toBe(3288);
        expect(result.decks).toHaveLength(DECKS_PER_CARD);
        expect(result.decks[0].id).toBe('700099');
    });

    it('puts Yu-Gi-Oh! Meta decks before the older ones', () => {
        const ids = ['751624', '6b0caf3c6eddd06c8a51ee12', '99', '6b158cb9cfc61f2ec67980cb'];
        expect(summarizeCardDecks({ containingDecks: ids.map((id) => deck(id)) }).decks.map((d) => d.id))
            .toEqual(['6b158cb9cfc61f2ec67980cb', '6b0caf3c6eddd06c8a51ee12', '751624', '99']);
    });

    it('puts decks with a tournament result first, even when they are older', () => {
        const decks = [deck('900', 'Tournament Meta Deck at Official Tournament'), deck('100', 'Winner at YCS Santiago 2026')];
        expect(summarizeCardDecks({ containingDecks: decks }).decks.map((d) => d.id)).toEqual(['100', '900']);
    });

    it('splits the placement, and copes with a card nobody plays', () => {
        expect(summarizeCardDecks({ containingDecks: [deck('1')] }).decks[0]).toMatchObject({ finish: 'Top 4', event: 'Kingsford WCQ Regional' });
        expect(summarizeCardDecks({ containingDecks: [] })).toEqual({ total: 0, decksChecked: 0, decks: [] });
        expect(summarizeCardDecks(null)).toEqual({ total: 0, decksChecked: 0, decks: [] });
    });
});
