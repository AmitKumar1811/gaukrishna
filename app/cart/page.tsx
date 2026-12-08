'use client'

import { useEffect, useRef, useState } from 'react'
import { Footer } from '@/components/footer'
import { useCart } from '@/lib/cart-context'
import { Button } from '@/components/ui/button'
import { Trash2, ArrowRight, AlertTriangle, Minus, Plus, ShieldCheck, ShoppingBag, Tag, Truck, Check } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { validateCoupon } from '@/app/api/api-service'
import { clearStoredCoupon, getStoredCoupon, storeCoupon, type AppliedCoupon } from '@/lib/coupon-storage'
import { hasValidToken } from '@/lib/cashfree-checkout'
import { OrderSummaryItemRow } from '@/components/order-summary-item'

export default function CartPage() {
  const router = useRouter()
  const { items, isLoaded, stockStatus, hasStockIssues, removeFromCart, updateQuantity, totalPrice, clearCart, syncCart } = useCart()
  const [authChecked, setAuthChecked] = useState(false)
  const [checkingStock, setCheckingStock] = useState(false)
  const [stockErrorBanner, setStockErrorBanner] = useState('')
  const initialStockToastShownRef = useRef(false)
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null)
  const [couponError, setCouponError] = useState('')
  const [couponLoading, setCouponLoading] = useState(false)

  useEffect(() => {
    if (!hasValidToken()) {
      clearStoredCoupon()
      router.replace('/login?redirect=%2Fcart')
      return
    }
    setAuthChecked(true)
    const stored = getStoredCoupon()
    if (stored) {
      setAppliedCoupon(stored)
      setCouponCode(stored.code)
    }
  }, [router])

  useEffect(() => {
    if (!authChecked || !isLoaded) return
    if (items.length === 0) {
      setStockErrorBanner('')
      return
    }

    let cancelled = false
    const checkCartStock = async () => {
      setCheckingStock(true)
      const silent = initialStockToastShownRef.current
      const res = await syncCart({ silent })
      if (cancelled) return
      if (!res.ok) {
        initialStockToastShownRef.current = true
        setStockErrorBanner(res.message || 'Some items in your cart are out of stock or exceed available quantity.')
      } else {
        setStockErrorBanner('')
      }
      setCheckingStock(false)
    }

    checkCartStock()
    return () => {
      cancelled = true
    }
  }, [authChecked, isLoaded, items, syncCart])

  useEffect(() => {
    if (!authChecked) return
    const stored = getStoredCoupon()
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    if (!stored || !totalPrice || !token || token === 'null' || token === 'undefined') return
    validateCoupon({ code: stored.code, subtotal: totalPrice })
      .then((result) => {
        const applied: AppliedCoupon = {
          code: result.code,
          discount: result.discount,
          shippingFee: result.shippingFee,
          total: result.total,
          message: result.message,
        }
        setAppliedCoupon(applied)
        storeCoupon(applied)
        setCouponError('')
      })
      .catch((error: any) => {
        setAppliedCoupon(null)
        clearStoredCoupon()
        setCouponError(error.response?.data?.message || 'Coupon is no longer valid')
      })
  }, [totalPrice])

  const handleApplyCoupon = async () => {
    setCouponError('')
    if (!couponCode.trim()) {
      setCouponError('Enter a coupon code')
      return
    }
    if (!totalPrice || totalPrice <= 0) {
      setCouponError('Add items to apply a coupon')
      return
    }
    const token = localStorage.getItem('token')
    if (!token || token === 'null' || token === 'undefined') {
      setCouponError('Please login to apply a coupon')
      return
    }
    setCouponLoading(true)
    try {
      const result = await validateCoupon({ code: couponCode.trim(), subtotal: totalPrice })
      const applied: AppliedCoupon = {
        code: result.code,
        discount: result.discount,
        shippingFee: result.shippingFee,
        total: result.total,
        message: result.message,
      }
      setAppliedCoupon(applied)
      storeCoupon(applied)
    } catch (error: any) {
      setAppliedCoupon(null)
      clearStoredCoupon()
      setCouponError(error.response?.data?.message || 'Invalid coupon')
    } finally {
      setCouponLoading(false)
    }
  }

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null)
    setCouponCode('')
    setCouponError('')
    clearStoredCoupon()
  }

  const handleClearCart = () => {
    handleRemoveCoupon()
    setStockErrorBanner('')
    clearCart()
  }

  const shippingFee = appliedCoupon ? appliedCoupon.shippingFee : (totalPrice < 500 ? 50 : 0)
  const discount = appliedCoupon?.discount || 0
  const payableTotal = appliedCoupon ? appliedCoupon.total : totalPrice + shippingFee

  if (!authChecked || !isLoaded) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center py-12 text-muted-foreground">
            {!authChecked ? 'Redirecting to login...' : 'Loading your cart...'}
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f7faf8]">
        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-md bg-white border border-gray-200/80 rounded-3xl p-8 sm:p-10 text-center shadow-xs space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#e9f5ef] text-[#1a5f48] flex items-center justify-center mx-auto">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-serif font-bold text-[#143d2e]">Your cart is empty</h1>
            <p className="text-sm text-muted-foreground">
              Explore our pure Bilona A2 ghee, Chyawanprash &amp; cold-pressed oils to get started.
            </p>
            <Link href="/products" className="block pt-2">
              <Button className="w-full rounded-full bg-[#1a5f48] hover:bg-[#144a38] text-white h-11 font-bold">
                Explore Products
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  const freeShippingTarget = 500
  const remainingForFreeShipping = Math.max(0, freeShippingTarget - totalPrice)
  const shippingProgress = Math.min(100, Math.round((totalPrice / freeShippingTarget) * 100))
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <div className="min-h-screen flex flex-col bg-[#f7faf8]">
      <main className="flex-1 pb-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
          {/* Breadcrumb + Stepper Header */}
          <div className="mb-6 sm:mb-8">
            <div className="mb-3 flex items-center gap-2 text-xs sm:text-sm">
              <Link href="/" className="text-[#1a5f48] hover:underline font-medium">Home</Link>
              <span className="text-gray-400">/</span>
              <Link href="/products" className="text-[#1a5f48] hover:underline font-medium">Products</Link>
              <span className="text-gray-400">/</span>
              <span className="text-muted-foreground">Cart</span>
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#143d2e] tracking-tight">
                  Shopping Cart
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  {totalCount} {totalCount === 1 ? 'item' : 'items'} in your basket
                </p>
              </div>

              <div className="inline-flex items-center gap-2 sm:gap-3 bg-white border border-gray-200/80 rounded-full px-3.5 py-2 shadow-xs w-fit">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1a5f48]">
                  <span className="w-5 h-5 rounded-full bg-[#1a5f48] text-white flex items-center justify-center text-[10px]">
                    1
                  </span>
                  Cart
                </span>
                <span className="w-4 h-px bg-gray-300" />
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-400">
                  <span className="w-5 h-5 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center text-[10px]">
                    2
                  </span>
                  Address &amp; Pay
                </span>
                <span className="w-4 h-px bg-gray-300" />
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-400">
                  <span className="w-5 h-5 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center text-[10px]">
                    3
                  </span>
                  Done
                </span>
              </div>
            </div>
          </div>

          {(stockErrorBanner || hasStockIssues) && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Stock issue detected</p>
                <p>{stockErrorBanner || 'One or more items in your cart are out of stock or exceed available stock. Please update or remove them before checking out.'}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left Column: Shipping Progress + Cart Items */}
            <div className="lg:col-span-7 space-y-5">
              {/* Free Shipping Progress Strip */}
              <div className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs">
                <div className="flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold">
                  <span className="inline-flex items-center gap-2 text-[#143d2e]">
                    <span className="w-7 h-7 rounded-lg bg-[#e9f5ef] text-[#1a5f48] flex items-center justify-center shrink-0">
                      {remainingForFreeShipping === 0 ? <Check className="w-4 h-4" /> : <Truck className="w-4 h-4" />}
                    </span>
                    {remainingForFreeShipping === 0
                      ? 'You unlocked FREE Express Shipping on this order!'
                      : `Add ₹${remainingForFreeShipping.toLocaleString()} more for FREE Shipping`}
                  </span>
                  <span className="text-xs font-bold text-[#1a5f48] shrink-0">{shippingProgress}%</span>
                </div>
                <div className="mt-2.5 h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#1a5f48] transition-all duration-300"
                    style={{ width: `${shippingProgress}%` }}
                  />
                </div>
              </div>

              {/* Items List */}
              <div className="bg-white border border-gray-200/80 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3.5">
                  <h2 className="text-base sm:text-lg font-bold text-gray-900">Your Items</h2>
                  <button
                    type="button"
                    onClick={handleClearCart}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear Cart
                  </button>
                </div>

                <div className="divide-y divide-gray-100">
                  {items.map((item) => {
                    const itemStock = stockStatus[item.productId]
                    const itemOutOfStock = itemStock && (itemStock.inStock === false || itemStock.isActive === false || itemStock.availableStock < item.quantity)
                    const totalQtyForProduct = items
                      .filter((i) => i.productId === item.productId)
                      .reduce((sum, i) => sum + i.quantity, 0)
                    const canIncrement = !itemStock || typeof itemStock.availableStock !== 'number' || totalQtyForProduct < itemStock.availableStock

                    return (
                      <div
                        key={`${item.productId}-${item.variantId}`}
                        className={`py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                          itemOutOfStock ? 'bg-red-50/40 -mx-3 px-3 rounded-xl' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3.5 sm:gap-4 flex-1 min-w-0">
                          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl border border-gray-200/80 bg-[#f7faf8] shrink-0 overflow-hidden">
                            <img
                              src={item.image || '/placeholder.svg'}
                              alt={item.productName}
                              onError={(e) => {
                                e.currentTarget.onerror = null
                                e.currentTarget.src = '/placeholder.svg'
                              }}
                              className="w-full h-full object-contain p-1.5"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-bold text-sm sm:text-base text-gray-900 leading-snug">
                                {item.productName}
                              </h3>
                              {itemOutOfStock && (
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                                  {itemStock.isActive === false
                                    ? 'Unavailable'
                                    : itemStock.availableStock <= 0
                                      ? 'Out of Stock'
                                      : `Only ${itemStock.availableStock} left`}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2.5 mt-1.5">
                              <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-[11px] font-semibold">
                                {item.size}
                              </span>
                              <span className="text-xs font-semibold text-gray-500">
                                ₹{item.price.toLocaleString()} each
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4">
                          {/* Pill Qty Stepper */}
                          <div className="inline-flex items-center border border-gray-200 rounded-full px-1.5 py-1 bg-gray-50/70">
                            <button
                              type="button"
                              onClick={() => void updateQuantity(item.productId, item.variantId, item.quantity - 1)}
                              aria-label="Decrease quantity"
                              className="w-7 h-7 rounded-full hover:bg-white text-gray-700 flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center text-xs sm:text-sm font-bold text-gray-900">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                if (!canIncrement) {
                                  toast.error(`Only ${itemStock?.availableStock ?? 0} available in stock`)
                                  return
                                }
                                void updateQuantity(item.productId, item.variantId, item.quantity + 1)
                              }}
                              disabled={!canIncrement}
                              aria-label="Increase quantity"
                              className="w-7 h-7 rounded-full hover:bg-white text-gray-700 flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="font-extrabold text-sm sm:text-base text-[#143d2e] min-w-[72px] text-right">
                              ₹{(item.price * item.quantity).toLocaleString()}
                            </span>
                            <button
                              type="button"
                              onClick={() => void removeFromCart(item.productId, item.variantId)}
                              className="p-2 rounded-full text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Remove from cart"
                              aria-label="Remove item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Sticky Order Summary */}
            <div className="lg:col-span-5">
              <div className="sticky top-24 bg-white border border-gray-200/80 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                  <h2 className="text-lg font-bold text-gray-900">Order Summary</h2>
                  <span className="text-xs font-semibold text-muted-foreground">
                    {totalCount} {totalCount === 1 ? 'item' : 'items'}
                  </span>
                </div>

                {/* Items List with Thumbnails */}
                <div className="space-y-3 max-h-60 overflow-y-auto pr-1 border-b border-gray-100 pb-4">
                  {items.map((item) => (
                    <OrderSummaryItemRow
                      key={`${item.productId}-${item.variantId}`}
                      productName={item.productName}
                      size={item.size}
                      price={item.price}
                      quantity={item.quantity}
                      image={item.image}
                    />
                  ))}
                </div>

                {/* Coupon */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-[#1a5f48]" />
                    Promo Coupon
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="Enter coupon code"
                      className="flex-1 min-w-0 border border-gray-200 rounded-xl px-3.5 py-2 text-sm uppercase bg-gray-50/60 focus:bg-white focus:outline-none focus:border-[#1a5f48]"
                      disabled={Boolean(appliedCoupon)}
                    />
                    {appliedCoupon ? (
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="px-3.5 py-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 text-xs font-bold cursor-pointer"
                      >
                        Remove
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        disabled={couponLoading}
                        className="px-4 py-2 rounded-xl bg-[#1a5f48] hover:bg-[#144a38] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                      >
                        {couponLoading ? '...' : 'Apply'}
                      </button>
                    )}
                  </div>
                  {couponError && <p className="text-xs text-destructive mt-2">{couponError}</p>}
                  {appliedCoupon && (
                    <p className="text-xs text-[#1a5f48] font-medium mt-2">
                      {appliedCoupon.message || `${appliedCoupon.code} applied`}
                    </p>
                  )}
                </div>

                {/* Price Breakdown */}
                <div className="space-y-2.5 pt-4 border-t border-gray-100 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium text-gray-900">₹{totalPrice.toLocaleString()}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Coupon ({appliedCoupon?.code})</span>
                      <span className="text-[#1a5f48] font-bold">-₹{discount.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shipping</span>
                    <span className={shippingFee > 0 ? 'font-medium text-gray-900' : 'font-bold text-[#1a5f48]'}>
                      {shippingFee > 0 ? `₹${shippingFee}` : 'FREE'}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Taxes</span>
                    <span>Included in price</span>
                  </div>
                </div>

                {/* Grand Total + Actions */}
                <div className="pt-4 border-t border-gray-200 space-y-3">
                  <div className="flex items-baseline justify-between pb-1">
                    <span className="text-base font-bold text-gray-900">Total</span>
                    <span className="text-2xl font-extrabold text-[#143d2e]">
                      ₹{payableTotal.toLocaleString()}
                    </span>
                  </div>

                  {hasStockIssues || checkingStock ? (
                    <Button
                      disabled
                      className="w-full rounded-full bg-[#1a5f48] text-white opacity-50 cursor-not-allowed h-12"
                    >
                      <span className="flex items-center justify-center gap-2">
                        {checkingStock ? 'Checking stock...' : 'Resolve Stock Issues to Checkout'}
                      </span>
                    </Button>
                  ) : (
                    <Link href="/checkout" className="w-full block">
                      <Button className="w-full rounded-full bg-[#1a5f48] text-white hover:bg-[#144a38] h-12 text-sm sm:text-base font-bold shadow-md hover:shadow-lg transition-all cursor-pointer">
                        <span className="flex items-center justify-center gap-2">
                          Proceed to Checkout
                          <ArrowRight className="w-4 h-4" />
                        </span>
                      </Button>
                    </Link>
                  )}

                  <Link href="/products" className="w-full block">
                    <Button variant="outline" className="w-full rounded-full h-11 border-gray-200 text-gray-700 hover:bg-gray-50 font-semibold">
                      Continue Shopping
                    </Button>
                  </Link>

                  <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] text-gray-500">
                    <span className="inline-flex items-center gap-1.5 justify-center bg-gray-50 rounded-lg py-1.5 px-2">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#1a5f48] shrink-0" />
                      100% Pure &amp; Authentic
                    </span>
                    <span className="inline-flex items-center gap-1.5 justify-center bg-gray-50 rounded-lg py-1.5 px-2">
                      <Truck className="w-3.5 h-3.5 text-[#1a5f48] shrink-0" />
                      Fast Pan-India Dispatch
                    </span>
                  </div>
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
