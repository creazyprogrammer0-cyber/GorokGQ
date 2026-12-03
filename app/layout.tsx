import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'GorokZQ — Software Engineered for Measurable ROI',
  description:
    'Principal-led software engineering studio delivering custom web platforms, legacy system modernization, and AI workflow automation on fixed-fee milestones with 100% IP ownership.',
  openGraph: {
    title: 'GorokZQ — Software Engineered for Measurable ROI',
    description:
      'Principal-led software engineering studio delivering custom web platforms, legacy system modernization, and AI workflow automation on fixed-fee milestones with 100% IP ownership.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GorokZQ — Software Engineered for Measurable ROI',
    description:
      'Principal-led software engineering studio delivering custom web platforms, legacy system modernization, and AI workflow automation on fixed-fee milestones with 100% IP ownership.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`scroll-smooth ${plusJakartaSans.variable} ${jetBrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="selection:bg-forest-soft selection:text-forest bg-alabaster text-obsidian antialiased"
      >
        {children}
      </body>
    </html>
  );
}
