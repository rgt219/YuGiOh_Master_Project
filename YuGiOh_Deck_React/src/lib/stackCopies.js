/** ['1', '2', '1'] -> [{ cardId: '1', copies: 2 }, { cardId: '2', copies: 1 }]. Unreadable cards are never stacked together. */
export const stackCopies = (ids = []) => {
    const stacks = [];
    const byId = new Map();
    ids.forEach((cardId) => {
        const key = String(cardId);
        const known = /^\d+$/.test(key) && byId.get(key);
        if (known) { known.copies += 1; return; }
        const stack = { cardId, copies: 1 };
        stacks.push(stack);
        byId.set(key, stack);
    });
    return stacks;
};
