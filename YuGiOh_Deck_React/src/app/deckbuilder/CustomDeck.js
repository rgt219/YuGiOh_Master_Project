import React, { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import {
    LIMITS, buildCopyMap, getCardId, getCardName, getCardCategory, sortDeckCards,
    summarizeMain, summarizeGenesys, validateDeck,
} from '@/lib/deckRules';
import { getCardImage, getFallbackImage } from '@/lib/cardData';

const CATEGORY_LABELS = { monster: 'Monsters', spell: 'Spells', trap: 'Traps' };

const SIZES = [['sm', 'S'], ['md', 'M'], ['lg', 'L']];

/** Copies of the same card become one stack: [{ id, card, copies: [card, card] }]. Expects a sorted list, and keeps its order. */
const stackDeckCards = (cards) => {
    const stacks = new Map();
    cards.forEach((card) => {
        const id = getCardId(card);
        if (stacks.has(id)) stacks.get(id).copies.push(card);
        else stacks.set(id, { id, card, copies: [card] });
    });
    return [...stacks.values()];
};

/**
 * One card in the deck, with a "×3" when there are more copies. The picture pins the card in the dock,
 * and the buttons add or remove one copy. Delete/Backspace also removes one, and so does a right click.
 */
function DeckCard({ stack, section, total, isPinned, onPreview, onPin, onAdd, onRemove }) {
    const { id, card, copies } = stack;
    const name = getCardName(card);

    const remove = (event) => {
        // When the last copy goes, move keyboard focus to a neighbouring card instead of losing it.
        const item = event.currentTarget.closest('li');
        const neighbour = copies.length === 1 && (item?.nextElementSibling || item?.previousElementSibling);
        onRemove(id, copies[copies.length - 1].instanceId);
        if (neighbour) requestAnimationFrame(() => neighbour.querySelector('button')?.focus());
    };

    return (
        <li className="db-card">
            <button
                type="button"
                className={`db-card__btn ${isPinned ? 'is-pinned' : ''}`}
                aria-pressed={isPinned}
                aria-label={`${name}, ${copies.length} in the ${section} deck. Press Enter to pin its details. Press Delete to remove one.`}
                title={name}
                onClick={() => onPin(card)}
                onMouseEnter={() => onPreview(card)}
                onFocus={() => onPreview(card)}
                onKeyDown={(e) => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(e); } }}
                onContextMenu={(e) => { e.preventDefault(); remove(e); }}
            >
                <img
                    src={getCardImage(card)}
                    alt=""
                    loading="lazy"
                    onError={(e) => { e.target.onerror = null; e.target.src = getFallbackImage(card); }}
                />
            </button>
            {copies.length > 1 && <span className="db-card__copies" aria-hidden="true">×{copies.length}</span>}
            <button type="button" className="db-card__remove" aria-label={`Remove one ${name} from the ${section} deck`} onClick={remove}>−</button>
            {total < LIMITS.copies && (
                <button type="button" className="db-card__more" aria-label={`Add another ${name} to the ${section} deck`} onClick={() => onAdd(card, section === 'side')}>+</button>
            )}
        </li>
    );
}

/** "12 more to reach 40", with a bar that has a mark at 40. */
function DeckProgress({ main, extra, side }) {
    const missing = LIMITS.mainMin - main;
    const legal = missing <= 0 && main <= LIMITS.mainMax;
    const message = main === 0 ? `Add at least ${LIMITS.mainMin} cards`
        : missing > 0 ? `${missing} more to reach ${LIMITS.mainMin}`
            : legal ? 'Legal deck size' : `${main - LIMITS.mainMax} too many`;

    return (
        <div className="db-progress">
            <p className="db-progress__text" role="status">
                <strong>{main}</strong> main <span className={legal ? 'is-legal' : ''}>{legal && '✓ '}{message}</span>
            </p>
            <div className={`db-progress__bar ${legal ? 'is-legal' : ''}`} style={{ '--fill': Math.min(1, main / LIMITS.mainMax), '--mark': LIMITS.mainMin / LIMITS.mainMax }} aria-hidden="true"><i /></div>
            <p className="db-progress__rest"><b className="is-extra">{extra}/{LIMITS.extraMax}</b> extra <b className="is-side">{side}/{LIMITS.sideMax}</b> side</p>
        </div>
    );
}

