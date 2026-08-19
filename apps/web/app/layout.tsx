import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'DairyPulse synthetic operations demo',
  description: 'Private synthetic-data operations scenario interface.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
