import { cache } from 'react'

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.gaukrishna.in').replace(/\/$/, '')
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'https://backend-gau.onrender.com/api/v1').replace(/\/$/, '')

const isObjectId = (value: string) => /^[0-9a-fA-F]{24}$/.test(value)

export function toPlainText(html: unknown): string {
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

export const fetchProductForSeo = cache(async (idOrSlug: string): Promise<{ product: any | null; notFoundConfirmed: boolean }> => {
  try {
    const endpoint = isObjectId(idOrSlug)
      ? `${API_URL}/products/id/${encodeURIComponent(idOrSlug)}`
      : `${API_URL}/products/${encodeURIComponent(idOrSlug)}`

    const res = await fetch(endpoint, { next: { revalidate: 300 } })
    if (res.ok) {
      const json = await res.json()
      const item = json?.data?.data || json?.data || json
      if (item && item.name) {
        return { product: item, notFoundConfirmed: false }
      }
    }

    if (res.status === 404) {
      const listRes = await fetch(`${API_URL}/products?limit=500`, { next: { revalidate: 300 } })
      if (listRes.ok) {
        const listJson = await listRes.json()
        const rows = Array.isArray(listJson?.data) ? listJson.data : []
        const found = rows.find((p: any) => p.slug === idOrSlug || p._id === idOrSlug || p.id === idOrSlug) || null
        // Only treat as confirmed 404 when the catalog fetch clearly succeeded with products
        return { product: found, notFoundConfirmed: rows.length > 0 && !found }
      }
    }

    return { product: null, notFoundConfirmed: false }
  } catch {
    return { product: null, notFoundConfirmed: false }
  }
})
