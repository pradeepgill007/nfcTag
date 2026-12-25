import type { Metadata } from 'next';
import { Archivo, DM_Mono, Sora } from 'next/font/google';
import { Home } from './_home/home';
import './_home/home.css';

const archivo = Archivo({
  variable: '--font-archivo',
  subsets: ['latin'],
  axes: ['wdth'],
});

// Print on the card
const sora = Sora({
  variable: '--font-sora',
  subsets: ['latin'],
  weight: '700',
});

// Print on the receipt, far down the page
const dmMono = DM_Mono({
  variable: '--font-dm-mono',
  subsets: ['latin'],
  weight: '500',
  preload: false,
});

export const metadata: Metadata = {
  title: 'Tapcheers: Karten für Google-Bewertungen',
  description:
    'Ihre Kunden halten ihr Handy an die Karte auf Ihrer Theke und bewerten Sie bei Google. Ohne App.',
};

export default function HomePage() {
  return (
    <Home fonts={`${archivo.variable} ${sora.variable} ${dmMono.variable}`} />
  );
}
