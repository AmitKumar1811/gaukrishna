/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
        ],
      },
    ]
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'gaukrishna.in',
          },
        ],
        destination: 'https://www.gaukrishna.in/:path*',
        permanent: true,
      },
      // Legacy WordPress/WooCommerce redirects (prevent 404s & recover rankings)
      {
        source: '/product/chyawanprash',
        destination: '/products/shahi-desi-chyawanprash-1kg',
        permanent: true,
      },
      {
        source: '/product/chyawanprash/:path*',
        destination: '/products/shahi-desi-chyawanprash-1kg',
        permanent: true,
      },
      {
        source: '/product/panchagavya-sugandh-dhoop-batti-100-sticks',
        destination: '/products/ayurvedic-guggal-and-loban-dhoop-cones',
        permanent: true,
      },
      {
        source: '/product/panchagavya-sugandh-dhoop-batti-100-sticks/:path*',
        destination: '/products/ayurvedic-guggal-and-loban-dhoop-cones',
        permanent: true,
      },
      {
        source: '/product/:slug*',
        destination: '/products/:slug*',
        permanent: true,
      },
      {
        source: '/product-category/:category*',
        destination: '/products?category=:category*',
        permanent: true,
      },
      {
        source: '/shop',
        destination: '/products',
        permanent: true,
      },
      {
        source: '/shop/:path*',
        destination: '/products',
        permanent: true,
      },
      {
        source: '/tag/a2ghee',
        destination: '/products?category=ghee',
        permanent: true,
      },
      {
        source: '/tag/a2ghee/:path*',
        destination: '/products?category=ghee',
        permanent: true,
      },
      {
        source: '/tag/:path*',
        destination: '/blogs',
        permanent: true,
      },
      {
        source: '/terms-of-service',
        destination: '/terms',
        permanent: true,
      },
      {
        source: '/terms-and-conditions',
        destination: '/terms',
        permanent: true,
      },
      {
        source: '/my-account',
        destination: '/profile',
        permanent: true,
      },
      {
        source: '/my-account/:path*',
        destination: '/profile',
        permanent: true,
      },
      {
        source: '/my-account-3/:path*',
        destination: '/login',
        permanent: true,
      },
    ]
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
      },
    ],
  },
}

export default nextConfig
