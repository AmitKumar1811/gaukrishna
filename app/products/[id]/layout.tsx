import { cache, type ReactNode } from 'react'
import type { Metadata } from 'next'

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.gaukrishna.in').replace(/\/$/, '')
const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'https://backend-gau.onrender.com/api/v1').replace(/\/$/, '')

const isObjectId = (value: string) => /^[0-9a-fA-F]{24}$/.test(value)

function toPlainText(html: unknown): string {
  if (typeof html !== 'string') return ''
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;|&#x0*a0;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

const fetchProductForSeo = cache(async (idOrSlug: string): Promise<any | null> => {
  try {
    const endpoint = isObjectId(idOrSlug)
      ? `${API_URL}/products/id/${encodeURIComponent(idOrSlug)}`
      : `${API_URL}/products/${encodeURIComponent(idOrSlug)}`

    const res = await fetch(endpoint, { next: { revalidate: 300 } })
    if (res.ok) {
      const json = await res.json()
      const item = json?.data?.data || json?.data || json
      if (item && item.name) return item
    }

    if (res.status === 404) {
      const listRes = await fetch(`${API_URL}/products?limit=200`, { next: { revalidate: 300 } })
      if (listRes.ok) {
        const listJson = await listRes.json()
        const rows = Array.isArray(listJson?.data) ? listJson.data : []
        return rows.find((p: any) => p.slug === idOrSlug || p._id === idOrSlug || p.id === idOrSlug) || null
      }
    }
    return null
  } catch {
    return null
  }
})

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const product = await fetchProductForSeo(id)

  if (!product) {
    return {
      title: 'Product Details | Gau Krishna (Ram Rasoi)',
      alternates: { canonical: `${SITE_URL}/products/${encodeURIComponent(id)}` },
    }
  }

  const slug = product.slug || product._id || id
  const canonicalUrl = `${SITE_URL}/products/${slug}`
  const plainDesc =
    toPlainText(product.short_description) ||
    toPlainText(product.description) ||
    `Buy ${product.name} online from Gau Krishna (Ram Rasoi), Dhingsara.`
  const description = plainDesc.length > 158 ? `${plainDesc.slice(0, 155)}...` : plainDesc
  const primaryImage =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images[0]?.url || product.images[0]
      : `${SITE_URL}/images/a2-ghee.webp`

  return {
    title: `${product.name} | Gau Krishna (Ram Rasoi)`,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${product.name} | Gau Krishna`,
      description,
      url: canonicalUrl,
      type: 'website',
      images: primaryImage ? [{ url: primaryImage, alt: product.name }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.name} | Gau Krishna`,
      description,
      images: primaryImage ? [primaryImage] : undefined,
    },
  }
}

export default async function ProductDetailLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const product = await fetchProductForSeo(id)

  if (!product) {
    return <>{children}</>
  }

  const slug = product.slug || product._id || id
  const productUrl = `${SITE_URL}/products/${slug}`
  const images = Array.isArray(product.images)
    ? product.images.map((img: any) => img?.url || img).filter(Boolean)
    : []
  const minVariantPrice =
    Array.isArray(product.variants) && product.variants.length > 0
      ? Math.min(...product.variants.map((v: any) => Number(v?.price) || 0).filter((n: number) => n > 0))
      : null
  const offerPrice = minVariantPrice || Number(product.price) || undefined
  const inStock = typeof product.stock === 'number' ? product.stock > 0 : true

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    url: productUrl,
    description: toPlainText(product.short_description || product.description),
    ...(images.length > 0 ? { image: images } : {}),
    brand: {
      '@type': 'Brand',
      name: 'Gau Krishna (Ram Rasoi)',
    },
    ...(offerPrice
      ? {
          offers: {
            '@type': 'Offer',
            url: productUrl,
            priceCurrency: 'INR',
            price: offerPrice,
            availability: inStock
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
            seller: {
              '@type': 'Organization',
              name: 'Shree Ram Rasoi Enterprises',
            },
          },
        }
      : {}),
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Products',
        item: `${SITE_URL}/products`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.name,
        item: productUrl,
      },
    ],
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {children}
    </>
  )
}
