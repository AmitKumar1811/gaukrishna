'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { LayoutGrid, Star, TrendingUp, Zap, Minus, Plus } from 'lucide-react'
import { useCart } from '@/lib/cart-context'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { iconMap } from '@/lib/fallback-data'
import { triggerCashfreeOneClick } from '@/lib/cashfree-checkout'

export type CategoryItem = {
  icon: typeof LayoutGrid
  image?: string
  name: string
  id?: string
  href?: string
}

export type DisplayProduct = {
  id: string | number
  slug: string
  name: string
  image: string
  price: number
  originalPrice: number
  rating: number
  reviews: number
  discount: string
  label?: string
  badgeType?: string
  bestSeller?: boolean
  weight?: string
  stock?: number
  saveAmount: number
}

export const ALL_CATEGORY: CategoryItem = { icon: LayoutGrid, name: 'All', href: '/products' }

function toTitleCase(value: string) {
  const cleaned = value.trim().replace(/\s+/g, ' ')
  if (!cleaned) return cleaned
  return cleaned
    .toLowerCase()
    .replace(/(^|[\s-_])([a-z])/g, (_, prefix: string, char: string) => `${prefix}${char.toUpperCase()}`)
}

export function mapApiCategoryToCategoryItem(cat: any): CategoryItem | null {
  const slug = (cat?.slug || cat?.name || '').toString().toLowerCase().trim()
  if (!slug) return null
  const icon = iconMap[slug] ?? LayoutGrid
  const rawImage = cat?.image || cat?.img || cat?.icon
  const image = typeof rawImage === 'string' && rawImage.trim() ? rawImage.trim() : undefined
  return {
    icon,
    image,
    name: toTitleCase(cat?.name || slug),
    id: cat?._id || cat?.id,
  }
}

export function mapApiProductToDisplayProduct(item: any): DisplayProduct {
  const price = Number(item?.price) || 0
  const originalPrice = Number(item?.mrp || item?.price) || price
  const discountPercent = originalPrice > 0 ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0
  const bestSeller = !!item?.is_best_seller

  return {
    id: item?.id || item?._id,
    slug: item?.slug || item?.id || item?._id,
    name: item?.name,
    image:
      Array.isArray(item?.images) && item.images.length > 0
        ? item.images[0].url || item.images[0]
        : '/images/image.webp',
    price,
    originalPrice,
    rating: item?.rating || 0,
    reviews: item?.review_count || 0,
    discount: discountPercent > 0 ? `${discountPercent}% OFF` : '',
    label: bestSeller ? 'Top Rated Choice' : '',
    badgeType: bestSeller ? 'trending' : 'bolt',
    bestSeller,
    weight: item?.weight
      ? (/[a-zA-Z]$/.test(String(item.weight).trim()) ? String(item.weight).trim() : `${String(item.weight).trim()}g`)
      : undefined,
    stock: typeof item?.stock === 'number' ? item.stock : undefined,
    saveAmount: Math.max(0, originalPrice - price),
  }
}

function CategoriesSkeleton({
  count,
  circleClassName,
  labelClassName,
  itemClassName,
}: {
  count: number
  circleClassName: string
  labelClassName: string
  itemClassName: string
}) {
  return Array.from({ length: count }).map((_, idx) => (
    <div key={idx} className={itemClassName}>
      <div className={circleClassName} />
      <div className={labelClassName} />
    </div>
  ))
}

function CategoryButton({
  category,
  isActive,
  onClick,
  circleClassName,
  iconClassName,
  imageClassName,
  labelClassName,
  wrapperClassName,
}: {
  category: CategoryItem
  isActive: boolean
  onClick: () => void
  circleClassName: string
  iconClassName: string
  imageClassName: string
  labelClassName: (isActive: boolean) => string
  wrapperClassName: string
}) {
  const [imgError, setImgError] = useState(false)
  const Icon = category.icon
  const showImage = Boolean(category.image) && !imgError

  return (
    <button onClick={onClick} className={wrapperClassName} type="button">
      <div className={circleClassName}>
        {showImage ? (
          <img
            key={category.image}
            src={category.image}
            alt={category.name}
            onError={() => setImgError(true)}
            className={imageClassName}
          />
        ) : (
          <Icon strokeWidth={1.5} className={iconClassName} />
        )}
      </div>
      <span className={labelClassName(isActive)}>{category.name}</span>
    </button>
  )
}

