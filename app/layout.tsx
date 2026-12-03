import type { Metadata } from 'next';
import './globals.css';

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
    <html lang="en" suppressHydrationWarning className="scroll-smooth">
      <body
        suppressHydrationWarning
        className="selection:bg-forest-soft selection:text-forest bg-alabaster text-obsidian antialiased"
      >
        {children}
      </body>
    </html>
  );
}
