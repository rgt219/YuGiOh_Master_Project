// Plain data only (no JSX), so the page component stays small and this can be read anywhere.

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

/**
 * The cards further down. `video` plays while the mouse is over the card.
 * Keep these clips small (640x640, H.264, under about 600 KB), or they won't be ready when someone hovers. To convert one:
 *   ffmpeg -i big.mp4 -an -vf "scale=640:640,fps=60" -c:v libx264 -preset veryslow -crf 25 -pix_fmt yuv420p -movflags +faststart small.mp4
 */
export const PAGE_GROUPS = [
    {
        title: 'Play',
        pages: [
            { path: '/deckbuilder', label: 'DECK BUILDER', img: '/images/pages/albaz.webp', video: '/videos/hover/albaz.mp4', text: 'Build a deck, check it against the rules, and import or export .ydk files.' },
            { path: '/meta-decks', label: 'META DECKS', img: '/images/pages/mirrorjade.webp', video: '/videos/hover/mirrorjade.mp4', text: 'Tournament decks for TCG, OCG, Master Duel and Genesys.' },
            { path: '/cardsearch', label: 'CARD SEARCH', img: '/images/pages/darkdragon.webp', video: '/videos/hover/darkdragon.mp4', text: 'Find any card by name, type, attribute or archetype.' },
            { path: '/banlist', label: 'BAN LIST', img: '/images/pages/blazing.webp', video: '/videos/hover/blazing.mp4', text: 'What is forbidden, limited and semi-limited right now.' },
        ],
    },
    {
        title: 'Trade and talk',
        pages: [
            { path: '/market-listings', label: 'MARKET LISTINGS', img: '/images/pages/thunderbolt.webp', video: '/videos/hover/thunderbolt.mp4', text: 'Card prices by set, and how they have moved.' },
            { path: '/community', label: 'COMMUNITY', img: '/images/pages/bystialLubellion.webp', video: '/videos/hover/bystialLubellion.mp4', text: 'Decks that other duelists have shared.' },
            { path: '/generaldiscussion', label: 'FORUMS', img: '/images/pages/sanctifire.webp', video: '/videos/hover/sanctifire.mp4', text: 'Talk strategy, matchups and side decks.' },
            { path: '/contact', label: 'CONTACT', img: '/images/pages/aluber.webp', video: '/videos/hover/aluber.mp4', text: 'Report a bug or suggest a feature.' },
        ],
    },
];
