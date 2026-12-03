import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

export const metadata = {
  title: { default: 'Quartal — Qurban Digital', template: '%s · Quartal' },
  description: 'Real-time qurban tracking for Masjid Al-Mustadam, plus year-round halal slaughter monitoring: compliance scores, inspector checklists and public batch verification.',
};

export const viewport = {
  themeColor: '#0E5E4A',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
