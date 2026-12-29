'use client';

import React from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import { Button, Container } from 'react-bootstrap';
import { FINISHES, FORMATS, useMetaDecks } from '@/hooks/useMetaDecks';
import MetaDeckCard from '@/components/MetaDeckCard';
import '@/mdstyles.css';
import '@/components/metadecks.css';

const slug = (name) => name.toLowerCase().replace(/\s+/g, '-');
const SKELETONS = Array.from({ length: 9 }, (_, i) => i);

const scrollToTop = () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
};

/**
 * The archive page. It only decides WHAT to show; the hook (useMetaDecks) does the loading, searching and
 * paging, and MetaDeckCard draws each tile.
 */
export default function MetaDecks({ mdSound }) {
    const {
        format, setFormat, search, setSearch,
        finish, setFinish, hasFinishes, popular, recentCount,
        decks, totalCount, matchCount, page, setPage, totalPages,
        loading, error, refetch, prefetchFormat,
    } = useMetaDecks();

    const searching = search.trim().length > 0;
    const narrowed = searching || (hasFinishes && finish !== 'all');
    const reset = () => { setSearch(''); setFinish('all'); };

    let status = '';
    if (loading) status = `Loading ${format} decks...`;
    else if (!error) status = narrowed ? `${matchCount.toLocaleString('en-US')} of ${totalCount.toLocaleString('en-US')} ${format} decks` : `${totalCount.toLocaleString('en-US')} ${format} decks, newest first`;

    return (
        <div className="md-theme-bg min-vh-100 py-5 mt-5 mdc-page">
            <Container>
                <header className="mdc-hero">
                    <h1 className="mdc-title">TOURNAMENT META ARCHIVE</h1>
                    <p className="mdc-subtitle">Pick a format, then see what&apos;s being played and who did well with it.</p>
                </header>

                <div className="mdc-toolbar">
                    <div className="mdc-tabs" role="group" aria-label="Game format">
                        {FORMATS.map((name) => (
                            <button
                                key={name}
                                type="button"
                                className={`mdc-tab mdc-tab--${slug(name)}`}
                                aria-pressed={format === name}
                                onMouseEnter={() => { mdSound?.playHover?.(); prefetchFormat(name); }}
                                onFocus={() => prefetchFormat(name)}
                                onClick={() => { mdSound?.playClick?.(); setFormat(name); }}
                            >
                                {name}
                            </button>
                        ))}
                    </div>

                    <div className="mdc-search">
                        <label htmlFor="mdc-search" className="visually-hidden">Search decks by archetype, pilot or placement</label>
                        <input
                            id="mdc-search"
                            type="search"
                            className="mdc-search__input"
                            placeholder="Search archetype, pilot or placement..."
                            autoComplete="off"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                        {searching && (
                            <button type="button" className="mdc-search__clear" aria-label="Clear search" onClick={() => setSearch('')}>✕</button>
                        )}
                    </div>
                </div>

                {popular[0]?.count > 1 && !loading && !error && (
                    <section className="mdc-popular" aria-labelledby="mdc-popular-title">
                        <h2 id="mdc-popular-title">MOST PLAYED <small>in the newest {recentCount} {format} decks</small></h2>
                        <ul>
                            {popular.map((deck) => {
                                const active = search === deck.name;
                                return (
                                    <li key={deck.name}>
                                        <button type="button" aria-pressed={active} style={{ '--share': deck.count / popular[0].count }} onClick={() => setSearch(active ? '' : deck.name)}>
                                            <span className="mdc-popular__name">{deck.name}</span>
                                            <span className="mdc-popular__share">{deck.percent}%</span>
                                            <i aria-hidden="true" />
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                )}

                <div className="mdc-bar">
                    <p className="mdc-status" role="status" aria-live="polite">{status}</p>
                    {narrowed && <button type="button" className="mdc-reset" onClick={reset}>Show all</button>}
                    {hasFinishes && (
                        <div className="mdc-finishes" role="group" aria-label="Tournament finish">
                            {FINISHES.map((f) => (
                                <button key={f.key} type="button" aria-pressed={finish === f.key} onClick={() => setFinish(f.key)}>{f.label}</button>
                            ))}
                        </div>
                    )}
                </div>

                {loading ? (
                    <div className="mdc-grid" aria-hidden="true">
                        {SKELETONS.map((i) => <div key={i} className="mdc-skeleton" />)}
                    </div>
                ) : error ? (
                    <div className="mdc-state mdc-state--error">
                        <h2>CONNECTION FAILURE</h2>
                        <p>{error}</p>
                        <Button variant="outline-danger" className="fw-bold" onClick={() => refetch()}>RETRY CONNECTION</Button>
                    </div>
                ) : totalCount === 0 ? (
                    <div className="mdc-state"><h2>NO DECKS ARCHIVED FOR {format} YET</h2></div>
                ) : matchCount === 0 ? (
                    <div className="mdc-state">
                        <h2>NO DECKS MATCH{searching && <> &quot;{search.trim().toUpperCase()}&quot;</>}</h2>
                        <Button variant="outline-info" onClick={reset}>SHOW ALL DECKS</Button>
                    </div>
                ) : (
                    <>
                        <div className="mdc-grid">
                            {decks.map((deck) => <MetaDeckCard key={deck.id || deck.archetype} deck={deck} mdSound={mdSound} />)}
                        </div>

                        {totalPages > 1 && (
                            <nav className="mdc-pager" aria-label="Pages">
                                <Button variant="outline-info" className="fw-bold px-4" disabled={page === 1}
                                    onClick={() => { mdSound?.playClick?.(); setPage(page - 1); scrollToTop(); }}>
                                    ◄ PREV
                                </Button>
                                <span className="mdc-pager__label">PAGE {page} OF {totalPages}</span>
                                <Button variant="outline-info" className="fw-bold px-4" disabled={page === totalPages}
                                    onClick={() => { mdSound?.playClick?.(); setPage(page + 1); scrollToTop(); }}>
                                    NEXT ►
                                </Button>
                            </nav>
                        )}
                    </>
                )}
                <p className="mdc-credit">
                    {format === 'MASTER DUEL'
                        ? 'Master Duel decks were last updated on December 28, 2026.'
                        : <>Decks added since December 29, 2026 are from <a href="https://www.yugiohmeta.com/top-decks/" target="_blank" rel="noopener noreferrer">Yu-Gi-Oh! Meta</a>.</>}
                </p>
            </Container>
        </div>
    );
}
