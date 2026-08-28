import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Bonanza Restaurant — Order Online',
    template: '%s · Bonanza Restaurant',
  },
  description:
    'Order Bengali, Asian, African, Thai and Chinese food from Bonanza Restaurant. Delivery across the UAE, prices in AED.',
  applicationName: 'Bonanza Restaurant',
  formatDetection: { telephone: true },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#ea580c',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