function CategoriesRow({
  categories,
  activeCategory,
  onSelect,
  loading,
  variant,
}: {
  categories: CategoryItem[]
  activeCategory: string
  onSelect: (category: CategoryItem) => void
  loading: boolean
  variant: 'mobile' | 'desktop'
}) {
  const isMobile = variant === 'mobile'

  const containerClassName = isMobile
    ? 'flex md:hidden overflow-x-auto hide-scrollbar snap-x snap-mandatory gap-4 px-2 pb-4'
    : 'hidden md:flex flex-wrap justify-center items-center gap-10'

  const skeletonCount = isMobile ? 6 : 8
  const circleClassName = isMobile
    ? 'h-14 w-14 rounded-full border-2 border-[#1a5f48]/30 bg-white'
    : 'h-16 w-16 rounded-full border-2 border-[#1a5f48]/30 bg-white'
  const skeletonLabelClassName = isMobile ? 'h-3 w-12 rounded bg-[#1a5f48]/20' : 'h-3 w-16 rounded bg-[#1a5f48]/20'
  const skeletonItemClassName = isMobile
    ? 'flex flex-col items-center gap-2 min-w-[72px] snap-start animate-pulse'
    : 'flex flex-col items-center gap-2 animate-pulse'

  const wrapperClassName = isMobile
    ? 'group flex flex-col items-center gap-2 min-w-[72px] snap-start'
    : 'group flex flex-col items-center gap-2'

  const circleBase = isMobile ? 'h-14 w-14' : 'h-16 w-16'
  const iconClassName = isMobile ? 'h-6 w-6' : 'h-7 w-7'
  const imageClassName = isMobile ? 'h-8 w-8 object-contain' : 'h-9 w-9 object-contain'
  const circleClassNameFor = (isActive: boolean, hasImage: boolean) =>
    `${circleBase} flex items-center justify-center rounded-full border-2 overflow-hidden transition-all duration-300 ${
      isActive
        ? hasImage
          ? 'bg-[#e8f3ee] border-[#1a5f48] text-[#1a5f48]'
          : 'bg-[#1a5f48] border-[#1a5f48] text-white'
        : `bg-white border-[#1a5f48] text-[#1a5f48]${isMobile ? '' : ' hover:bg-[#e8f3ee]'}`
    }`

  const labelClassName = (isActive: boolean) =>
    `${isMobile ? 'text-xs' : 'text-sm'} font-semibold tracking-wide${isMobile ? ' whitespace-nowrap' : ''} ${isActive ? 'text-[#1a5f48]' : 'text-gray-600'
    }`

  return (
    <div className={containerClassName}>
      {loading ? (
        <CategoriesSkeleton
          count={skeletonCount}
          circleClassName={circleClassName}
          labelClassName={skeletonLabelClassName}
          itemClassName={skeletonItemClassName}
        />
      ) : (
        categories.map((category) => {
          const isActive = activeCategory === category.name
          return (
            <CategoryButton
              key={category.name}
              category={category}
              isActive={isActive}
              onClick={() => onSelect(category)}
              wrapperClassName={wrapperClassName}
              circleClassName={circleClassNameFor(isActive, Boolean(category.image))}
              iconClassName={iconClassName}
              imageClassName={imageClassName}
              labelClassName={labelClassName}
            />
          )
        })
      )}
    </div>
  )
}

function ProductSkeleton({ count }: { count: number }) {
  return Array.from({ length: count }).map((_, idx) => (
    <div
      key={idx}
      className="w-full bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm overflow-hidden animate-pulse"
    >
      <div className="aspect-square bg-gray-100" />
      <div className="p-2.5 sm:p-4 space-y-2.5">
        <div className="h-3 sm:h-4 w-16 sm:w-24 bg-gray-200 rounded" />
        <div className="h-4 sm:h-5 w-full bg-gray-200 rounded" />
        <div className="h-4 sm:h-5 w-2/3 bg-gray-200 rounded" />
        <div className="h-7 sm:h-8 w-full bg-gray-200 rounded" />
      </div>
    </div>
  ))
}

function ProductTile({ product }: { product: DisplayProduct }) {
  const { items, addToCart, updateQuantity } = useCart()
  const router = useRouter()

  const [buyNowLoading, setBuyNowLoading] = useState(false)
  const isOutOfStock = typeof product.stock === 'number' && product.stock <= 0
  const cartItem = items.find(item => item.productId === String(product.id))
  const cartQuantity = cartItem?.quantity || 0

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isOutOfStock) {
      toast.error('This product is currently out of stock')
      return
    }
    await addToCart({
      productId: String(product.id),
      variantId: cartItem?.variantId || 'default',
      productName: product.name,
      size: product.weight || 'Standard',
      price: product.price,
      quantity: 1
    })
  }

  const handleUpdate = async (e: React.MouseEvent, newQuantity: number) => {
    e.preventDefault()
    e.stopPropagation()
    if (newQuantity > cartQuantity && typeof product.stock === 'number' && newQuantity > product.stock) {
      toast.error(`Only ${product.stock} available in stock`)
      return
    }
    if (cartItem) {
      await updateQuantity(cartItem.productId, cartItem.variantId, newQuantity)
    }
  }

  const handleBuyNow = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isOutOfStock) {
      toast.error('This product is currently out of stock')
      return
    }
    const maxQty = typeof product.stock === 'number' ? Math.min(Math.max(1, cartQuantity), product.stock) : Math.max(1, cartQuantity)
    const fallbackUrl = `/checkout?type=buynow&productId=${product.id}&quantity=${maxQty}`

    setBuyNowLoading(true)
    try {
      await triggerCashfreeOneClick({
        productId: String(product.id),
        quantity: maxQty,
        isBuyNow: true,
        onSuccessRedirect: (url) => router.push(url),
        onFallbackToCheckout: () => router.push(fallbackUrl),
      })
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Unable to start 1-click checkout')
    } finally {
      setBuyNowLoading(false)
    }
  }

  return (
    <div className="w-full min-w-0 group relative bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col">
      {product.discount && (
        <div className="absolute top-0 left-0 z-10">
          <div className="bg-[#1a5f48] text-white text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-1 sm:py-1.5 rounded-br-xl">
            {product.discount}
          </div>
        </div>
      )}

      {isOutOfStock && (
        <div className="absolute top-2 left-2 z-20">
          <div className="bg-red-600 text-white text-[9px] sm:text-[10px] font-bold px-2 py-0.5 sm:py-1 rounded-full shadow-sm">
            Out of Stock
          </div>
        </div>
      )}

      {product.bestSeller && (
        <div className="absolute top-0 right-0 z-10">
          <div className="bg-[#1a5f48] text-white text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-1 rounded-bl-xl flex items-center gap-1">
            <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 fill-current" />
            <span className="hidden sm:inline">Best Seller</span>
          </div>
        </div>
      )}

      <Link href={`/products/${product.slug}`} className="relative aspect-square w-full bg-white overflow-hidden block">
        <Image
          src={product.image}
          alt={product.name}
          sizes="(max-width: 640px) 48vw, (min-width: 1024px) 280px, 33vw"
          fill
          className="object-contain object-center p-2 sm:p-3 transition-transform duration-500 group-hover:scale-105"
        />
      </Link>

      <div className="p-2.5 sm:p-4 pt-1 flex flex-col gap-2 sm:gap-3 flex-1">
        {product.label && (
          <div className="flex items-center justify-between">
            <div
              className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded text-[9px] sm:text-[10px] font-bold ${product.badgeType === 'trending' ? 'bg-[#e7f5ef] text-[#1a5f48]' : 'bg-[#fff4e5] text-[#b96b00]'
                }`}
            >
              {product.badgeType === 'trending' ? <TrendingUp className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> : <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3 fill-current" />}
              {product.label}
            </div>
          </div>
        )}

        <Link href={`/products/${product.slug}`}>
          <h3 className="font-serif text-[13px] sm:text-[15px] leading-[1.45] sm:leading-[1.6] font-bold text-gray-900 line-clamp-2 min-h-[38px] sm:min-h-[48px] hover:underline">{product.name}</h3>
        </Link>

        <div className="flex flex-col gap-2 mt-auto pt-1 sm:pt-2">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-sm sm:text-lg font-bold text-gray-900">₹{product.price.toLocaleString()}</span>
            {product.originalPrice > product.price && (
              <span className="text-[11px] sm:text-xs text-gray-400 line-through">₹{product.originalPrice.toLocaleString()}</span>
            )}
          </div>
          <div className="flex gap-1.5 sm:gap-2 w-full">
            {cartQuantity > 0 ? (
              <div className="flex-1 flex items-center justify-between border border-[#1a5f48] rounded-md px-1 h-8 bg-white" onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
                <button onClick={(e) => handleUpdate(e, cartQuantity - 1)} className="p-0.5 hover:bg-[#f0f0f0] rounded-sm transition-colors text-[#1a5f48]">
                  <Minus size={13} />
                </button>
                <span className="font-bold text-[#1a5f48] text-xs sm:text-[13px] text-center">{cartQuantity}</span>
                <button
                  onClick={(e) => handleUpdate(e, cartQuantity + 1)}
                  disabled={typeof product.stock === 'number' && cartQuantity >= product.stock}
                  className="p-0.5 hover:bg-[#f0f0f0] rounded-sm transition-colors text-[#1a5f48] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Plus size={13} />
                </button>
              </div>
            ) : (
              <Button
                variant="outline"
                onClick={handleAdd}
                disabled={isOutOfStock}
                className="border-[#1a5f48] text-[#1a5f48] hover:bg-[#1a5f48] hover:text-white font-bold h-8 px-1.5 sm:px-2 text-[10px] sm:text-xs tracking-wider uppercase rounded-md transition-colors flex-1 disabled:opacity-50"
              >
                {isOutOfStock ? 'OUT' : 'ADD'}
              </Button>
            )}
            <Button
              onClick={handleBuyNow}
              disabled={isOutOfStock || buyNowLoading}
              className="bg-[#1a5f48] text-white hover:bg-[#154d3b] font-bold h-8 px-1.5 sm:px-2 text-[10px] sm:text-xs tracking-wider uppercase rounded-md transition-colors flex-1 disabled:opacity-50"
            >
              {buyNowLoading ? 'PAYING...' : 'BUY NOW'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export function CategoriesView({
  categories,
  activeCategory,
  isCategoriesLoading,
  products,
  isProductsLoading,
  onSelectCategory,
}: {
  categories: CategoryItem[]
  activeCategory: string
  isCategoriesLoading: boolean
  products: DisplayProduct[]
  isProductsLoading: boolean
  onSelectCategory: (category: CategoryItem) => void
}) {
  return (
    <section className="py-8 bg-[#f8faf7] min-h-screen">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <CategoriesRow
            variant="mobile"
            categories={categories}
            activeCategory={activeCategory}
            onSelect={onSelectCategory}
            loading={isCategoriesLoading}
          />
          <CategoriesRow
            variant="desktop"
            categories={categories}
            activeCategory={activeCategory}
            onSelect={onSelectCategory}
            loading={isCategoriesLoading}
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6">
          {isProductsLoading ? (
            <ProductSkeleton count={6} />
          ) : (
            products.map((product) => <ProductTile key={product.id} product={product} />)
          )}
        </div>

        <div className="mt-10 flex justify-center">
          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-white text-[#1a5f48] font-bold border border-[#1a5f48] rounded-full hover:bg-[#1a5f48] hover:text-white transition-all shadow-sm text-sm"
          >
            View All Products  →
          </Link>
        </div>
      </div>
    </section>
  )
}
