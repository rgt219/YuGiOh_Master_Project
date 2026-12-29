import { mergeArtworks } from './trendingCards';

const row = (cardId, deckCount, totalCopies) => ({ cardId, deckCount, totalCopies, totalDecksInFormat: 100 });
const ash = { id: 14558127, name: 'Ash Blossom', card_images: [{ id: 14558127 }, { id: 14558128 }] };
const cards = { 14558127: ash, 5: { id: 5, name: 'Five' } };

describe('mergeArtworks', () => {
    it('adds up the artworks of one card and ranks again', () => {
        const list = mergeArtworks([row('5', 80, 80), row('14558128', 70, 210), row('14558127', 24, 72)], cards);
        expect(list.map((e) => [e.id, e.deckCount, e.avgCopies])).toEqual([['14558127', 94, 3], ['5', 80, 1]]);
        expect(list[0].card).toBe(ash);
        expect(list[0].share).toBeCloseTo(0.94);
    });
    it('finds the name even when only the alternate artwork is in the list', () => {
        expect(mergeArtworks([row('14558128', 70, 210)], cards)[0].card.name).toBe('Ash Blossom');
    });
    it('never shows more than all decks', () => {
        expect(mergeArtworks([row('14558128', 70, 70), row('14558127', 60, 60)], cards)[0].share).toBe(1);
    });
    it('keeps the numbers when the details are missing', () => {
        expect(mergeArtworks([row('7', 10, 15)], {})[0]).toMatchObject({ id: '7', card: null, avgCopies: 1.5 });
    });
});
