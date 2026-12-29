const sameCards = (a = [], b = []) => a.length === b.length && [...a].map(String).sort().join() === [...b].map(String).sort().join();

/**
 * Finds the saved deck behind one line of the activity feed, so the line can link to it.
 * Newer feed entries carry the event's ID instead of the deck's, so those are matched by title AND exact cards.
 * Returns null when there is no sure match: no link is better than a link to the wrong deck.
 */
export function findActivityDeck(activity, savedDecks) {
    if (!Array.isArray(savedDecks)) return null;
    const byId = activity.id && savedDecks.find((deck) => String(deck.id) === String(activity.id));
    if (byId) return byId;
    if (!activity.mainDeck?.length) return null;
    const title = (activity.title || '').trim().toLowerCase();
    return savedDecks.find((deck) =>
        (deck.title || '').trim().toLowerCase() === title &&
        sameCards(deck.mainDeck, activity.mainDeck) &&
        sameCards(deck.extraDeck, activity.extraDeck)) || null;
}

/** Up to three different cards that show what the deck is: two from the main deck, then the first extra deck card. */
export function previewCards({ mainDeck = [], extraDeck = [] }) {
    const real = (ids) => [...new Set(ids.map(String))].filter((id) => /^[1-9]\d*$/.test(id));
    return [...new Set([...real(mainDeck).slice(0, 2), ...real(extraDeck).slice(0, 1)])];
}
