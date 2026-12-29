import { parsePlacement } from '@/utils/metaDeckHelpers';

/** How many decks the home page gets for one card. The total still counts all of them. */
export const DECKS_PER_CARD = 40;

const isObjectId = (id) => /^[0-9a-f]{24}$/i.test(id);

/** Decks with a tournament result first, then newest first. Yu-Gi-Oh! Meta IDs (24 characters, starting with a timestamp) are all newer than YGOPRODeck's numbers. */
const bestFirst = (a, b) => {
    const [aHasResult, bHasResult] = [a, b].map((deck) => Boolean(parsePlacement(deck.placement).finish));
    if (aHasResult !== bHasResult) return aHasResult ? -1 : 1;
    const [x, y] = [String(a.deckId), String(b.deckId)];
    if (isObjectId(x) !== isObjectId(y)) return isObjectId(x) ? -1 : 1;
    return isObjectId(x) ? y.localeCompare(x) : (Number(y) || 0) - (Number(x) || 0);
};

/** Turns the Market API's answer for one card (up to 275 KB) into the few KB that the home page needs. */
export function summarizeCardDecks(analytics) {
    const all = analytics?.containingDecks ?? [];
    return {
        total: all.length,
        decksChecked: (analytics?.formatStats ?? []).reduce((sum, f) => sum + (f.totalDecksInFormat || 0), 0),
        decks: [...all].sort(bestFirst).slice(0, DECKS_PER_CARD).map((deck) => {
            const { finish, event } = parsePlacement(deck.placement);
            return { id: String(deck.deckId), archetype: deck.archetype, format: deck.format, pilot: deck.pilot || '', copies: deck.copies, finish, event };
        }),
    };
}
