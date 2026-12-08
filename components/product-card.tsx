'use client'

import { Minus, Plus } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { toast } from 'sonner'
import { Product } from '@/lib/products'
import { useCart } from '@/lib/cart-context'

interface ProductCardProps {
  product: Product
}

export function ProductCard({ product }: ProductCardProps) {
  const { items, addToCart, updateQuantity } = useCart()
  const minPrice = Math.min(...product.variants.map((v) => v.price))
  const maxOriginal = Math.max(...product.variants.map((v) => v.originalPrice))
  const discountPercent = Math.max(
    0,
    Math.round(((maxOriginal - minPrice) / maxOriginal) * 100)
  )

  const defaultVariant = product.variants.find(v => v.price === minPrice) || product.variants[0]
  const availableStock = typeof defaultVariant?.stock === 'number' ? defaultVariant.stock : product.stock
  const isOutOfStock = typeof availableStock === 'number' && availableStock <= 0
  const cartItem = items.find(item => item.productId === product.id && item.variantId === defaultVariant.id)
  const quantity = cartItem?.quantity || 0

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isOutOfStock) {
      toast.error('This product is currently out of stock')
      return
    }
    await addToCart({
      productId: product.id,
      variantId: defaultVariant.id,
      productName: product.name,
      size: defaultVariant.size,
      price: defaultVariant.price,
      quantity: 1,
      image: product.image,
    })
  }

  const handleUpdate = async (e: React.MouseEvent, newQuantity: number) => {
    e.preventDefault()
    e.stopPropagation()
    if (newQuantity > quantity && typeof availableStock === 'number' && newQuantity > availableStock) {
      toast.error(`Only ${availableStock} available in stock`)
      return
    }
    await updateQuantity(product.id, defaultVariant.id, newQuantity)
  }

  return (
    <div className="group flex flex-col rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm sm:shadow-[0_10px_25px_rgba(0,0,0,0.05)] hover:-translate-y-1 transition-transform duration-300">
      <Link href={`/products/${product.slug}`} className="relative overflow-hidden bg-white aspect-square block">
        <Image
          src={product.image || '/placeholder.svg'}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 48vw, (min-width: 1024px) 280px, 33vw"
          className="object-contain object-center p-2 sm:p-3 group-hover:scale-105 transition-transform duration-300"
          priority={false}
        />

        {/* Badges */}
        <div className="absolute top-2 left-2 sm:top-3 sm:left-3 space-y-1.5 flex flex-col">
          {discountPercent > 0 && (
            <div className="bg-[#1a5f48] text-white px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-[11px] font-bold shadow-sm">
              {discountPercent}% OFF
            </div>
          )}
          {product.tags.includes('Best Seller') && (
            <div className="bg-[#1a5f48] text-white px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-[11px] font-bold shadow-sm flex items-center gap-1">
              Best Seller
            </div>
          )}
          {isOutOfStock && (
            <div className="bg-red-600 text-white px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-[11px] font-bold shadow-sm">
              Out of Stock
            </div>
          )}
        </div>
      </Link>

      {/* Content */}
      <div className="p-2.5 sm:p-4 flex flex-col flex-1 space-y-2 sm:space-y-3">
        {/* Title */}
        <Link href={`/products/${product.slug}`} className="block">
          <h3 className="font-serif text-[13px] sm:text-base md:text-lg leading-[1.4] sm:leading-[1.45] font-bold text-[#1a5f48] line-clamp-2 min-h-[37px] sm:min-h-[3.25rem] group-hover:text-[#154d3b] transition-colors">
            {product.name}
          </h3>
        </Link>

        {/* Price and Add to Cart (Pushed to bottom) */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mt-auto pt-1 sm:pt-2">
          <div className="flex flex-col">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-sm sm:text-lg font-bold text-[#1a5f48]">₹{minPrice.toLocaleString()}</span>
              {maxOriginal > minPrice && (
                <span className="text-[11px] sm:text-xs text-gray-400 line-through">₹{maxOriginal.toLocaleString()}</span>
              )}
            </div>
            <span className="hidden sm:block text-[11px] text-gray-500">Best price with coupon</span>
          </div>
          {quantity > 0 ? (
            <div className="flex items-center justify-between sm:justify-center gap-2 sm:gap-3 bg-white rounded-lg px-2 py-1 sm:py-1.5 border-2 border-[#1a5f48] w-full sm:w-auto">
              <button onClick={(e) => handleUpdate(e, quantity - 1)} className="p-0.5 sm:p-1 hover:bg-[#f0f0f0] rounded-md transition-colors text-[#1a5f48]">
                <Minus size={14} className="sm:w-4 sm:h-4" />
              </button>
              <span className="font-bold text-[#1a5f48] text-xs sm:text-sm min-w-[1rem] text-center">{quantity}</span>
              <button
                onClick={(e) => handleUpdate(e, quantity + 1)}
                disabled={typeof availableStock === 'number' && quantity >= availableStock}
                className="p-0.5 sm:p-1 hover:bg-[#f0f0f0] rounded-md transition-colors text-[#1a5f48] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Plus size={14} className="sm:w-4 sm:h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={handleAdd}
              disabled={isOutOfStock}
              className="w-full sm:w-auto px-3 sm:px-5 py-1.5 sm:py-2 border-2 border-[#1a5f48] text-[#1a5f48] font-bold rounded-lg hover:bg-[#1a5f48] hover:text-white transition-colors text-xs sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-[#1a5f48]"
            >
              {isOutOfStock ? 'OUT OF STOCK' : 'ADD'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

