import { useQuery } from '@tanstack/react-query';

const HOUR = 60 * 60 * 1000;

/** The tournament decks that play one card (see app/api/card-decks). */
export function useCardDecks(cardId) {
    return useQuery({
        queryKey: ['cardDecks', cardId],
        queryFn: async ({ signal }) => {
            const res = await fetch(`/api/card-decks/${cardId}`, { signal });
            if (!res.ok) throw new Error('Could not load decks.');
            return res.json();
        },
        enabled: Boolean(cardId),
        staleTime: HOUR,
        retry: 1,
    });
}

/** Up to six cards whose name contains the text. Waits for three letters. */
export function useCardNameSearch(text) {
    const term = text.trim();
    return useQuery({
        queryKey: ['cardNameSearch', term.toLowerCase()],
        queryFn: async ({ signal }) => {
            const res = await fetch(`https://db.ygoprodeck.com/api/v7/cardinfo.php?fname=${encodeURIComponent(term)}&num=6&offset=0`, { signal });
            if (res.status === 400) return []; // YGOPRODeck's answer when nothing matches
            if (!res.ok) throw new Error('Card search failed.');
            return ((await res.json()).data || []).map((card) => ({ id: String(card.id), name: card.name }));
        },
        enabled: term.length >= 3,
        staleTime: HOUR,
        retry: 0,
    });
}
