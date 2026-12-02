import type { Metadata } from 'next'
import { AnimatedHero } from '@/components/homepage/animated-hero'
import { Categories } from '@/components/categories'
import { StatsSection } from '@/components/homepage/stats-section'
import { CertificationsBanner } from '@/components/homepage/certifications-banner'
import { SeoFaqSection } from '@/components/homepage/seo-faq-section'
import { InstaReelsSection } from '@/components/homepage/insta-reels-section'
import { Footer } from '@/components/footer'

export const metadata: Metadata = {
  alternates: {
    canonical: '/',
  },
}

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.gaukrishna.in').replace(/\/$/, '')

const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Store',
  '@id': `${SITE_URL}/#store`,
  name: 'Gau Krishna (Ram Rasoi)',
  legalName: 'Shree Ram Rasoi Enterprises',
  alternateName: ['Gaukrishna', 'Ram Rasoi', 'Shree Ram Rasoi', 'Ram Rasoi Chyawanprash', 'Shree Ram Rasoi Enterprises'],
  url: SITE_URL,
  logo: `${SITE_URL}/logo1.png`,
  image: `${SITE_URL}/images/a2-ghee.webp`,
  telephone: '+91-9306411311',
  email: 'sramrasoienterprises@gmail.com',
  description:
    'Manufacturer & direct-from-farm store for Ram Rasoi Kesar Yukt Chyawanprash, A2 Gir Cow Bilona Ghee, Virgin Coconut Oil, Wood Pressed Groundnut Oil, and Panchgavya Dhoop Batti.',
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

export default function Page() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <main className="flex-1 pb-24 sm:pb-0">
        <AnimatedHero />
        <Categories />
        <StatsSection />
        <CertificationsBanner />
        <SeoFaqSection />
        <InstaReelsSection />
      </main>
      <Footer />
    </div>
  )
}
