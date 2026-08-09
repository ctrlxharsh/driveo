import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { CompareProvider } from '@/context/CompareContext';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import CompareDrawer from '@/components/inventory/CompareDrawer';
import AuthModal from '@/components/auth/AuthModal';

export const metadata: Metadata = {
  title: 'cardealer.com | Global Unified Automotive Marketplace',
  description: 'A normalized, multi-market vehicle platform and AI agent repository for luxury, performance, EV, and commercial fleet acquisition.',
  icons: {
    icon: [
      { url: '/favicon.png', type: 'image/png' },
      { url: '/favicon.ico' },
    ],
    apple: '/favicon.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[#f8fafc] text-[#0f172a] antialiased">
        <div
          dangerouslySetInnerHTML={{
            __html: `<!--
THESIS: A precision luxury automotive trading pavilion where human drivers and autonomous agents inspect 3,301 master trims and acquire vehicles with zero-friction 1-Click speed, in a crisp, high-craft light luxury studio environment.
OWN-WORLD: Crisp studio light (#f8fafc, #ffffff), silver hairline borders (#e2e8f0), electric cobalt (#2563eb), deep slate typography (#0f172a), tabular JetBrains Mono telemetry figures.
STORY: The visitor steps into an executive multi-market automotive showroom, explores live vehicle trims by lifestyle or engineering criteria, compares side-by-side matrices, and triggers instant atomic purchases with digital title certification.
FIRST VIEWPORT: An authoritative automotive pavilion with live catalog telemetry, parametric preset tuning pills, verified brand lineage cards, and high-precision vehicle cards.
FORM: Luxury automotive trading pavilion and autonomous procurement floor; candidate 4; seed key dd0d38cc.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, and DESIGN.md
-->`,
          }}
        />
        <AuthProvider>
          <CompareProvider>
            <Navbar />
            <main className="flex-1 w-full">{children}</main>
            <CompareDrawer />
            <AuthModal />
            <Footer />
          </CompareProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
