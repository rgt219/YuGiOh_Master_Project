/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // The home page's small clips and pictures: browsers may keep them for a week instead of asking every visit.
  async headers() {
    return ['/videos/hover/:file*', '/images/pages/:file*'].map((source) => ({
      source,
      headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }],
    }));
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'tcgplayer-cdn.tcgplayer.com',
      },
      {
        protocol: 'https',
        hostname: 'ms.yugipedia.com',
      },
      {
        protocol: 'https',
        hostname: 'static.wikia.nocookie.net',
      },
      {
        protocol: 'https',
        hostname: 'ygoprodeck.com',
      },
      {
        protocol: 'https',
        hostname: 'www.yugioh-card.com',
      },
      {
        protocol: 'https',
        hostname: 'cdn.ygorganization.com',
      },
    ],
  },
}

module.exports = nextConfig