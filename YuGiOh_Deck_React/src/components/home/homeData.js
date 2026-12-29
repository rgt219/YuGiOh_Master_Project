// Plain data only (no JSX), so the page component stays small and this can be read anywhere.

export const CDN_BASE_URL = process.env.NEXT_PUBLIC_CDN_URL || '';
export const videoUrl = (file) => `${CDN_BASE_URL}/videos/${file}`;

/** The cards offered in the hero: one favorite from each era, and all of them are in real tournament decks. */
export const STARTER_CARDS = [
    { id: '89631139', name: 'Blue-Eyes White Dragon' },
    { id: '46986414', name: 'Dark Magician' },
    { id: '74677422', name: 'Red-Eyes Black Dragon' },
    { id: '33396948', name: 'Exodia the Forbidden One' },
    { id: '89943723', name: 'Elemental HERO Neos' },
    { id: '44508094', name: 'Stardust Dragon' },
    { id: '84013237', name: 'Number 39: Utopia' },
    { id: '68468459', name: 'Fallen of Albaz' },
];

/** The cards further down. `video` plays while the mouse is over the card. */
export const PAGE_GROUPS = [
    {
        title: 'Play',
        pages: [
            { path: '/deckbuilder', label: 'DECK BUILDER', img: '/images/albaz.jpg', video: 'albaz.mp4', text: 'Build a deck, check it against the rules, and import or export .ydk files.' },
            { path: '/meta-decks', label: 'META DECKS', img: '/images/mirrorjade.jpg', video: 'mirrorjade.mp4', text: 'Tournament decks for TCG, OCG, Master Duel and Genesys.' },
            { path: '/cardsearch', label: 'CARD SEARCH', img: '/images/darkdragon.jpg', video: 'darkdragon.mp4', text: 'Find any card by name, type, attribute or archetype.' },
            { path: '/banlist', label: 'BAN LIST', img: '/images/blazing.png', video: 'blazing.mp4', text: 'What is forbidden, limited and semi-limited right now.' },
        ],
    },
    {
        title: 'Trade and talk',
        pages: [
            { path: '/market-listings', label: 'MARKET LISTINGS', img: '/images/thunderbolt.png', video: 'thunderbolt.mp4', text: 'Card prices by set, and how they have moved.' },
            { path: '/community', label: 'COMMUNITY', img: '/images/bystialLubellion.png', video: 'bystialLubellion.mp4', text: 'Decks that other duelists have shared.' },
            { path: '/generaldiscussion', label: 'FORUMS', img: '/images/sanctifire.png', video: 'sanctifire.mp4', text: 'Talk strategy, matchups and side decks.' },
            { path: '/contact', label: 'CONTACT', img: '/images/aluber.png', video: 'aluber.mp4', text: 'Report a bug or suggest a feature.' },
        ],
    },
];
