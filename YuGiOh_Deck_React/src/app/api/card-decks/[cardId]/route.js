import { summarizeCardDecks } from '@/lib/cardDecks';

const MARKET_API = process.env.NEXT_PUBLIC_MARKET_API_URL || 'https://market-api.happybush-e43d89b2.eastus.azurecontainerapps.io';

/**
 * The tournament decks that play one card, for the home page.
 * The Market API reads every deck in the database to answer this, so the site's server asks once an hour per card
 * and everyone else gets the saved answer.
 */
export async function GET(request, { params }) {
    const { cardId } = await params;
    if (!/^\d{1,10}$/.test(cardId)) return Response.json({ error: 'That is not a card ID.' }, { status: 400 });

    try {
        const res = await fetch(`${MARKET_API}/api/market/${cardId}/comprehensive-analytics`, {
            next: { revalidate: 3600 },
            signal: AbortSignal.timeout(20_000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return Response.json(summarizeCardDecks(await res.json()));
    } catch (error) {
        console.error(`Could not load decks for card ${cardId}:`, error);
        return Response.json({ error: 'Could not load decks.' }, { status: 502 });
    }
}
