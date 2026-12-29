import React, { useEffect, useMemo, useState } from 'react';
import { Button } from 'react-bootstrap';
import { useCollection } from '@/hooks/useCollection';
import { computeGap, priceOf } from '@/lib/collectionGap';
import { isFromYuGiOhMeta } from '@/utils/metaDeckHelpers';

const TYPES = [
    { key: 'monsters', label: 'Monsters', color: '#eab308' },
    { key: 'spells', label: 'Spells', color: '#10b981' },
    { key: 'traps', label: 'Traps', color: '#ec4899' },
];

/** The top of a deck page: what the deck is, what you can do with it, and the three numbers people look for first. */
export default function DeckSummary({ deck, cards, cardCounts, cardsLoading, replacesDeck, canOpenInBuilder, onOpenInBuilder, onExportYDK, moreActions }) {
    // Two-step button: if the builder already holds a deck, the first click asks, the second one replaces it.
    const [confirming, setConfirming] = useState(false);
    useEffect(() => {
        if (!confirming) return undefined;
        const timer = setTimeout(() => setConfirming(false), 5000);
        return () => clearTimeout(timer);
    }, [confirming]);

    const open = () => {
        if (replacesDeck && !confirming) { setConfirming(true); return; }
        setConfirming(false);
        onOpenInBuilder();
    };

    const { owned, status } = useCollection();
    const gap = useMemo(() => computeGap(cards, owned), [cards, owned]);
    const price = useMemo(() => cards.reduce((sum, card) => sum + priceOf(card), 0), [cards]);

    return (
        <section className="mdp-panel mdp-summary" aria-labelledby="mdp-deck-title">
            <div className="mdp-summary__top">
                <div className="mdp-summary__what">
                    {deck.finish && <span className="mdp-summary__finish">{deck.finish}</span>}
                    <h1 id="mdp-deck-title">{deck.archetype}</h1>
                    <p>{[deck.event, deck.pilot && `by ${deck.pilot}`, deck.showFormat !== false && deck.format].filter(Boolean).join(' · ')}</p>
                    {isFromYuGiOhMeta(deck) && (
                        <p className="mdp-credit">Decklist from <a href="https://www.yugiohmeta.com/top-decks/" target="_blank" rel="noopener noreferrer">Yu-Gi-Oh! Meta</a></p>
                    )}
                </div>
                <div className="mdp-summary__actions">
                    <Button variant="info" className="fw-bold" disabled={!canOpenInBuilder} onClick={open}>
                        {confirming ? 'REPLACE YOUR CURRENT DECK? CLICK AGAIN' : canOpenInBuilder ? 'OPEN IN DECK BUILDER' : 'LOADING CARDS...'}
                    </Button>
                    <Button variant="outline-secondary" className="fw-bold text-white" onClick={onExportYDK}>EXPORT .YDK</Button>
                    {moreActions}
                </div>
            </div>

            <div className="mdp-facts">
                <div className="mdp-fact mdp-fact--wide">
                    <h2>MAIN DECK <span>{deck.counts.main} cards</span></h2>
                    <div className="mdp-mix" aria-hidden="true">
                        {TYPES.map(({ key, color }) => <i key={key} style={{ flexGrow: cardCounts[key], background: color }} />)}
                    </div>
                    <ul className="mdp-legend">
                        {TYPES.map(({ key, label, color }) => <li key={key}><i aria-hidden="true" style={{ background: color }} /> {label} <b>{cardCounts[key]}</b></li>)}
                    </ul>
                </div>
                <a className="mdp-fact" href="#deck-price">
                    <h2>PRICE</h2>
                    <strong className="is-price">{cardsLoading ? '…' : price > 0 ? `$${price.toFixed(2)}` : 'Unknown'}</strong>
                    <small>See what costs the most</small>
                </a>
                <a className="mdp-fact" href={status === 'signedOut' ? '/login' : '#deck-gap'}>
                    <h2>YOU OWN</h2>
                    <strong>{status === 'ready' && !cardsLoading ? `${gap.ownedCopies} / ${gap.totalCopies}` : status === 'signedOut' ? 'Sign in' : '…'}</strong>
                    <small>{status === 'signedOut' ? 'to compare it with your collection' : 'See what you still need'}</small>
                </a>
            </div>
        </section>
    );
}
