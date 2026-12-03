import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.gaukrishna.in').replace(/\/$/, '')
const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'https://backend-gau.onrender.com/api/v1').replace(/\/$/, '')

function escapeXml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export async function GET() {
  const staticPaths = [
    { path: '/', priority: '1.0', changefreq: 'daily' },
    { path: '/products', priority: '0.9', changefreq: 'daily' },
    { path: '/story', priority: '0.8', changefreq: 'monthly' },
    { path: '/partner', priority: '0.7', changefreq: 'monthly' },
    { path: '/blogs', priority: '0.9', changefreq: 'daily' },
    { path: '/contact', priority: '0.7', changefreq: 'monthly' },
    { path: '/privacy-policy', priority: '0.4', changefreq: 'yearly' },
    { path: '/shipping-policy', priority: '0.4', changefreq: 'yearly' },
    { path: '/refund-policy', priority: '0.4', changefreq: 'yearly' },
    { path: '/terms', priority: '0.4', changefreq: 'yearly' },
  ]

  let productEntries: { path: string; lastmod?: string }[] = []
  let categoryEntries: { path: string; lastmod?: string }[] = []
  let blogEntries: { path: string; lastmod?: string }[] = []

  try {
    const [prodRes, catRes, blogRes] = await Promise.all([
      fetch(`${API_URL}/products?limit=1000`, { next: { revalidate: 3600 } }),
      fetch(`${API_URL}/categories`, { next: { revalidate: 3600 } }),
      fetch(`${API_URL}/blogs?limit=500`, { next: { revalidate: 3600 } }),
    ])

    let activeCategoryIds = new Set<string>()
    let activeCategoryNames = new Set<string>()

    if (prodRes.ok) {
      const prodJson = await prodRes.json()
      const products = Array.isArray(prodJson?.data) ? prodJson.data : []
      productEntries = products
        .filter((p: any) => p?.slug || p?._id)
        .map((p: any) => {
          const catId = typeof p.categoryId === 'object' ? (p.categoryId?._id || p.categoryId?.id) : p.categoryId
          const catName = typeof p.category === 'object' ? p.category?.name : (p.category || p.categoryId?.name)
          if (catId) activeCategoryIds.add(String(catId))
          if (catName) activeCategoryNames.add(String(catName).toLowerCase())
          return {
            path: `/products/${p.slug || p._id}`,
            lastmod: p.updatedAt || p.createdAt,
          }
        })
    }

    if (catRes.ok) {
      const catJson = await catRes.json()
      const categories = Array.isArray(catJson) ? catJson : (Array.isArray(catJson?.data) ? catJson.data : [])
      // Only include category pages that actually have products (prevents Soft 404s)
      categoryEntries = categories
        .filter((c: any) => {
          const id = String(c?._id || c?.id || '')
          const slug = String(c?.slug || c?.name || '').toLowerCase()
          const name = String(c?.name || '').toLowerCase()
          return activeCategoryIds.has(id) || activeCategoryNames.has(name) || activeCategoryNames.has(slug)
        })
        .map((c: any) => ({
          path: `/products?category=${encodeURIComponent(String(c.slug || c.name || '').toLowerCase())}`,
          lastmod: c.updatedAt || c.createdAt,
        }))
    }

    if (blogRes.ok) {
      const blogJson = await blogRes.json()
      const blogs = Array.isArray(blogJson?.data) ? blogJson.data : []
      blogEntries = blogs
        .filter((b: any) => b?.slug || b?._id)
        .map((b: any) => ({
          path: `/blogs/${b.slug || b._id}`,
          lastmod: b.updatedAt || b.createdAt,
        }))
    }
  } catch {
    // Fallback to static URLs if upstream API is unavailable
  }

  const urls = [
    ...staticPaths.map(
      (item) => `  <url>
    <loc>${escapeXml(`${SITE_URL}${item.path}`)}</loc>
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>
  </url>`
    ),
    ...categoryEntries.map(
      (item) => `  <url>
    <loc>${escapeXml(`${SITE_URL}${item.path}`)}</loc>${
      item.lastmod ? `\n    <lastmod>${new Date(item.lastmod).toISOString()}</lastmod>` : ''
    }
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>`
    ),
    ...productEntries.map(
      (item) => `  <url>
    <loc>${escapeXml(`${SITE_URL}${item.path}`)}</loc>${
      item.lastmod ? `\n    <lastmod>${new Date(item.lastmod).toISOString()}</lastmod>` : ''
    }
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`
    ),
    ...blogEntries.map(
      (item) => `  <url>
    <loc>${escapeXml(`${SITE_URL}${item.path}`)}</loc>${
      item.lastmod ? `\n    <lastmod>${new Date(item.lastmod).toISOString()}</lastmod>` : ''
    }
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`
    ),
  ].join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
