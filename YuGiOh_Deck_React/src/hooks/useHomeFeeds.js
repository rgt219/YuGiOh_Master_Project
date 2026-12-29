import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchCardsByIds } from '@/lib/cardData';
import { mergeArtworks } from '@/lib/trendingCards';

const API_BASE_URL = 'https://api.happybush-e43d89b2.eastus.azurecontainerapps.io/api';
const HOUR = 60 * 60 * 1000;

const getJson = async (path, signal) => {
    const res = await fetch(`${API_BASE_URL}${path}`, { signal });
    if (!res.ok) throw new Error(`Server responded with HTTP ${res.status}`);
    return res.json();
};

/** YGOPRODeck refuses a whole list if it doesn't know one of the cards, so then try each half. */
const fetchKnownCards = async (ids) => {
    const cards = await fetchCardsByIds(ids);
    if (Object.keys(cards).length > 0 || ids.length < 2) return cards;
    const mid = Math.ceil(ids.length / 2);
    const [left, right] = await Promise.all([fetchKnownCards(ids.slice(0, mid)), fetchKnownCards(ids.slice(mid))]);
    return { ...left, ...right };
};

/** The most played cards in one format, and their names and details. The numbers show even if the details can't load. */
export function useTrendingCards(format) {
    const trend = useQuery({
        queryKey: ['trendingCards', format],
        queryFn: ({ signal }) => getJson(`/analytics/trending?format=${encodeURIComponent(format)}&limit=60`, signal),
        staleTime: HOUR,
        retry: 1,
    });
    const ids = (trend.data ?? []).map((row) => String(row.cardId));
    const details = useQuery({
        queryKey: ['trendingCardDetails', ids.join(',')],
        queryFn: () => fetchKnownCards(ids),
        enabled: ids.length > 0,
        staleTime: HOUR,
        retry: 1,
    });
    // Wait for the details too: they decide which pictures are the same card, and so the ranking.
    const isPending = trend.isPending || (ids.length > 0 && details.isPending);
    const cards = useMemo(() => (isPending ? [] : mergeArtworks(trend.data ?? [], details.data ?? {})), [isPending, trend.data, details.data]);
    return { cards, isPending, isError: trend.isError, refetch: trend.refetch };
}

/** Every deck saved by the community (about 24 KB). Used to link the activity feed to its decks. */
export function useSavedDecks() {
    return useQuery({
        queryKey: ['savedDecks'],
        queryFn: ({ signal }) => getJson('/mongodb/DeckListMongoDb', signal),
        staleTime: 30 * 1000, // short, so a deck that was just published gets its link too
        retry: 1,
    });
}
