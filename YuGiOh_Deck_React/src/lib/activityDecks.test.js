import { findActivityDeck, previewCards } from './activityDecks';

const saved = [
    { id: '460296', title: 'KEWL TUNE', mainDeck: ['1', '1', '2'], extraDeck: ['9'] },
    { id: 'abc', title: 'Branded', mainDeck: ['3', '4'], extraDeck: ['8'] },
    { id: 'def', title: 'BRANDED', mainDeck: ['3', '5'], extraDeck: ['8'] },
];

describe('findActivityDeck', () => {
    it('uses the ID when the feed has the deck ID', () => {
        expect(findActivityDeck({ id: '460296', title: 'renamed' }, saved).id).toBe('460296');
    });
    it('otherwise matches title and exact cards, in any order', () => {
        expect(findActivityDeck({ id: 'event-1', title: 'BRANDED', mainDeck: ['5', '3'], extraDeck: ['8'] }, saved).id).toBe('def');
    });
    it('returns null when the cards differ, so nobody lands on the wrong deck', () => {
        expect(findActivityDeck({ id: 'event-2', title: 'BRANDED', mainDeck: ['3', '6'], extraDeck: ['8'] }, saved)).toBeNull();
        expect(findActivityDeck({ title: 'BRANDED', mainDeck: [] }, saved)).toBeNull();
        expect(findActivityDeck({ id: '460296' }, undefined)).toBeNull();
    });
});

describe('previewCards', () => {
    it('takes two different main deck cards and one extra deck card', () => {
        expect(previewCards({ mainDeck: ['1', '1', '2', '3'], extraDeck: ['9', '7'] })).toEqual(['1', '2', '9']);
    });
    it('skips empty slots', () => {
        expect(previewCards({ mainDeck: ['0', '5'], extraDeck: ['0'] })).toEqual(['5']);
        expect(previewCards({})).toEqual([]);
    });
});
