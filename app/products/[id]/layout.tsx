import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SITE_URL, fetchProductForSeo, toPlainText } from '@/lib/product-seo'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const { product } = await fetchProductForSeo(id)

  if (!product) {
    return {
      title: 'Product Details | Gau Krishna (Ram Rasoi)',
      alternates: { canonical: `${SITE_URL}/products/${encodeURIComponent(id)}` },
    }
  }

  const slug = product.slug || product._id || id
  const canonicalUrl = `${SITE_URL}/products/${slug}`
  const minVariantPrice =
    Array.isArray(product.variants) && product.variants.length > 0
      ? Math.min(...product.variants.map((v: any) => Number(v?.price) || 0).filter((n: number) => n > 0))
      : null
  const offerPrice = minVariantPrice || Number(product.price) || undefined
  const pricePrefix = typeof offerPrice === 'number' ? `₹${offerPrice.toLocaleString()} — ` : ''
  const plainDesc =
    toPlainText(product.short_description) ||
    toPlainText(product.description) ||
    `Buy ${product.name} online from Gau Krishna (Ram Rasoi), Dhingsara.`
  const combinedDesc = `${pricePrefix}${plainDesc}`
  const description = combinedDesc.length > 155 ? `${combinedDesc.slice(0, 152)}...` : combinedDesc
  const primaryImage =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images[0]?.url || product.images[0]
      : `${SITE_URL}/images/a2-ghee.webp`

  return {
    title: `${product.name} | Buy Online - Gau Krishna`,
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
  const { product, notFoundConfirmed } = await fetchProductForSeo(id)

  if (notFoundConfirmed) {
    notFound()
  }

  if (!product) {
    return <>{children}</>
  }

  const slug = product.slug || product._id || id
  const productUrl = `${SITE_URL}/products/${slug}`
  const rawImages = Array.isArray(product.images)
    ? product.images.map((img: any) => img?.url || img).filter(Boolean)
    : []
  // Guarantee at least 1 valid image URL so Merchant Listing validation never fails
  const images = rawImages.length > 0 ? rawImages : [`${SITE_URL}/images/a2-ghee.webp`]

  const minVariantPrice =
    Array.isArray(product.variants) && product.variants.length > 0
      ? Math.min(...product.variants.map((v: any) => Number(v?.price) || 0).filter((n: number) => n > 0))
      : null
  const offerPrice = minVariantPrice || Number(product.price) || undefined
  const inStock = typeof product.stock === 'number' ? product.stock > 0 : true
  const shippingCost = typeof offerPrice === 'number' && offerPrice >= 500 ? 0 : 50
  const priceValidUntil = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    url: productUrl,
    sku: String(product.sku || product.slug || product._id || id),
    mpn: String(product.slug || product._id || id),
    description: toPlainText(product.short_description || product.description),
    image: images,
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
            priceValidUntil,
            itemCondition: 'https://schema.org/NewCondition',
            availability: inStock
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
            seller: {
              '@type': 'Organization',
              name: 'Shree Ram Rasoi Enterprises',
            },
            shippingDetails: {
              '@type': 'OfferShippingDetails',
              shippingRate: {
                '@type': 'MonetaryAmount',
                value: shippingCost,
                currency: 'INR',
              },
              shippingDestination: {
                '@type': 'DefinedRegion',
                addressCountry: 'IN',
              },
              deliveryTime: {
                '@type': 'ShippingDeliveryTime',
                handlingTime: {
                  '@type': 'QuantitativeValue',
                  minValue: 1,
                  maxValue: 2,
                  unitCode: 'DAY',
                },
                transitTime: {
                  '@type': 'QuantitativeValue',
                  minValue: 3,
                  maxValue: 5,
                  unitCode: 'DAY',
                },
              },
            },
            hasMerchantReturnPolicy: {
              '@type': 'MerchantReturnPolicy',
              applicableCountry: 'IN',
              returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
              merchantReturnDays: 7,
              returnMethod: 'https://schema.org/ReturnByMail',
              returnFees: 'https://schema.org/ReturnShippingFees',
              returnShippingFeesAmount: {
                '@type': 'MonetaryAmount',
                value: 50,
                currency: 'INR',
              },
              merchantReturnLink: `${SITE_URL}/refund-policy`,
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
