/**
 * A card with alternate artwork has one ID per picture, and the statistics count each ID apart.
 * This adds the pictures of one card together and ranks again. A deck that mixes two pictures of a card
 * is counted twice, which is rare, so the total is capped at the number of decks.
 */
export function mergeArtworks(rows, cards) {
    const cardOf = {};
    Object.values(cards).forEach((card) => {
        (card.card_images ?? []).forEach((image) => { cardOf[image.id] = card; });
        cardOf[card.id] = card;
    });

    const merged = new Map();
    rows.forEach((row) => {
        const card = cardOf[row.cardId] ?? null;
        const id = String(card?.id ?? row.cardId);
        const known = merged.get(id);
        const deckCount = Math.min((known?.deckCount ?? 0) + row.deckCount, row.totalDecksInFormat);
        const totalCopies = (known?.totalCopies ?? 0) + row.totalCopies;
        merged.set(id, { id, card, deckCount, totalCopies, totalDecks: row.totalDecksInFormat });
    });

    return [...merged.values()]
        .map((entry) => ({ ...entry, share: entry.totalDecks ? entry.deckCount / entry.totalDecks : 0, avgCopies: entry.deckCount ? Math.round((entry.totalCopies / entry.deckCount) * 10) / 10 : 0 }))
        .sort((a, b) => b.share - a.share);
}
