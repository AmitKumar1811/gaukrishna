/** @type {import('next').NextConfig} */
const nextConfig = {
  // Trigger rebuild to clear stale cache
  typescript: {
    ignoreBuildErrors: true,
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
        source: '/product/chyawanprash/',
        destination: '/products/shahi-desi-chyawanprash-1kg',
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
        source: '/my-account',
        destination: '/profile',
        permanent: true,
      },
      {
        source: '/my-account/:path*',
        destination: '/profile',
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
