import { notFound } from 'next/navigation'
import { fetchProductForSeo } from '@/lib/product-seo'
import { mapApiProductToProduct } from '@/lib/products'
import { ProductDetailClient } from './product-detail-client'

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { product, notFoundConfirmed } = await fetchProductForSeo(id)

  if (notFoundConfirmed) {
    notFound()
  }

  const initialProduct = product ? mapApiProductToProduct(product) : null

  return <ProductDetailClient productId={id} initialProduct={initialProduct} />
}
