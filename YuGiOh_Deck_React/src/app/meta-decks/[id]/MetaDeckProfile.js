'use client';

import React from 'react';
import { useMetaDeckProfile } from '@/hooks/useDeckProfile';
import DeckProfile from '@/components/deckprofile/DeckProfile';

/** One tournament deck. */
export default function MetaDeckProfile() {
    return <DeckProfile profile={useMetaDeckProfile()} back={{ href: '/meta-decks', label: 'META DECKS' }} />;
}
