'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import 'bootstrap/dist/css/bootstrap.min.css';
import { Button, Card, Container, Spinner } from 'react-bootstrap';
import { useCardSize } from '@/hooks/useCardSize';
import { createCardFocusStore } from '@/lib/cardFocusStore';
import { importYdkDeck } from '@/store/deckSlice';
import { buildYdk } from '@/lib/ydk';
import DeckPriceWidget from '@/components/DeckPriceWidget';
import CollectionGapPanel from '@/components/collection/CollectionGapPanel';
import DeckSummary from './DeckSummary';
import DeckInspector from './DeckInspector';
import DeckGrid from './DeckGrid';
import '@/mdstyles.css';
import '@/components/metadecks.css';

const SIZES = [['sm', 'S'], ['md', 'M'], ['lg', 'L']];

const downloadTextFile = (filename, text) => {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};

/**
 * A deck page, used for tournament decks and for decks that players shared.
 * Top to bottom: the summary, the cards (with the card you point at beside them), then price and collection.
 *
 *   profile      what useMetaDeckProfile() or useCommunityDeckProfile() returned
 *   back         { href, label } for the link at the top
 *   moreActions  extra buttons for the summary
 *   children     extra panels at the bottom
 *
 * Hovering a card never re-renders this component: hover lives in `store` (see lib/cardFocusStore.js).
 */
export default function DeckProfile({ profile, back, moreActions, children }) {
    const { deck, loading, error, refetch, cardsLoading, cardMap, cardCounts, allCards } = profile;

    // Created once for the lifetime of the page. useState(() => ...) runs the function only on the first render.
    const [store] = useState(() => createCardFocusStore());
    const [cardSize, setCardSize] = useCardSize('md');
    const [stacked, setStacked] = useState(true);

    const router = useRouter();
    const dispatch = useDispatch();
    const replacesDeck = useSelector((state) =>
        Boolean(state.deck?.mainDeck?.length || state.deck?.extraDeck?.length || state.deck?.sideDeck?.length));

    // When the card details arrive, show the first main-deck card (unless the visitor already pointed at one).
    useEffect(() => {
        const first = deck && cardMap[String(deck.main[0])];
        if (first && !store.getState().hovered) store.hover(first);
    }, [deck, cardMap, store]);

    const exportYdk = useCallback(() => {
        const readable = (ids) => ids.map(String).filter((id) => /^\d+$/.test(id));
        const text = buildYdk({ main: readable(deck.main), extra: readable(deck.extra), side: readable(deck.side) });
        downloadTextFile(`${deck.archetype.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.ydk`, text);
    }, [deck]);

    // Copy this deck into the deck builder's Redux store, then go there.
    const openInBuilder = useCallback(() => {
        const toCards = (ids) => ids.map((id, index) => ({
            ...(cardMap[String(id)] || { id, name: `Card #${id}` }),
            instanceId: `${id}-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
        }));
        dispatch(importYdkDeck({ main: toCards(deck.main), extra: toCards(deck.extra), side: toCards(deck.side), name: deck.archetype.toUpperCase() }));
        router.push('/deckbuilder');
    }, [deck, cardMap, dispatch, router]);

    if (loading) {
        return (
            <div className="md-theme-bg min-vh-100 d-flex justify-content-center align-items-center mt-5">
                <Card className="border-info p-4 text-center md-panel shadow-lg" style={{ backgroundColor: 'rgba(8, 12, 20, 0.95)', maxWidth: '30rem' }}>
                    <Card.Body>
                        <Spinner animation="border" variant="info" className="mb-3" style={{ width: '3rem', height: '3rem' }} />
                        <h1 className="h5 text-info terminal-font fw-bold m-0" style={{ letterSpacing: '2px' }}>LOADING DECK...</h1>
                    </Card.Body>
                </Card>
            </div>
        );
    }

    if (error || !deck) {
        return (
            <div className="md-theme-bg min-vh-100 d-flex justify-content-center align-items-center mt-5">
                <Card className="border-danger p-4 text-center md-panel shadow-lg text-white" style={{ backgroundColor: 'rgba(20, 8, 8, 0.95)', maxWidth: '32rem' }}>
                    <Card.Body>
                        <h1 className="h4 text-danger terminal-font fw-bold mb-3">⚠️ DECK NOT FOUND</h1>
                        <p className="text-white-50">{error || 'The deck could not be loaded.'}</p>
                        <div className="d-flex gap-2 justify-content-center">
                            <Button variant="outline-light" className="terminal-font fw-bold" onClick={() => refetch()}>TRY AGAIN</Button>
                            <Button as={Link} href={back.href} variant="outline-danger" className="terminal-font fw-bold">{back.label}</Button>
                        </div>
                    </Card.Body>
                </Card>
            </div>
        );
    }

    const grid = { cardMap, store, stacked };

    return (
        <div className={`md-theme-bg min-vh-100 py-5 mt-5 mdp-page mdp-size-${cardSize}`}>
            <Container fluid className="px-3 px-md-4 px-xxl-5">
                <Button as={Link} href={back.href} variant="outline-info" size="sm" className="terminal-font fw-bold mb-3">← {back.label}</Button>

                <DeckSummary
                    deck={deck}
                    cards={allCards}
                    cardCounts={cardCounts}
                    cardsLoading={cardsLoading}
                    replacesDeck={replacesDeck}
                    canOpenInBuilder={!cardsLoading && Object.keys(cardMap).length > 0}
                    onOpenInBuilder={openInBuilder}
                    onExportYDK={exportYdk}
                    moreActions={moreActions}
                />

                <div className="mdp-main">
                    <div className="mdp-decks">
                        <div className="mdp-view">
                            <div className="mdp-size" role="group" aria-label="Copies">
                                <span>Copies</span>
                                <button type="button" aria-pressed={stacked} onClick={() => setStacked(true)}>Stacked</button>
                                <button type="button" aria-pressed={!stacked} onClick={() => setStacked(false)}>Side by side</button>
                            </div>
                            <div className="mdp-size" role="group" aria-label="Card size">
                                <span>Size</span>
                                {SIZES.map(([value, label]) => (
                                    <button key={value} type="button" aria-pressed={cardSize === value} onClick={() => setCardSize(value)}>{label}</button>
                                ))}
                            </div>
                        </div>

                        <DeckGrid title="MAIN DECK" tone="info" deckIds={deck.main} groupByType {...grid} />
                        <DeckGrid title="EXTRA DECK" tone="warning" deckIds={deck.extra} {...grid} />
                        <DeckGrid title="SIDE DECK" tone="success" deckIds={deck.side} {...grid} />
                    </div>

                    <DeckInspector store={store} archetype={deck.archetype} fallbackId={deck.main[0]} />
                </div>

                <div className="mdp-more">
                    <div id="deck-price"><DeckPriceWidget cards={allCards} loading={cardsLoading} /></div>
                    <div id="deck-gap"><CollectionGapPanel cards={allCards} loading={cardsLoading} /></div>
                    {children}
                </div>
            </Container>
        </div>
    );
}
