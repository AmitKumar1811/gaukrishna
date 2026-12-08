import React from "react"
import type { Metadata } from 'next'
import Script from 'next/script'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { CartProvider } from '@/lib/cart-context'
import StoreProvider from './StoreProvider'
import { ClientLayout } from './client-layout'
import { Analytics } from "@vercel/analytics/next"

const _geist = Geist({ subsets: ['latin'] })
const _geistMono = Geist_Mono({ subsets: ['latin'] })

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.gaukrishna.in').replace(/\/$/, '')

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: 'Gau Krishna',
  legalName: 'Shree Ram Rasoi Enterprises',
  alternateName: ['Ram Rasoi', 'Shree Ram Rasoi', 'Ram Rasoi Chyawanprash', 'Gaukrishna', 'Shree Ram Rasoi Enterprises'],
  url: SITE_URL,
  logo: `${SITE_URL}/logo1.png`,
  email: 'sramrasoienterprises@gmail.com',
  telephone: '+91-9306411311',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Main Bus Stand, Dhingsara',
    addressLocality: 'Fatehabad',
    addressRegion: 'Haryana',
    postalCode: '125053',
    addressCountry: 'IN',
  },
  sameAs: [
    'https://www.facebook.com/ram.rasoi.2025',
    'https://www.instagram.com/ram_rasoi_chywanprash/',
    'https://www.facebook.com/rajpalsuthar.dhingsara',
  ],
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Gau Krishna (Ram Rasoi) - A2 Bilona Ghee & Kesar Chyawanprash',
  description:
    'Buy pure A2 Gir Cow Bilona Ghee, Ram Rasoi Kesar Yukt Chyawanprash (कृष्णा च्यवनप्राश), Virgin Coconut Oil, Wood Pressed Groundnut Oil & Panchgavya Dhoop Batti.',
  keywords: [
    'gau krishna',
    'gaukrishna',
    'gau krishna chyawanprash',
    'ram rasoi chyawanprash',
    'krishna chyawanprash',
    'kesar yukt chyawanprash',
    'कृष्णा च्यवनप्राश',
    'a2 cow ghee benefits',
    'a2 gir cow ghee',
    'gaukrish ghee',
    'virgin coconut oil for face',
    'wood pressed groundnut oil',
    'panchgavya dhoop batti',
  ],
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: 'Gau Krishna (Ram Rasoi) - Pure A2 Ghee, Chyawanprash & Wood-Pressed Oils',
    description:
      'Authentic Swadeshi products from Dhingsara: A2 Bilona Cow Ghee, Ram Rasoi Kesar Yukt Chyawanprash, Virgin Coconut Oil, Wood Pressed Groundnut Oil & Panchgavya Dhoop Batti.',
    type: 'website',
    locale: 'en_IN',
    siteName: 'Gau Krishna',
    images: [{ url: '/images/a2-ghee.webp', alt: 'Gau Krishna A2 Desi Cow Ghee & Ram Rasoi Products' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Gau Krishna (Ram Rasoi) - A2 Ghee & Kesar Yukt Chyawanprash',
    description:
      'Pure A2 Gir Cow Ghee, Ram Rasoi Chyawanprash, Virgin Coconut Oil & Wood Pressed Groundnut Oil from Dhingsara, Haryana.',
    images: ['/images/a2-ghee.webp'],
  },
  generator: 'v0.app',
  icons: {
    icon: '/favicon.jpg',
    apple: '/favicon.jpg',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <StoreProvider>
          <CartProvider>
            <ClientLayout>{children}</ClientLayout>
          </CartProvider>
        </StoreProvider>
        <Script src="https://sdk.cashfree.com/js/v3/cashfree.js" strategy="afterInteractive" />
        <Analytics />
      </body>
    </html>
  )
}
