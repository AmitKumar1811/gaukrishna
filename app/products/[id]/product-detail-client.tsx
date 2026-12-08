'use client'
import { useState, useEffect, useRef } from 'react'
import { Footer } from '@/components/footer'
import { Product, mapApiProductToProduct } from '@/lib/products'
import { useCart } from '@/lib/cart-context'
import { Button } from '@/components/ui/button'
import { Check, ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { getProductBySlug } from '@/app/api/api-service'
import { triggerCashfreeOneClick } from '@/lib/cashfree-checkout'
import { OneClickBuyButton } from '@/components/product/one-click-buy-button'
import { DeliveryCheckCard } from '@/components/product/delivery-check-card'
import { toast } from 'sonner'

function normalizeRichHtml(html: string): string {
  return html
    .replace(/(&nbsp;|&#160;|&#x0*a0;|\u00a0)+/gi, ' ')
    .replace(/word-break\s*:\s*[^;"']+;?/gi, '')
}

interface ProductDetailClientProps {
  productId: string
  initialProduct?: Product | null
}

export function ProductDetailClient({ productId, initialProduct = null }: ProductDetailClientProps) {
  const router = useRouter()

  const [product, setProduct] = useState<Product | null>(initialProduct)
  const { items, addToCart, updateQuantity } = useCart()
  const [selectedVariant, setSelectedVariant] = useState<Product['variants'][number] | null>(
    initialProduct?.variants?.[0] ?? null
  )
  const [addedToCart, setAddedToCart] = useState(false)
  const [buyNowLoading, setBuyNowLoading] = useState(false)
  const [selectedQty, setSelectedQty] = useState(1)
  const [isLoading, setIsLoading] = useState(!initialProduct)
  const [isZoomed, setIsZoomed] = useState(false)
  const [zoomStyle, setZoomStyle] = useState<React.CSSProperties>({})
  const [activeSlide, setActiveSlide] = useState(0)
  const mobileSliderRef = useRef<HTMLDivElement>(null)

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - left) / width) * 100
    const y = ((e.clientY - top) / height) * 100
    setZoomStyle({ transformOrigin: `${x}% ${y}%` })
  }

  useEffect(() => {
    if (initialProduct) {
      setProduct(initialProduct)
      setSelectedVariant(initialProduct.variants[0] ?? null)
      setIsLoading(false)
      return
    }

    const loadProduct = async () => {
      setIsLoading(true)
      try {
        const response = await getProductBySlug(productId)
        const rawData = response.data?.data || response.data;
        if (!rawData || !rawData.name) {
          setProduct(null)
          setSelectedVariant(null)
          return
        }

        const data: Product = mapApiProductToProduct(rawData)

        setProduct(data)
        setSelectedVariant(data.variants[0] ?? null)
        setActiveSlide(0)
      } catch (error) {
        console.error(error)
        setProduct(null)
        setSelectedVariant(null)
      } finally {
        setIsLoading(false)
      }
    }

    loadProduct()
  }, [productId, initialProduct])

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <main className="flex-1">
          <div className="max-w-6xl mx-auto px-4 py-8 animate-pulse">
            {/* Breadcrumb Skeleton */}
            <div className="h-4 bg-gray-200 rounded w-1/4 mb-6"></div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
              {/* Image Skeleton */}
              <div className="flex flex-col gap-4">
                <div className="h-[500px] bg-gray-200 rounded-lg w-full"></div>
                <div className="flex gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="w-20 h-20 bg-gray-200 rounded-lg flex-shrink-0"></div>
                  ))}
                </div>
              </div>

              {/* Info Skeleton */}
              <div>
                {/* Title */}
                <div className="h-10 bg-gray-200 rounded w-3/4 mb-4"></div>
                {/* Rating */}
                <div className="h-4 bg-gray-200 rounded w-1/3 mb-8"></div>
                
                {/* Description */}
                <div className="space-y-3 mb-8">
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-4/5"></div>
                </div>

                {/* Price */}
                <div className="h-12 bg-gray-200 rounded w-1/3 mb-8"></div>

                {/* Buttons */}
                <div className="flex gap-4 mb-8">
                  <div className="h-12 bg-gray-200 rounded flex-1"></div>
                  <div className="h-12 bg-gray-200 rounded flex-1"></div>
                </div>

                {/* Benefits */}
                <div className="border-t border-gray-200 pt-6">
                  <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
                  <div className="space-y-3">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                    <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-primary mb-2">Product not found</h1>
            <p className="text-muted-foreground mb-6">The product you're looking for doesn't exist.</p>
            <Link href="/products">
              <Button>Back to Products</Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  const cartItem = product && selectedVariant ? items.find(item => item.productId === product.id && item.variantId === selectedVariant.id) : null;
  const cartQuantity = cartItem?.quantity || 0;
  const availableStock = selectedVariant && typeof selectedVariant.stock === 'number'
    ? selectedVariant.stock
    : product.stock;
  const isOutOfStock = typeof availableStock === 'number' && availableStock <= 0;
  const clampedLocalQty = typeof availableStock === 'number' && availableStock > 0
    ? Math.min(selectedQty, availableStock)
    : selectedQty;
  const displayQuantity = cartQuantity > 0 ? cartQuantity : Math.max(1, clampedLocalQty);

  const handleAddToCart = async () => {
    if (isOutOfStock) {
      toast.error('This product is currently out of stock')
      return
    }
    if (selectedVariant && product) {
      await addToCart({
        productId: product.id,
        variantId: selectedVariant.id,
        productName: product.name,
        size: selectedVariant.size,
        price: selectedVariant.price,
        quantity: displayQuantity,
        image: product.image || product.images?.[0],
      })
      setAddedToCart(true)
      setTimeout(() => setAddedToCart(false), 2000)
    }
  }

  const handleQuantityChange = async (newQty: number) => {
    if (!product || !selectedVariant) return
    if (newQty > displayQuantity && typeof availableStock === 'number' && newQty > availableStock) {
      toast.error(`Only ${availableStock} available in stock`)
      return
    }
    if (cartQuantity > 0) {
      await updateQuantity(product.id, selectedVariant.id, newQty)
    } else {
      setSelectedQty(Math.max(1, newQty))
    }
  }

  const handleBuyNow = async () => {
    if (isOutOfStock) {
      toast.error('This product is currently out of stock')
      return
    }
    if (selectedVariant && product) {
      const targetQuantity = typeof availableStock === 'number' ? Math.min(displayQuantity, availableStock) : displayQuantity
      const variantParam = selectedVariant.id && selectedVariant.id !== 'default'
        ? `&variantId=${encodeURIComponent(selectedVariant.id)}`
        : ''
      const fallbackUrl = `/checkout?type=buynow&productId=${product.id}&quantity=${targetQuantity}${variantParam}`

      setBuyNowLoading(true)
      try {
        await triggerCashfreeOneClick({
          productId: String(product.id),
          quantity: targetQuantity,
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
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <main className="flex-1 pb-24 sm:pb-0">
        <div className="max-w-6xl mx-auto px-4 py-4 sm:py-8">
          {/* Breadcrumb */}
          <div className="mb-4 sm:mb-6 flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm">
            <Link href="/" className="text-primary hover:underline">Home</Link>
            <span className="text-muted-foreground">/</span>
            <Link href="/products" className="text-primary hover:underline">Products</Link>
            <span className="text-muted-foreground">/</span>
            <span className="text-muted-foreground line-clamp-1">{product.name}</span>
          </div>
          {/* Product Gallery (Modern Touch Slider on Mobile + Zoomable Gallery on Desktop) */}
          {(() => {
            const galleryImages =
              product.images && product.images.length > 0
                ? product.images
                : [product.image || '/placeholder.svg']
            const currentDesktopImage = galleryImages[activeSlide] || product.image || '/placeholder.svg'

            const goToSlide = (idx: number) => {
              const clamped = Math.max(0, Math.min(idx, galleryImages.length - 1))
              setActiveSlide(clamped)
              const el = mobileSliderRef.current
              if (el) {
                el.scrollTo({ left: clamped * el.clientWidth, behavior: 'smooth' })
              }
            }

            const handleSliderScroll = () => {
              const el = mobileSliderRef.current
              if (!el || !el.clientWidth) return
              const nextIdx = Math.round(el.scrollLeft / el.clientWidth)
              if (nextIdx !== activeSlide && nextIdx >= 0 && nextIdx < galleryImages.length) {
                setActiveSlide(nextIdx)
              }
            }

            return (
              <div className="grid min-w-0 grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 mb-8 md:mb-12">
                {/* Mobile Touch Slider */}
                <div className="md:hidden min-w-0 flex flex-col gap-3">
                  <div className="relative w-full rounded-xl overflow-hidden bg-white border border-gray-100 shadow-sm">
                    <div
                      ref={mobileSliderRef}
                      onScroll={handleSliderScroll}
                      className="flex w-full overflow-x-auto snap-x snap-mandatory scroll-smooth hide-scrollbar"
                    >
                      {galleryImages.map((img, idx) => (
                        <div
                          key={idx}
                          className="w-full shrink-0 snap-center flex items-center justify-center bg-white h-[280px] sm:h-[340px]"
                        >
                          <img
                            src={img}
                            alt={`${product.name} ${idx + 1}`}
                            loading={idx === 0 ? 'eager' : 'lazy'}
                            fetchPriority={idx === 0 ? 'high' : 'auto'}
                            decoding="async"
                            onError={(e) => {
                              e.currentTarget.onerror = null
                              e.currentTarget.src = '/placeholder.svg'
                            }}
                            className="w-full h-full object-contain object-center"
                          />
                        </div>
                      ))}
                    </div>

                    {galleryImages.length > 1 && (
                      <>
                        <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-black/55 text-white text-[11px] font-medium backdrop-blur-sm">
                          {activeSlide + 1} / {galleryImages.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => goToSlide(activeSlide === 0 ? galleryImages.length - 1 : activeSlide - 1)}
                          className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/85 border border-gray-200 text-gray-800 shadow-sm hover:bg-white transition-colors"
                          aria-label="Previous image"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => goToSlide((activeSlide + 1) % galleryImages.length)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/85 border border-gray-200 text-gray-800 shadow-sm hover:bg-white transition-colors"
                          aria-label="Next image"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>

                  {galleryImages.length > 1 && (
                    <div className="flex items-center justify-center gap-1.5">
                      {galleryImages.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => goToSlide(idx)}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            activeSlide === idx
                              ? 'w-5 bg-[#1a5f48]'
                              : 'w-1.5 bg-gray-300 hover:bg-gray-400'
                          }`}
                          aria-label={`View image ${idx + 1}`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Desktop Gallery */}
                <div className="hidden md:flex min-w-0 flex-col items-center gap-4">
                  <div className="relative w-full flex justify-center">
                    <div
                      className="relative flex w-fit max-w-full items-center justify-center rounded-xl overflow-hidden cursor-crosshair bg-white border border-gray-100 shadow-sm"
                      onMouseEnter={() => setIsZoomed(true)}
                      onMouseLeave={() => {
                        setIsZoomed(false)
                        setZoomStyle({})
                      }}
                      onMouseMove={handleMouseMove}
                    >
                      <img
                        src={currentDesktopImage}
                        alt={product.name}
                        fetchPriority="high"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.onerror = null
                          e.currentTarget.src = '/placeholder.svg'
                        }}
                        className={`block w-auto max-w-full min-h-[360px] max-h-[540px] object-contain object-center transition-transform duration-100 ease-out pointer-events-none ${isZoomed ? 'scale-[2]' : 'scale-100'}`}
                        style={isZoomed ? zoomStyle : {}}
                      />
                    </div>
                    {galleryImages.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => goToSlide(activeSlide === 0 ? galleryImages.length - 1 : activeSlide - 1)}
                          className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 border border-gray-200 text-gray-800 shadow-sm hover:bg-white transition-colors"
                          aria-label="Previous image"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => goToSlide((activeSlide + 1) % galleryImages.length)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 border border-gray-200 text-gray-800 shadow-sm hover:bg-white transition-colors"
                          aria-label="Next image"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                  {galleryImages.length > 1 && (
                    <div className="flex w-full justify-start gap-3 overflow-x-auto pb-2 hide-scrollbar">
                      {galleryImages.map((img, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => goToSlide(idx)}
                          className={`w-20 h-20 flex-shrink-0 bg-white border-2 rounded-lg overflow-hidden transition-colors ${activeSlide === idx ? 'border-primary' : 'border-gray-200 hover:border-primary/50'}`}
                        >
                          <img
                            src={img}
                            alt={`${product.name} ${idx + 1}`}
                            loading={idx === 0 ? 'eager' : 'lazy'}
                            fetchPriority={idx === 0 ? 'high' : 'auto'}
                            decoding="async"
                            onError={(e) => {
                              e.currentTarget.onerror = null
                              e.currentTarget.src = '/placeholder.svg'
                            }}
                            className="w-full h-full object-contain object-center"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Product Info */}
                <div className="min-w-0 overflow-hidden">
                  <div className="flex items-start justify-between mb-2 sm:mb-4">
                    <div>
                      <h1 className="text-xl sm:text-3xl font-bold text-primary mb-1.5 sm:mb-2 break-normal [overflow-wrap:break-word] leading-snug">{product.name}</h1>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base text-muted-foreground mb-4 sm:mb-6 whitespace-normal break-normal [overflow-wrap:break-word] leading-relaxed">{normalizeRichHtml(product.description || '')}</p>

              {/* Variants */}
              {product.variants.length > 1 && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-foreground mb-3">
                    Select Size
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {product.variants.map((variant) => (
                      <button
                        key={variant.id}
                        onClick={() => setSelectedVariant(variant)}
                        className={`p-3 border-2 rounded-lg transition-colors text-sm font-medium ${selectedVariant?.id === variant.id
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border bg-background text-foreground hover:border-primary/50'
                          }`}
                      >
                        <div className="font-semibold">{variant.size}</div>
                        <div className="text-xs mt-1">₹{variant.price.toLocaleString()}</div>
                        {variant.originalPrice > variant.price && (
                          <div className="text-xs text-secondary line-through">
                            ₹{variant.originalPrice.toLocaleString()}
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Pricing */}
              {selectedVariant && (
                <div className="mb-6">
                  {product.variants.length <= 1 && (
                    <div className="text-sm font-semibold text-muted-foreground mb-2 bg-muted/50 w-fit px-3 py-1 rounded-md">
                      Size: {selectedVariant.size}
                    </div>
                  )}
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-3xl font-bold text-primary">
                      ₹{(selectedVariant.price * displayQuantity).toLocaleString()}
                    </span>
                    {selectedVariant.originalPrice > selectedVariant.price && (
                      <span className="text-lg text-muted-foreground line-through">
                        ₹{(selectedVariant.originalPrice * displayQuantity).toLocaleString()}
                      </span>
                    )}
                  </div>
                  {selectedVariant.originalPrice > selectedVariant.price && (
                    <div className="text-sm text-secondary font-medium">
                      Save ₹
                      {(
                        (selectedVariant.originalPrice - selectedVariant.price) *
                        displayQuantity
                      ).toLocaleString()}
                    </div>
                  )}
                  {isOutOfStock ? (
                    <div className="mt-2 inline-block text-xs font-bold text-red-700 bg-red-50 border border-red-200 px-2.5 py-1 rounded">
                      Out of Stock
                    </div>
                  ) : typeof availableStock === 'number' && availableStock <= 5 ? (
                    <div className="mt-2 inline-block text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded">
                      Only {availableStock} left in stock
                    </div>
                  ) : null}
                </div>
              )}

              {/* Action Buttons: Qty + Add to Cart, then Full-Width BUY NOW with GPay/PhonePe/Paytm */}
              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-between border border-gray-300 rounded-full px-3 h-12 min-w-[118px] bg-white shrink-0">
                    <button
                      type="button"
                      onClick={() => handleQuantityChange(displayQuantity - 1)}
                      disabled={isOutOfStock || (cartQuantity === 0 && displayQuantity <= 1)}
                      aria-label="Decrease quantity"
                      className="p-1 hover:bg-gray-100 rounded-full transition-colors text-gray-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="font-bold text-gray-900 text-sm sm:text-base px-2 text-center">
                      {displayQuantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQuantityChange(displayQuantity + 1)}
                      disabled={
                        isOutOfStock ||
                        (typeof availableStock === 'number' && displayQuantity >= availableStock)
                      }
                      aria-label="Increase quantity"
                      className="p-1 hover:bg-gray-100 rounded-full transition-colors text-gray-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Plus size={16} />
                    </button>
                  </div>

                  <Button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={isOutOfStock}
                    size="lg"
                    className="flex-1 bg-[#1a5f48] text-white hover:bg-[#144a38] font-bold h-12 min-h-[48px] py-3 text-sm tracking-wider uppercase rounded-full transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isOutOfStock ? (
                      'Out of Stock'
                    ) : addedToCart || cartQuantity > 0 ? (
                      <span className="flex items-center gap-2">
                        <Check size={18} />
                        {addedToCart ? 'Added to Cart' : `In Cart (${cartQuantity}) • Add More`}
                      </span>
                    ) : (
                      'Add to Cart'
                    )}
                  </Button>
                </div>

                <OneClickBuyButton
                  onClick={handleBuyNow}
                  disabled={isOutOfStock}
                  loading={buyNowLoading}
                  label="BUY NOW"
                  loadingLabel="OPENING CHECKOUT..."
                />
              </div>

              {/* Delivery Check & Trust Highlights */}
              <div className="mb-6">
                <DeliveryCheckCard orderAmount={(selectedVariant?.price || product.variants?.[0]?.price || 0) * displayQuantity} />
              </div>

              {/* Benefits and Ingredients Summary */}
              {(product.benefitsHtml || (product.benefits && product.benefits.length > 0)) && (
                <div className="border-t border-border pt-6">
                  <h3 className="font-semibold text-foreground mb-3">Key Benefits</h3>
                  {product.benefitsHtml ? (
                    <div 
                      className="max-w-full overflow-hidden whitespace-normal break-normal [word-break:normal] [overflow-wrap:break-word] text-sm text-muted-foreground leading-relaxed space-y-2 [&_*]:max-w-full [&_*]:whitespace-normal [&_*]:![word-break:normal] [&_*]:[overflow-wrap:break-word] [&>ul]:space-y-2 [&>ul>li]:flex [&>ul>li]:items-start [&>ul>li]:gap-2 [&>ul>li]:before:content-['✓'] [&>ul>li]:before:text-primary [&>ul>li]:before:font-bold [&>ul>li]:before:shrink-0"
                      dangerouslySetInnerHTML={{ __html: normalizeRichHtml(product.benefitsHtml) }}
                    />
                  ) : (
                    <ul className="space-y-2">
                      {product.benefits.slice(0, 4).map((benefit, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <Check size={16} className="text-primary mt-0.5 flex-shrink-0" />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              
              {product.ingredientsHtml && (
                <div className="border-t border-border pt-6 mt-6">
                  <h3 className="font-semibold text-foreground mb-3">Ingredients</h3>
                  <div 
                    className="max-w-full overflow-hidden whitespace-normal break-normal [word-break:normal] [overflow-wrap:break-word] text-sm text-muted-foreground leading-relaxed space-y-2 [&_*]:max-w-full [&_*]:whitespace-normal [&_*]:![word-break:normal] [&_*]:[overflow-wrap:break-word] [&>ul]:list-disc [&>ul]:pl-4"
                    dangerouslySetInnerHTML={{ __html: normalizeRichHtml(product.ingredientsHtml) }}
                  />
                </div>
              )}

              {product.slug.toLowerCase().includes('chyawanprash') && (
                <div className="border-t border-border pt-6 mt-6">
                  <h3 className="font-semibold text-foreground mb-3">Complete Chyawanprash Key Ingredients</h3>
                  <div className="overflow-x-auto rounded-lg border border-gray-200">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-[#f6f9f7] text-[#1a5f48]">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Herb / Ingredient</th>
                          <th className="px-3 py-2 font-semibold">Sanskrit Name</th>
                          <th className="px-3 py-2 font-semibold">Ayurvedic Role</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-muted-foreground">
                        <tr><td className="px-3 py-2 font-medium text-gray-900">Fresh Forest Amla</td><td className="px-3 py-2">Amalaki</td><td className="px-3 py-2">Natural Vitamin C, daily immunity &amp; rejuvenation</td></tr>
                        <tr><td className="px-3 py-2 font-medium text-gray-900">A2 Desi Cow Ghee</td><td className="px-3 py-2">Goghrita</td><td className="px-3 py-2">Bilona medium for nutrient absorption &amp; gut health</td></tr>
                        <tr><td className="px-3 py-2 font-medium text-gray-900">Kashmiri Kesar</td><td className="px-3 py-2">Kumkuma</td><td className="px-3 py-2">Vitality, warmth, stamina &amp; complexion support</td></tr>
                        <tr><td className="px-3 py-2 font-medium text-gray-900">Ashwagandha &amp; Shatavari</td><td className="px-3 py-2">Rasayana Herbs</td><td className="px-3 py-2">Strength, stress balance &amp; seasonal resilience</td></tr>
                        <tr><td className="px-3 py-2 font-medium text-gray-900">Giloy, Pippali &amp; Tulsi</td><td className="px-3 py-2">Guduchi / Pippali</td><td className="px-3 py-2">Respiratory &amp; digestive wellness (40+ herb blend)</td></tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
            )
          })()}

          {/* Full Description */}
          <div className="border-t border-border pt-6 sm:pt-8">
            <h2 className="text-xl sm:text-2xl font-bold text-primary mb-3 sm:mb-4">About This Product</h2>
            <div 
               className="max-w-full overflow-hidden whitespace-normal break-normal [word-break:normal] [overflow-wrap:break-word] text-sm sm:text-base text-muted-foreground leading-relaxed mb-6 sm:mb-8 space-y-4 [&_*]:max-w-full [&_*]:whitespace-normal [&_*]:![word-break:normal] [&_*]:[overflow-wrap:break-word] [&>p]:mb-4 [&>ul]:list-disc [&>ul]:pl-5 [&>ul>li]:mb-1"
               dangerouslySetInnerHTML={{ __html: normalizeRichHtml(product.fullDescription) }} 
            />

            <div>
              {/* All Benefits */}
              {(product.benefitsHtml || (product.benefits && product.benefits.length > 0)) && (
                <div className="min-w-0 overflow-hidden">
                  <h3 className="font-semibold text-foreground mb-4">Complete Benefits</h3>
                  {product.benefitsHtml ? (
                    <div 
                      className="max-w-full overflow-hidden whitespace-normal break-normal [word-break:normal] [overflow-wrap:break-word] text-sm text-muted-foreground leading-relaxed space-y-2 [&_*]:max-w-full [&_*]:whitespace-normal [&_*]:![word-break:normal] [&_*]:[overflow-wrap:break-word] [&>ul]:space-y-2 [&>ul>li]:flex [&>ul>li]:items-start [&>ul>li]:gap-2 [&>ul>li]:before:content-['✓'] [&>ul>li]:before:text-primary [&>ul>li]:before:font-bold [&>ul>li]:before:shrink-0"
                      dangerouslySetInnerHTML={{ __html: normalizeRichHtml(product.benefitsHtml) }}
                    />
                  ) : (
                    <ul className="space-y-2">
                      {product.benefits.map((benefit, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <Check size={16} className="text-primary mt-0.5 flex-shrink-0" />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
