// The visitor's favorite card, remembered in this browser so the home page can greet them with new decks.
const KEY = 'ygo-favorite-card';

/** Returns { id, name, total, at } or null. `total` and `at` are how many decks played it, and when that was last shown. */
export const readFavorite = () => {
    try {
        const saved = JSON.parse(window.localStorage.getItem(KEY));
        return saved && /^\d+$/.test(String(saved.id)) && saved.name ? saved : null;
    } catch {
        return null; // nothing saved, or storage is blocked
    }
};

export const saveFavorite = (favorite) => {
    try { window.localStorage.setItem(KEY, JSON.stringify(favorite)); } catch { /* not remembered, that's fine */ }
};

/** How many decks were added since the visitor last saw this card. 0 on the first visit. */
export const countNew = (saved, total) => (Number.isFinite(saved?.total) ? Math.max(0, total - saved.total) : 0);
