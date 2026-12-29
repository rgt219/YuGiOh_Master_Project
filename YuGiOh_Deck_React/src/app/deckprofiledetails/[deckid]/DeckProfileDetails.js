'use client';

import React, { useEffect, useState } from 'react';
import { Button } from 'react-bootstrap';
import { useCommunityDeckProfile } from '@/hooks/useDeckProfile';
import DeckProfile from '@/components/deckprofile/DeckProfile';
import AiDeckCopywriter from '@/components/AiDeckCopywriter';
import AiComboPlaybook from '@/components/AiComboPlaybook';
import DeckNotesPanel from '@/components/DeckNotesPanel';
import { getCurrentUserId } from '@/lib/currentUser';

/** One deck that a player built and shared. */
export default function DeckProfileDetails() {
    const profile = useCommunityDeckProfile();
    const { deck, cardMap, id } = profile;
    const [dialog, setDialog] = useState(null); // 'article' | 'combos' | null
    const [currentUserId, setCurrentUserId] = useState(null);
    useEffect(() => { setCurrentUserId(getCurrentUserId()); }, []);

    const isOwner = Boolean(currentUserId) && deck?.userId === currentUserId;
    const cards = (ids = []) => ids.map((cardId) => cardMap[String(cardId)] || { id: cardId });
    const dialogProps = { onHide: () => setDialog(null), deckName: deck?.archetype, mainDeck: cards(deck?.main), extraDeck: cards(deck?.extra) };

    return (
        <>
            <DeckProfile
                profile={profile}
                back={{ href: '/community', label: 'COMMUNITY DECKS' }}
                moreActions={(
                    <>
                        <Button variant="outline-warning" className="fw-bold" onClick={() => setDialog('combos')}>COMBO PLAYBOOK</Button>
                        <Button variant="outline-info" className="fw-bold" onClick={() => setDialog('article')}>DECK ARTICLE (BETA)</Button>
                    </>
                )}
            >
                {isOwner && <DeckNotesPanel deckId={id} />}
            </DeckProfile>

            {deck && <AiDeckCopywriter show={dialog === 'article'} {...dialogProps} />}
            {deck && <AiComboPlaybook show={dialog === 'combos'} {...dialogProps} />}
        </>
    );
}