function DeckSection({ id, title, subtitle, cards, section, emptyText, copyMap, pinnedId, onPreview, onPin, onAdd, onRemove }) {
    const groups = useMemo(() => {
        if (section !== 'main') return [{ key: 'all', label: null, cards }];
        return ['monster', 'spell', 'trap']
            .map((key) => ({ key, label: CATEGORY_LABELS[key], cards: cards.filter((c) => getCardCategory(c) === key) }))
            .filter((group) => group.cards.length > 0);
    }, [cards, section]);

    return (
        <section className="db-section" aria-labelledby={`${id}-title`}>
            <div className="db-section__head">
                <h3 id={`${id}-title`} className={`db-section__title db-section__title--${section} terminal-font`}>{title}</h3>
                <span className="db-section__meta">{subtitle}</span>
            </div>

            {cards.length === 0 ? (
                <p className="db-empty">{emptyText}</p>
            ) : (
                groups.map((group) => (
                    <div key={group.key}>
                        {group.label && <h4 className="db-group-title">{group.label} ({group.cards.length})</h4>}
                        <ul className="db-cards" aria-label={`${title} cards${group.label ? `: ${group.label}` : ''}`}>
                            {stackDeckCards(group.cards).map((stack) => (
                                <DeckCard
                                    key={stack.id}
                                    stack={stack}
                                    section={section}
                                    total={copyMap.get(stack.id) || 0}
                                    isPinned={pinnedId !== '' && pinnedId === stack.id}
                                    onPreview={onPreview}
                                    onPin={onPin}
                                    onAdd={onAdd}
                                    onRemove={onRemove}
                                />
                            ))}
                        </ul>
                    </div>
                ))
            )}
        </section>
    );
}

/** The deck panel: how close the deck is to 40 cards, then the main, extra and side decks. */
export default function CustomDeck({ mainDeck = [], extraDeck = [], sideDeck = [], pinnedCard, onAddCard, onDeleteCard, onPreviewCard, onPinCard, cardSize, onCardSize }) {
    const sortedMain = useMemo(() => sortDeckCards(mainDeck), [mainDeck]);
    const sortedExtra = useMemo(() => sortDeckCards(extraDeck), [extraDeck]);
    const sortedSide = useMemo(() => sortDeckCards(sideDeck), [sideDeck]);

    const totals = useMemo(() => summarizeMain(mainDeck), [mainDeck]);
    const genesys = useMemo(() => summarizeGenesys([...mainDeck, ...extraDeck, ...sideDeck]), [mainDeck, extraDeck, sideDeck]);
    const copyMap = useMemo(() => buildCopyMap(mainDeck, extraDeck, sideDeck), [mainDeck, extraDeck, sideDeck]);
    // "Too few cards" is already what the progress bar says, so only real problems are listed.
    const issues = useMemo(
        () => validateDeck({ main: mainDeck, extra: extraDeck, side: sideDeck }).issues.filter((issue) => issue.level === 'error'),
        [mainDeck, extraDeck, sideDeck]
    );

    const pinnedId = pinnedCard ? getCardId(pinnedCard) : '';
    const shared = { copyMap, pinnedId, onPreview: onPreviewCard, onPin: onPinCard, onAdd: onAddCard, onRemove: onDeleteCard };

    const genesysTone = genesys.hasIllegalCards || genesys.points >= 100 ? 'danger'
        : genesys.points >= 75 ? 'warning' : genesys.points >= 50 ? 'success' : 'info';

    return (
        <>
            <div className="db-pane__head">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <h2 id="db-deck-title" className="db-pane__title terminal-font">Your deck</h2>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                        <Badge bg="dark" className={`border border-${genesysTone} text-${genesysTone} terminal-font`}>
                            Genesys: {genesys.points} pts
                        </Badge>
                        {genesys.hasIllegalCards && (
                            <Badge bg="danger" className="terminal-font">Link or Pendulum cards are not allowed in Genesys</Badge>
                        )}
                        <div className="db-size" role="group" aria-label="Card size">
                            {SIZES.map(([value, label]) => (
                                <button key={value} type="button" aria-pressed={cardSize === value} onClick={() => onCardSize(value)}>{label}</button>
                            ))}
                        </div>
                    </div>
                </div>

                <DeckProgress main={mainDeck.length} extra={extraDeck.length} side={sideDeck.length} />

                <div role="status" aria-live="polite">
                    {issues.length > 0 && (
                        <ul className="db-issues">
                            {issues.map((issue) => (
                                <li key={issue.id} className={`db-issues__item db-issues__item--${issue.level}`}>
                                    <span aria-hidden="true">{issue.level === 'error' ? '✖' : '⚠'}</span> {issue.text}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>

            <div className="db-pane__body">
                <DeckSection id="db-main" section="main" title="Main deck"
                    subtitle={`${totals.monster} monsters · ${totals.spell} spells · ${totals.trap} traps`}
                    cards={sortedMain} emptyText="Click any card on the left to add it here." {...shared} />
                <DeckSection id="db-extra" section="extra" title="Extra deck"
                    subtitle={`${extraDeck.length}/${LIMITS.extraMax}`}
                    cards={sortedExtra} emptyText="Fusion, Synchro, Xyz and Link monsters go here automatically." {...shared} />
                <DeckSection id="db-side" section="side" title="Side deck"
                    subtitle={`${sideDeck.length}/${LIMITS.sideMax}`}
                    cards={sortedSide} emptyText="Hold Shift and click a card on the left to add it here." {...shared} />
            </div>
        </>
    );
}
