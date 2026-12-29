'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDispatch } from 'react-redux';
import { Button } from 'react-bootstrap';
import { useCardDecks, useCardNameSearch } from '@/hooks/useCardDecks';
import { countNew, readFavorite, saveFavorite } from '@/lib/favoriteCard';
import { fetchCardsByIds } from '@/lib/cardData';
import { addCardToDeck } from '@/store/deckSlice';
import { STARTER_CARDS } from './homeData';
import CardArt from './CardArt';

const DECKS_SHOWN = 4;

/**
 * The top of the home page. One question ("what's your favorite card?") and one click, and the visitor gets
 * something about their own card: the real tournament decks that play it. Then the next step is right there.
 * The card is remembered, so the next visit starts with its newest decks.
 */
export default function FavoriteCardHero() {
    const [card, setCard] = useState(null);          // { id, name }
    const [preview, setPreview] = useState(null);    // the starter card under the mouse, before anything is picked
    const [returning, setReturning] = useState(false);
    const [text, setText] = useState('');
    const resultRef = useRef(null);

    // Read after the first render, so the page matches the server's HTML.
    useEffect(() => {
        const saved = readFavorite();
        if (saved) { setCard({ id: String(saved.id), name: saved.name }); setReturning(true); }
    }, []);

    const pick = (next) => {
        setCard(next);
        setReturning(false);
        setText('');
        // On a phone the decks are below the cards, so bring them into view.
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (window.matchMedia('(max-width: 991.98px)').matches) {
            requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }));
        }
    };

    return (
        <section className="home-hero home-wrap" aria-labelledby="hero-title">
            <div className="home-hero__pick">
                <h1 id="hero-title" className="home-hero__title fw-bolder text-white">
                    {returning ? 'Welcome back,' : 'Pick your'}<br />
                    <span className="home-hero__brand">{returning ? 'Duelist!' : 'favorite card'}</span>
                </h1>
                <p className="home-hero__lead text-white-50 fw-light">
                    {returning
                        ? <>Here are the newest decks that play <strong className="text-white">{card.name}</strong>.</>
                        : <>See the <strong className="text-white">real decks</strong> that play it, then build your own.</>}
                </p>

                <ul className="home-starters" aria-label="Well-known cards">
                    {STARTER_CARDS.map((starter) => (
                        <li key={starter.id}>
                            <button
                                type="button"
                                className="home-starter"
                                aria-pressed={card?.id === starter.id}
                                aria-label={starter.name}
                                title={starter.name}
                                onClick={() => pick(starter)}
                                onMouseEnter={() => setPreview(starter)}
                                onFocus={() => setPreview(starter)}
                            >
                                <CardArt id={starter.id} />
                            </button>
                        </li>
                    ))}
                </ul>

                <CardNameSearch text={text} onText={setText} onPick={pick} />
            </div>

            <div className="home-hero__result" ref={resultRef}>
                {card
                    ? <CardDecks key={card.id} card={card} />
                    : <Invitation preview={preview || STARTER_CARDS[0]} />}
            </div>
        </section>
    );
}

/** What the right side shows before a card is picked: a fan of cards that follows the mouse. */
function Invitation({ preview }) {
    const at = STARTER_CARDS.findIndex((c) => c.id === preview.id);
    const neighbour = (step) => STARTER_CARDS[(at + step + STARTER_CARDS.length) % STARTER_CARDS.length];
    return (
        <div className="home-invite">
            <div className="home-fan" aria-hidden="true">
                <CardArt key={`l-${neighbour(-1).id}`} id={neighbour(-1).id} className="home-fan__card home-fan__card--left" />
                <CardArt key={`r-${neighbour(1).id}`} id={neighbour(1).id} className="home-fan__card home-fan__card--right" />
                <CardArt key={`c-${preview.id}`} id={preview.id} className="home-fan__card home-fan__card--center" />
            </div>
            <p className="home-invite__name">{preview.name}</p>
            <p className="home-invite__hint">Click a card to see the decks that play it.</p>
        </div>
    );
}

