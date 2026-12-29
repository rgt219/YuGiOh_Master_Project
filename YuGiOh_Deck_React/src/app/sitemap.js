const CARD_TIME_LIMIT_MS = 40_000;
const SETS_AT_ONCE = 8;

export default async function sitemap() {
  const baseUrl = 'https://erregeteygo.com';

  // 1. DEFINE STATIC ROUTES
  const staticRoutes = [
    { url: baseUrl, priority: 1.0, changeFrequency: 'weekly' },
    { url: `${baseUrl}/home`, priority: 0.8, changeFrequency: 'weekly' },
    { url: `${baseUrl}/marketwatch`, priority: 0.9, changeFrequency: 'daily' },
    { url: `${baseUrl}/market-listings`, priority: 0.9, changeFrequency: 'daily' },
    { url: `${baseUrl}/meta-decks`, priority: 0.9, changeFrequency: 'daily' },
    { url: `${baseUrl}/cardsearch`, priority: 0.8, changeFrequency: 'weekly' },
    { url: `${baseUrl}/deckbuilder`, priority: 0.8, changeFrequency: 'monthly' },
    { url: `${baseUrl}/banlist`, priority: 0.7, changeFrequency: 'monthly' },
    { url: `${baseUrl}/community`, priority: 0.7, changeFrequency: 'daily' },
    { url: `${baseUrl}/competitivediscussion`, priority: 0.7, changeFrequency: 'daily' },
    { url: `${baseUrl}/generaldiscussion`, priority: 0.7, changeFrequency: 'daily' },
    { url: `${baseUrl}/packsimulator`, priority: 0.6, changeFrequency: 'monthly' },
    { url: `${baseUrl}/about`, priority: 0.5, changeFrequency: 'yearly' },
    { url: `${baseUrl}/contact`, priority: 0.5, changeFrequency: 'yearly' },
  ].map((route) => ({
    url: route.url,
    lastModified: new Date(),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  let dynamicRoutes = [];

  // 2. FETCH DYNAMIC ROUTES (Sets AND Cards)
  // Next.js fails the whole build if this file takes more than 60 seconds, so stop asking for cards well before that.
  const outOfTime = AbortSignal.timeout(CARD_TIME_LIMIT_MS);

  try {
    const MARKET_API = process.env.NEXT_PUBLIC_MARKET_API_URL;

    // Fetch all sets
    const setsResponse = await fetch(`${MARKET_API}/api/market/sets?page=1&limit=500`, { signal: outOfTime });

    if (setsResponse.ok) {
      const sets = await setsResponse.json();

      // One list per set: the set's own page first, then its cards. Every set is listed even if time runs out before its cards load.
      const routesBySet = sets.map((set) => [{
        url: `${baseUrl}/market-listings/${encodeURIComponent(set.setName)}`,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 0.8,
      }]);

      // A few sets at a time: fast enough to finish, without sending hundreds of database requests at once.
      let next = 0;
      let loaded = 0;
      const loadCards = async () => {
        while (next < sets.length && !outOfTime.aborted) {
          const index = next++;
          const formattedSetName = encodeURIComponent(sets[index].setName);

          try {
            // ⚠️ NOTE: Ensure this URL matches your actual C# controller route for GetLatestCardsBySetAsync
            const cardsResponse = await fetch(`${MARKET_API}/api/market/sets/${formattedSetName}/cards`, { signal: outOfTime });

            if (cardsResponse.ok) {
              for (const card of await cardsResponse.json()) {
                routesBySet[index].push({
                  url: `${baseUrl}/market-listings/${formattedSetName}/${encodeURIComponent(card.cardName)}`,
                  lastModified: new Date(),
                  changeFrequency: 'weekly',
                  priority: 0.6, // Slightly lower priority than the set page itself
                });
              }
            }
            loaded++;
          } catch (cardErr) {
            if (!outOfTime.aborted) console.warn(`Could not fetch cards for set ${sets[index].setName}:`, cardErr);
          }
        }
      };
      await Promise.all(Array.from({ length: SETS_AT_ONCE }, loadCards));

      if (loaded < sets.length) console.warn(`Sitemap: loaded cards for ${loaded} of ${sets.length} sets. The rest are listed without their cards.`);
      dynamicRoutes = routesBySet.flat();
    }
  } catch (error) {
    console.error("Failed to generate dynamic sitemap routes:", error);
  }

  // 3. COMBINE AND RETURN
  return [...staticRoutes, ...dynamicRoutes];
}