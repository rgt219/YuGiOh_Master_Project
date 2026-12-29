import React, { memo, useMemo, useState } from 'react';
import Link from 'next/link';
import { IMAGE_BASE } from '@/lib/cardData';
import { formatDate } from '@/utils/metaDeckHelpers';

const CARD_BACK = 'https://images.ygoprodeck.com/images/cards/back_high.jpg';

/** One of the three fanned cards. Lazy-loaded, has a size (so the page does not jump), falls back to a card back. */
function FanCard({ id, position }) {
    // Your image host first, then YGOPRODeck (some Master Duel cards are not on your host), then a card back.
    const sources = useMemo(() => (!/^\d+$/.test(String(id)) ? [CARD_BACK] : [
        `${IMAGE_BASE}/${id}.jpg`,
        `https://images.ygoprodeck.com/images/cards_small/${id}.jpg`,
        CARD_BACK,
    ]), [id]);
    const [stage, setStage] = useState(0);
    return (
        <img
            className={`mdc-fan__card mdc-fan__card--${position}`}
            src={sources[stage]}
            alt=""
            width="117"
            height="170"
            loading="lazy"
            decoding="async"
            onError={() => setStage((n) => Math.min(n + 1, sources.length - 1))}
        />
    );
}

/**
 * One deck tile: the cards on the left, what it is on the right. The whole tile is a single link
 * (the title's "stretched link"), so it is clickable anywhere and has exactly one keyboard stop.
 */
function MetaDeckCard({ deck, mdSound }) {
    const [left, center, right] = deck.fanned;
    const { main, extra, side } = deck.counts;

    return (
        <article className="mdc-deck" onMouseEnter={() => mdSound?.playHover?.()}>
            <div className="mdc-fan" aria-hidden="true">
                <span className="mdc-fan__glow" />
                <FanCard id={left} position="left" />
                <FanCard id={right} position="right" />
                <FanCard id={center} position="center" />
            </div>

            <div className="mdc-deck__body">
                {deck.finish && <span className={`mdc-deck__finish ${deck.place === 1 ? 'is-winner' : ''}`}>{deck.finish}</span>}
                <h3 className="mdc-deck__title">
                    <Link href={`/meta-decks/${deck.id}`} className="stretched-link" onClick={() => mdSound?.playClick?.()}>
                        {deck.archetype}
                    </Link>
                </h3>
                {deck.event && <p className="mdc-deck__event">{deck.event}</p>}
                {deck.pilot && <p className="mdc-deck__pilot">by {deck.pilot}</p>}
                <p className="mdc-deck__foot" aria-label={`${main} main, ${extra} extra, ${side} side cards. Added ${formatDate(deck.updatedAt)}.`}>
                    <span className="is-main">{main}</span>
                    <span className="is-extra">{extra}</span>
                    <span className="is-side">{side}</span>
                    <time>{formatDate(deck.updatedAt)}</time>
                </p>
            </div>
        </article>
    );
}

export default memo(MetaDeckCard);
