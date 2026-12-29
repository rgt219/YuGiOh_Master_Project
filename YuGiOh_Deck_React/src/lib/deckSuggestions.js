import { getCardId } from './deckRules';

const MAX = 24;

/** The archetype most of the deck belongs to, if at least two different cards share it. */
export const mainArchetype = (deckCards = []) => {
    const cardsByArchetype = new Map();
    deckCards.forEach((card) => {
        if (!card?.archetype) return;
        const ids = cardsByArchetype.get(card.archetype) || new Set();
        cardsByArchetype.set(card.archetype, ids.add(getCardId(card)));
    });
    const [best] = [...cardsByArchetype].sort((a, b) => b[1].size - a[1].size);
    return best && best[1].size >= 2 ? best[0] : null;
};

/**
 * What to offer before anything is typed: more cards of the deck's own archetype, or, for a new deck,
 * the cards that tournament decks play most. Cards already in the deck stay in the list, so it never shifts
 * under the mouse while someone is clicking.
 */
export const suggestCards = ({ allCards = [], deckCards = [], popularIds = [] }) => {
    const archetype = mainArchetype(deckCards);
    if (archetype) {
        const cards = allCards.filter((card) => card.archetype === archetype).slice(0, MAX);
        if (cards.length) return { title: `More ${archetype} cards`, cards };
    }

    const byId = new Map(allCards.map((card) => [getCardId(card), card]));
    return { title: 'Popular in tournament decks', cards: popularIds.map((id) => byId.get(String(id))).filter(Boolean).slice(0, MAX) };
};
