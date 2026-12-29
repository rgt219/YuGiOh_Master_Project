import 'bootstrap/dist/css/bootstrap.min.css';
import '../App.css';
import '../styles.css';
import '../mdstyles.css';

import Providers from './providers/Providers';
import NavbarYGO from '../components/NavbarYGO';
import CyberFlickerCanvas from '../components/CyberFlickerCanvas';

export const metadata = {
  title: 'ErreGeTeYGO | Yu-Gi-Oh! Deck Builder Studio & Metagame Hub',
  description: 'Yu-Gi-Oh! deck builder, live format regulation telemetry, and community discussion hub.',
  // "Add to Home Screen": opens full screen like an app, with its own name and icon.
  manifest: '/manifest.json',
  icons: { icon: '/favicon.ico', apple: '/icons/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'ErreGeTe', statusBarStyle: 'black' },
};

// Keeps the browser's own bars dark. Newer iPhones ignore themeColor and use the page's background-color (mdstyles.css).
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#090a0f',
  colorScheme: 'dark',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="md-theme-bg text-white">
        <CyberFlickerCanvas />
        {/* ⚡ All pages (including /deckbuilder) MUST be inside <Providers> */}
        <Providers>
          <NavbarYGO />
          <main>
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}