function CardNameSearch({ text, onText, onPick }) {
    const [term, setTerm] = useState('');
    useEffect(() => {
        const timer = setTimeout(() => setTerm(text), 300); // wait for a pause in the typing
        return () => clearTimeout(timer);
    }, [text]);
    const { data: matches, isError, isFetching } = useCardNameSearch(term);
    const open = text.trim().length >= 3;

    return (
        <div className="home-search">
            <label htmlFor="home-search-input">Not here? Find yours:</label>
            <input
                id="home-search-input"
                type="search"
                className="home-search__input"
                placeholder="Type a card name"
                autoComplete="off"
                value={text}
                onChange={(e) => onText(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Escape') onText('');
                    if (e.key === 'Enter' && open && term === text && matches?.[0]) onPick(matches[0]);
                }}
            />
            {open && (
                <div className="home-search__results">
                    {matches?.length > 0 && term === text ? (
                        <ul aria-label="Matching cards">
                            {matches.map((match) => (
                                <li key={match.id}>
                                    <button type="button" onClick={() => onPick(match)}>
                                        <CardArt id={match.id} /> {match.name}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p role="status">{isError ? 'Card search is not answering. Try again in a moment.' : isFetching || term !== text ? 'Searching…' : 'No card has that name.'}</p>
                    )}
                </div>
            )}
        </div>
    );
}

/** The payoff: the picked card, how many decks play it, and the newest ones. */
function CardDecks({ card }) {
    const { data, isPending, isError, refetch } = useCardDecks(card.id);
    const [showAll, setShowAll] = useState(false);
    const [newCount, setNewCount] = useState(0);

    useEffect(() => {
        if (!data) return;
        const saved = readFavorite();
        if (saved && String(saved.id) === card.id) setNewCount((n) => n || countNew(saved, data.total));
        saveFavorite({ ...card, total: data.total });
    }, [data, card]);

    const decks = showAll ? data?.decks : data?.decks.slice(0, DECKS_SHOWN);

    return (
        <div className="home-decks">
            <div className="home-decks__card">
                <CardArt id={card.id} alt={card.name} />
                <BuildButton card={card} />
            </div>

            <div className="home-decks__list">
                <h2 className="home-decks__name">{card.name}</h2>
                <div role="status">
                    {isPending && <p className="home-decks__count">Looking through our deck archive…</p>}
                    {isError && <p className="home-decks__count">The decks could not be loaded. <button type="button" className="home-link" onClick={() => refetch()}>Try again</button></p>}
                    {data && (data.total > 0
                        ? <p className="home-decks__count"><strong>{data.total.toLocaleString('en-US')}</strong> of {data.decksChecked.toLocaleString('en-US')} decks in our archive play it{newCount > 0 && <span className="home-decks__new">{newCount} new since your last visit</span>}</p>
                        : <p className="home-decks__count">No deck in our archive plays it yet. Yours could be the first.</p>)}
                </div>

                {isPending && <ul className="home-decks__rows" aria-hidden="true">{Array.from({ length: DECKS_SHOWN }, (_, i) => <li key={i} className="home-deck home-deck--loading" />)}</ul>}

                {decks?.length > 0 && (
                    <ul className={`home-decks__rows ${showAll ? 'is-open' : ''}`} aria-label={`Decks that play ${card.name}`}>
                        {decks.map((deck, i) => (
                            <li key={deck.id} style={{ '--i': Math.min(i, 8) }}>
                                <Link href={`/meta-decks/${deck.id}`} className="home-deck">
                                    <span className="home-deck__finish">{deck.finish || 'Deck'}</span>
                                    <span className="home-deck__text">
                                        <strong>{deck.archetype}</strong>
                                        <small>{[deck.event || deck.pilot, deck.format].filter(Boolean).join(' · ')}</small>
                                    </span>
                                    <span className="home-deck__copies" title={`${deck.copies} in this deck`}>×{deck.copies}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}

                {data?.decks.length > DECKS_SHOWN && (
                    <button type="button" className="home-link" aria-expanded={showAll} onClick={() => setShowAll((v) => !v)}>
                        {showAll ? 'Show fewer' : `Show ${data.decks.length} decks`}
                    </button>
                )}
            </div>
        </div>
    );
}

/** Puts the card in the deck builder and goes there, so the visitor starts with a deck that isn't empty. */
function BuildButton({ card }) {
    const router = useRouter();
    const dispatch = useDispatch();
    const [busy, setBusy] = useState(false);

    const build = async () => {
        setBusy(true);
        try {
            const full = (await fetchCardsByIds([card.id]))[card.id];
            if (full) dispatch(addCardToDeck({ card: full }));
        } catch (error) {
            console.error('Could not add the card first:', error); // the builder still opens, just without it
        }
        router.push('/deckbuilder');
    };

    return (
        <Button variant="outline-info" className="fw-bold terminal-font w-100 py-2" disabled={busy} onClick={build}>
            {busy ? 'OPENING…' : 'BUILD WITH IT'}
        </Button>
    );
}
