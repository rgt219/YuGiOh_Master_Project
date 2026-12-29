import React, { useState } from 'react';
import { IMAGE_BASE } from '@/lib/cardData';

const CARD_BACK = '/images/cardback.png';

/** A card picture: your image host first, then YGOPRODeck, then a card back. Give it `key={id}` if the card can change. */
export default function CardArt({ id, alt = '', className, lazy = false }) {
    const sources = [`${IMAGE_BASE}/${id}.jpg`, `https://images.ygoprodeck.com/images/cards_small/${id}.jpg`, CARD_BACK];
    const [stage, setStage] = useState(0);
    return (
        <img
            className={className}
            src={sources[stage]}
            alt={alt}
            width="421"
            height="614"
            loading={lazy ? 'lazy' : 'eager'}
            decoding="async"
            onError={() => setStage((n) => Math.min(n + 1, sources.length - 1))}
        />
    );
}
