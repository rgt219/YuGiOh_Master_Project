import React, { useState } from 'react';
import Link from 'next/link';
import CardArt from '@/components/home/CardArt';
import CardInspectorModal from './CardInspectorModal';
import { useTrendingCards } from '@/hooks/useHomeFeeds';

const FORMATS = ['TCG', 'OCG', 'MASTER DUEL', 'GENESYS'];
const SHOWN_FIRST = 15;

/** The card in the shape that CardInspectorModal reads. */
const forInspector = (card) => {
    const price = card.card_prices?.[0] ?? {};
    const ban = card.banlist_info ?? {};
    return {
        ...card,
        prices: {
            tcgplayer: price.tcgplayer_price ? `$${price.tcgplayer_price}` : 'N/A',
            cardmarket: price.cardmarket_price ? `€${price.cardmarket_price}` : 'N/A',
            ebay: price.ebay_price ? `$${price.ebay_price}` : 'N/A',
        },
        banlist: { tcg: ban.ban_tcg || 'Unlimited', ocg: ban.ban_ocg || 'Unlimited', masterduel: ban.ban_master_duel || 'Unlimited' },
    };
};

/** The most played cards of each format, as one ranked list. Made for the narrow drawer on the home page. */
export default function TrendingCards() {
    const [format, setFormat] = useState('TCG');
    const [showAll, setShowAll] = useState(false);
    const [selected, setSelected] = useState(null);
    const { cards, isPending, isError, refetch } = useTrendingCards(format);

    const pickFormat = (name) => { setFormat(name); setShowAll(false); };
    const shown = showAll ? cards : cards.slice(0, SHOWN_FIRST);

    return (
        <div className="feed">
            <div className="feed-tabs" role="group" aria-label="Game format">
                {FORMATS.map((name) => (
                    <button key={name} type="button" className={`feed-tab feed-tab--${name.toLowerCase().replace(' ', '-')}`} aria-pressed={format === name} onClick={() => pickFormat(name)}>{name}</button>
                ))}
            </div>

            <p className="feed-status" role="status">
                {isPending && `Loading ${format} cards…`}
                {isError && <>The cards could not be loaded. <button type="button" className="home-link" onClick={() => refetch()}>Try again</button></>}
                {!isPending && !isError && (cards.length > 0
                    ? `The most played cards in ${cards[0].totalDecks.toLocaleString('en-US')} ${format} decks. Click one for details.`
                    : `No ${format} cards yet. Try another format.`)}
            </p>

            {isPending && <ul className="feed-list" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <li key={i} className="feed-row feed-row--loading" />)}</ul>}

            {shown.length > 0 && (
                <ol className="feed-list">
                    {shown.map(({ id, card, share, avgCopies }, i) => (
                        <li key={id}>
                            <button type="button" className="feed-row trend-row" disabled={!card} onClick={() => setSelected(forInspector(card))}>
                                <span className="trend-row__rank">{i + 1}</span>
                                <CardArt id={id} lazy />
                                <span className="trend-row__info">
                                    <strong className="feed-row__title">{card?.name ?? `Card #${id}`}</strong>
                                    <span className="trend-row__bar" aria-hidden="true"><i style={{ '--share': share }} /></span>
                                    <small>Avg {avgCopies} {avgCopies === 1 ? 'copy' : 'copies'}</small>
                                </span>
                                <span className="trend-row__share"><strong>{Math.round(share * 100)}%</strong><small>of decks</small></span>
                            </button>
                        </li>
                    ))}
                </ol>
            )}

            {cards.length > 0 && (
                <div className="feed-end">
                    {cards.length > SHOWN_FIRST && <button type="button" className="home-link" aria-expanded={showAll} onClick={() => setShowAll((v) => !v)}>{showAll ? 'Show fewer' : `Show all ${cards.length} cards`}</button>}
                    <Link href="/meta-decks" className="home-link">See the tournament decks</Link>
                </div>
            )}

            <CardInspectorModal selectedCard={selected} onClose={() => setSelected(null)} />
        </div>
    );
}
