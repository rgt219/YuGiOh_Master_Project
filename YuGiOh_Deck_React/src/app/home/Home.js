'use client';

import React, { useState } from 'react';
import { Offcanvas, Button } from 'react-bootstrap';
import TrendingCards from '@/components/TrendingCards';
import Footer from '@/components/Footer';
import LiveTicker from '@/components/LiveTicker';
import NavVideoCard from '@/components/NavVideoCard';
import FavoriteCardHero from '@/components/home/FavoriteCardHero';
import { PAGE_GROUPS, videoUrl } from '@/components/home/homeData';
import '@/mdstyles.css';
import '@/components/home/home.css';

/** Home page: pick a favorite card, see what's going on, then every part of the site. */
export default function Home() {
    const [drawer, setDrawer] = useState(null); // 'activity' | 'trending' | null
    const close = () => setDrawer(null);

    return (
        <div className="md-theme-bg home-root">
            <FavoriteCardHero />

            <section className="home-now home-wrap" aria-label="Happening now">
                <p className="m-0">See what everyone else is playing:</p>
                <Button variant="outline-warning" className="fw-bold terminal-font" onClick={() => setDrawer('trending')}>TRENDING CARDS</Button>
                <Button variant="outline-info" className="fw-bold terminal-font" onClick={() => setDrawer('activity')}>LIVE ACTIVITY</Button>
            </section>

            {PAGE_GROUPS.map((group) => (
                <section key={group.title} className="home-group home-wrap" aria-label={group.title}>
                    <h2 className="home-group__title">{group.title}</h2>
                    <ul className="home-group__pages">
                        {group.pages.map((page) => (
                            <li key={page.path}>
                                <NavVideoCard link={{ ...page, video: videoUrl(page.video) }} />
                                <p>{page.text}</p>
                            </li>
                        ))}
                    </ul>
                </section>
            ))}

            <Footer />

            <Offcanvas show={drawer === 'activity'} onHide={close} placement="start" className="home-drawer home-drawer--left">
                <Offcanvas.Header closeButton closeVariant="white">
                    <Offcanvas.Title className="text-info fw-bold" style={{ letterSpacing: '1px' }}>LIVE ACTIVITY</Offcanvas.Title>
                </Offcanvas.Header>
                <Offcanvas.Body className="p-3"><LiveTicker /></Offcanvas.Body>
            </Offcanvas>

            <Offcanvas show={drawer === 'trending'} onHide={close} placement="end" className="home-drawer home-drawer--right">
                <Offcanvas.Header closeButton closeVariant="white">
                    <Offcanvas.Title className="text-warning fw-bold" style={{ letterSpacing: '1px' }}>TRENDING METAGAME</Offcanvas.Title>
                </Offcanvas.Header>
                <Offcanvas.Body className="p-0"><TrendingCards /></Offcanvas.Body>
            </Offcanvas>
        </div>
    );
}
