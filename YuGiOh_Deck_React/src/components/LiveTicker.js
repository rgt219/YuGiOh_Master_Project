import React from 'react';
import Link from 'next/link';
import CardArt from '@/components/home/CardArt';
import { useSavedDecks } from '@/hooks/useHomeFeeds';
import { findActivityDeck, previewCards } from '@/lib/activityDecks';
import { useSignalR } from './SignalRContext.js';

/** One published deck. The whole row opens the deck when we know which one it is. */
function ActivityRow({ activity, deck }) {
    const { username, title, mainDeck, extraDeck } = activity;
    const content = (
        <>
            <span className="activity-row__cards" aria-hidden="true">
                {previewCards(activity).map((id) => <CardArt key={id} id={id} />)}
            </span>
            <span className="activity-row__info">
                <strong className="feed-row__title">{title}</strong>
                <span className="activity-row__who">by <b>{username}</b></span>
                <small>{mainDeck.length} main, {extraDeck.length} extra</small>
            </span>
            {deck && <span className="activity-row__go" aria-hidden="true">›</span>}
        </>
    );
    return deck
        ? <Link href={`/deckprofiledetails/${deck.id}`} className="feed-row activity-row">{content}</Link>
        : <div className="feed-row activity-row">{content}</div>;
}

/** The newest decks from other duelists. New ones appear at the top by themselves (see SignalRContext). */
export default function LiveTicker() {
    const { activities = [] } = useSignalR() ?? {};
    const { data: savedDecks } = useSavedDecks();

    return (
        <div className="feed">
            <p className="feed-status">
                {activities.length > 0 ? 'The newest decks from other duelists. New ones show up here on their own.' : 'Waiting for the next duelist to publish a deck…'}
            </p>
            <ul className="feed-list">
                {activities.map((activity, i) => (
                    <li key={activity.id ?? `${activity.username}-${activity.title}-${i}`}>
                        <ActivityRow activity={activity} deck={findActivityDeck(activity, savedDecks)} />
                    </li>
                ))}
            </ul>
            <div className="feed-end"><Link href="/community" className="home-link">See all community decks</Link></div>
        </div>
    );
}
