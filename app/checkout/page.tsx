'use client'

import React, { useEffect, useState, Suspense } from "react"
import { useRouter, useSearchParams } from 'next/navigation'
import { Footer } from '@/components/footer'
import { useCart } from '@/lib/cart-context'
import { Button } from '@/components/ui/button'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CreditCard,
  Lock,
  MapPin,
  Pencil,
  Plus,
  ShieldCheck,
  Tag,
  Trash2,
  Truck,
} from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import {
  getAllAddresses,
  createAddress,
  editAddress,
  removeAddress,
  placeOrderFromCart,
  buyNow,
  createPaymentOrder,
  verifyPayment,
  checkStock,
  getProductById,
  validateCoupon
} from '@/app/api/api-service'
import { clearStoredCoupon, getStoredCoupon, storeCoupon, type AppliedCoupon } from '@/lib/coupon-storage'
import { loadCashfreeSdk, persistAuthSessionFromResponse } from '@/lib/cashfree-checkout'
import { extractProductImageUrl } from '@/lib/products'
import { OrderSummaryItemRow } from '@/components/order-summary-item'
import { syncPaymentStatus } from '@/app/api/api-service'
import { normalizeIndianPhone, validateIndianPhone } from '@/lib/validation'
import { IndianPhoneInput } from '@/components/ui/indian-phone-input'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

function normalizeAddressesList(res: any): any[] {
  if (Array.isArray(res)) return res
  if (Array.isArray(res?.data?.data)) return res.data.data
  if (Array.isArray(res?.data)) return res.data
  return []
}

function hasValidAuthToken(): boolean {
  if (typeof window === 'undefined') return false
  const token = localStorage.getItem('token')
  return Boolean(token && token !== 'null' && token !== 'undefined' && token.trim() !== '')
}

function formatSizeFromWeight(weight: unknown): string {
  if (!weight) return 'Standard'
  const trimmed = String(weight).trim()
  if (!trimmed) return 'Standard'
  return /[a-zA-Z]$/.test(trimmed) ? trimmed : `${trimmed}g`
}

function formatStockFailureMessage(res: any): string {
  const rows = Array.isArray(res?.data) ? res.data : []
  const unavailable = rows.filter(
    (d: any) =>
      d &&
      (d.inStock === false ||
        d.isActive === false ||
        (typeof d.availableStock === 'number' &&
          typeof d.requestedQuantity === 'number' &&
          d.availableStock < d.requestedQuantity))
  )
  const details = unavailable
    .map((d: any) =>
      d.isActive === false
        ? `${d.name || 'Item'} (unavailable)`
        : `${d.name || 'Item'} (available: ${d.availableStock ?? 0})`
    )
    .join(', ')

  return (
    res?.message ||
    (details
      ? `Out of stock / insufficient stock: ${details}`
      : 'Some items are out of stock or the requested quantity is not available.')
  )
}

function CheckoutForm() {
  const router = useRouter()
  const { items, isLoaded: isCartLoaded, totalPrice, clearCart, syncCart } = useCart()
  const [authChecked, setAuthChecked] = useState(false)
  const [addresses, setAddresses] = useState<any[]>([])
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null)
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(true)
  const [isSavingAddress, setIsSavingAddress] = useState(false)
  const [addressError, setAddressError] = useState('')
  const [phoneError, setPhoneError] = useState('')
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null)
  const [showAddressForm, setShowAddressForm] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    type: 'Home',
    email: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    country: 'India',
    pincode: '',
  })
  const [orderPlaced, setOrderPlaced] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<'PREPAID' | 'COD'>('PREPAID')
  const [placingOrder, setPlacingOrder] = useState(false)
  const [paymentLoading, setPaymentLoading] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')
  const [stockIssueError, setStockIssueError] = useState('')
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null)
  const [couponError, setCouponError] = useState('')
  const [couponLoading, setCouponLoading] = useState(false)

  const searchParams = useSearchParams()
  const isBuyNow = searchParams?.get('type') === 'buynow'
  const buyNowProductId = searchParams?.get('productId')
  const buyNowVariantId = searchParams?.get('variantId') || 'default'
  const parsedQuantity = searchParams?.get('quantity') ? parseInt(searchParams?.get('quantity') as string, 10) : 1
  const buyNowQuantity = Number.isFinite(parsedQuantity) && parsedQuantity > 0 ? parsedQuantity : 1
  const [buyNowProduct, setBuyNowProduct] = useState<any>(null)
  const [isLoadingBuyNow, setIsLoadingBuyNow] = useState(false)
  const [buyNowError, setBuyNowError] = useState('')
  const [verifyingRedirectPayment, setVerifyingRedirectPayment] = useState(false)

  const cfOrderIdParam = searchParams?.get('cf_order_id')

  useEffect(() => {
    // Allow guest Cashfree redirect verification (?cf_order_id=...) without forcing /login
    if (cfOrderIdParam) {
      setAuthChecked(true)
      return
    }
    if (!hasValidAuthToken()) {
      const currentQuery = searchParams?.toString()
      const target = currentQuery ? `/checkout?${currentQuery}` : '/checkout'
      router.replace(`/login?redirect=${encodeURIComponent(target)}`)
      return
    }
    setAuthChecked(true)
  }, [router, searchParams, cfOrderIdParam])

  useEffect(() => {
    const cfOrderId = cfOrderIdParam
    if (!authChecked || !cfOrderId || verifyingRedirectPayment || orderPlaced) return

    let active = true
    setVerifyingRedirectPayment(true)
    setPaymentLoading(true)
    setCheckoutError('')

    const guestSessionId =
      typeof window !== 'undefined' ? sessionStorage.getItem('cf_guest_session') || undefined : undefined

    verifyPayment({ orderId: cfOrderId, ...(guestSessionId ? { guestSessionId } : {}) })
      .then((verifyResult) => {
        if (!active) return
        persistAuthSessionFromResponse(verifyResult)
        const wasBuyNow = typeof window !== 'undefined' && sessionStorage.getItem('cf_buy_now') === 'true'
        if (!wasBuyNow) {
          clearCart()
        }
        if (typeof window !== 'undefined') {
          sessionStorage.removeItem('cf_buy_now')
          sessionStorage.removeItem('cf_guest_session')
        }
        clearStoredCoupon()
        setOrderPlaced(true)
        const resolvedOrderId =
          verifyResult?.order?.customOrderId ||
          verifyResult?.order?._id ||
          cfOrderId
        const paidTotal = verifyResult?.order?.totalAmount ?? ''
        router.replace(`/order-success?orderId=${encodeURIComponent(resolvedOrderId)}&total=${paidTotal}`)
      })
      .catch(async (err: any) => {
        if (!active) return
        const syncRes = await syncPaymentStatus({
          orderId: cfOrderId,
          ...(guestSessionId ? { guestSessionId } : {}),
          reason: err?.response?.data?.message || 'REDIRECT_VERIFY_INCOMPLETE',
        }).catch(() => null)
        persistAuthSessionFromResponse(syncRes)
        const msg = err?.response?.data?.message || err?.message || 'Payment verification failed.'
        setCheckoutError(msg)
        toast.error(msg)
        setVerifyingRedirectPayment(false)
        setPaymentLoading(false)
      })

    return () => {
      active = false
    }
  }, [authChecked, cfOrderIdParam, router, clearCart, orderPlaced, verifyingRedirectPayment])

  useEffect(() => {
    if (!authChecked || cfOrderIdParam) return
    if (isBuyNow) {
      if (!buyNowProductId) {
        setBuyNowProduct(null)
        setBuyNowError('No product specified for Buy Now checkout')
        setIsLoadingBuyNow(false)
        return
      }

      setIsLoadingBuyNow(true)
      setBuyNowError('')
      setStockIssueError('')
      getProductById(buyNowProductId)
        .then(async (res) => {
          const productData = res?.data?.data || res?.data
          if (!productData || !productData.name) {
            setBuyNowProduct(null)
            setBuyNowError('Product not found')
            return
          }
          setBuyNowProduct(productData)

          const resolvedPid = productData._id || productData.id || buyNowProductId
          try {
            const stockRes = await checkStock([{ productId: resolvedPid, quantity: buyNowQuantity }])
            const hasRowFailure = Array.isArray(stockRes?.data) && stockRes.data.some(
              (d: any) =>
                d &&
                (d.inStock === false ||
                  d.isActive === false ||
                  (typeof d.availableStock === 'number' &&
                    typeof d.requestedQuantity === 'number' &&
                    d.availableStock < d.requestedQuantity))
            )
            if ((stockRes && (stockRes.allInStock === false || stockRes.success === false)) || hasRowFailure) {
              setStockIssueError(formatStockFailureMessage(stockRes))
            }
          } catch (stockErr) {
            console.error('Failed to pre-check Buy Now stock:', stockErr)
          }
        })
        .catch((err) => {
          console.error(err)
          setBuyNowProduct(null)
          setBuyNowError(err.response?.data?.message || 'Failed to load product details')
        })
        .finally(() => {
          setIsLoadingBuyNow(false)
        })
    }
  }, [authChecked, cfOrderIdParam, isBuyNow, buyNowProductId, buyNowQuantity])

  const matchedBuyNowVariant =
    Array.isArray(buyNowProduct?.variants) && buyNowProduct.variants.length > 0
      ? (buyNowProduct.variants.find((v: any) => (v.id || v._id) === buyNowVariantId) || buyNowProduct.variants[0])
      : null

  const buyNowResolvedProductId = buyNowProduct?._id || buyNowProduct?.id || (buyNowProductId as string)
  const buyNowResolvedVariantId = matchedBuyNowVariant ? (matchedBuyNowVariant.id || matchedBuyNowVariant._id || 'default') : 'default'
  const buyNowUnitPrice = matchedBuyNowVariant?.price ?? buyNowProduct?.price ?? 0
  const buyNowSize = matchedBuyNowVariant
    ? (matchedBuyNowVariant.size || formatSizeFromWeight(matchedBuyNowVariant.weight) || 'Standard')
    : formatSizeFromWeight(buyNowProduct?.weight)

  const displayItems = isBuyNow
    ? (buyNowProduct ? [{
      productId: buyNowResolvedProductId,
      variantId: buyNowResolvedVariantId,
      productName: buyNowProduct.name || buyNowProduct.title || 'Product',
      size: buyNowSize,
      price: buyNowUnitPrice,
      quantity: buyNowQuantity,
      image: extractProductImageUrl(buyNowProduct),
    }] : [])
    : items

  const displayTotalPrice = isBuyNow
    ? (buyNowProduct ? buyNowUnitPrice * buyNowQuantity : 0)
    : totalPrice

  useEffect(() => {
    if (!authChecked || cfOrderIdParam || !hasValidAuthToken()) return

    const loadAddresses = async () => {
      setIsLoadingAddresses(true)
      try {
        const res = await getAllAddresses()
        const list = normalizeAddressesList(res)
        setAddresses(list)
        if (list.length > 0) {
          const defaultAddr = list.find((a: any) => a.isDefault)
          setSelectedAddressId(defaultAddr ? (defaultAddr._id || defaultAddr.id) : (list[0]._id || list[0].id))
        } else {
          setShowAddressForm(true)
        }
      } catch (error) {
        console.error('Failed to fetch addresses', error)
      } finally {
        setIsLoadingAddresses(false)
      }
    }

    loadAddresses()
    if (!isBuyNow) {
      const stored = getStoredCoupon()
      if (stored) {
        setAppliedCoupon(stored)
        setCouponCode(stored.code)
      }
    }
  }, [authChecked, cfOrderIdParam, isBuyNow])

  useEffect(() => {
    if (!authChecked || cfOrderIdParam || isBuyNow || !isCartLoaded) return
    if (items.length === 0) {
      setStockIssueError('')
      return
    }
    let cancelled = false
    syncCart({ silent: true }).then((res) => {
      if (cancelled) return
      if (!res.ok) {
        setStockIssueError(res.message || 'Some items in your cart are out of stock.')
      } else {
        setStockIssueError('')
      }
    })
    return () => {
      cancelled = true
    }
  }, [authChecked, isBuyNow, isCartLoaded, items, syncCart])

  useEffect(() => {
    if (!authChecked || cfOrderIdParam || !hasValidAuthToken()) return
    const stored = getStoredCoupon()
    if (!stored || !displayTotalPrice || displayTotalPrice <= 0) return
    setCouponCode(stored.code)
    validateCoupon({ code: stored.code, subtotal: displayTotalPrice })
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
  }, [authChecked, displayTotalPrice])

  if (!authChecked) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <main className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">Redirecting to login...</p>
        </main>
        <Footer />
      </div>
    )
  }

  if (!isBuyNow && !isCartLoaded) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <main className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">Loading checkout...</p>
        </main>
        <Footer />
      </div>
    )
  }

  if (displayItems.length === 0 && !orderPlaced && !isBuyNow) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center py-12">
            <h1 className="text-2xl font-bold text-primary mb-2">Cart is empty</h1>
            <p className="text-muted-foreground mb-6">Add items to proceed with checkout</p>
            <Link href="/products">
              <Button>Continue Shopping</Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (name === 'phone') {
      const trimmed = value.trim()
      if (trimmed && !/^[+]?[\d\s()-]+$/.test(trimmed)) {
        setPhoneError('Phone number can only contain digits')
      } else if (phoneError) {
        setPhoneError(validateIndianPhone(value) || '')
      }
    }
    if (addressError) setAddressError('')
  }

  const handlePhoneBlur = () => {
    setPhoneError(validateIndianPhone(formData.phone) || '')
  }

  const resetForm = () => {
    setFormData({
      name: '',
      type: 'Home',
      email: '',
      phone: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: '',
      country: 'India',
      pincode: '',
    })
    setEditingAddressId(null)
    setAddressError('')
    setPhoneError('')
    setShowAddressForm(false)
  }

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault()
    setAddressError('')
    setPhoneError('')

    const phoneValidationError = validateIndianPhone(formData.phone)
    const pincodeDigits = formData.pincode.replace(/\D/g, '')
    if (!formData.name.trim()) {
      setAddressError('Please enter a full name')
      return
    }
    if (phoneValidationError) {
      setPhoneError(phoneValidationError)
      return
    }
    if (!formData.addressLine1.trim()) {
      setAddressError('Please enter Address Line 1')
      return
    }
    if (!formData.city.trim() || !formData.state.trim()) {
      setAddressError('Please enter both City and State')
      return
    }
    if (pincodeDigits.length !== 6) {
      setAddressError('Please enter a valid 6-digit pincode')
      return
    }

    setIsSavingAddress(true)
    const payload = {
      name: formData.name.trim(),
      type: formData.type || 'Home',
      phone: normalizeIndianPhone(formData.phone),
      addressLine1: formData.addressLine1.trim(),
      addressLine2: formData.addressLine2.trim(),
      city: formData.city.trim(),
      state: formData.state.trim(),
      pincode: pincodeDigits,
    }
    try {
      const previousIds = new Set(addresses.map((a) => a._id || a.id))
      if (editingAddressId) {
        await editAddress(editingAddressId, payload)
      } else {
        await createAddress(payload)
      }
      const res = await getAllAddresses()
      const list = normalizeAddressesList(res)
      setAddresses(list)
      const createdAddr = list.find((a) => !previousIds.has(a._id || a.id))
      const fallbackLast = list.length > 0 ? (list[list.length - 1]._id || list[list.length - 1].id) : null
      const newId = editingAddressId || createdAddr?._id || createdAddr?.id || fallbackLast
      if (newId) setSelectedAddressId(newId)
      toast.success(editingAddressId ? 'Address updated successfully' : 'Address added successfully')
      resetForm()
    } catch (error: any) {
      console.error('Failed to save address', error)
      const msg = error?.response?.data?.message || 'Failed to save address. Please check details and try again.'
      setAddressError(msg)
      toast.error(msg)
    } finally {
      setIsSavingAddress(false)
    }
  }

  const handleEditAddress = (address: any) => {
    setEditingAddressId(address._id || address.id)
    setAddressError('')
    setPhoneError('')
    setFormData({
      name: address.name || `${address.firstName || ''} ${address.lastName || ''}`.trim(),
      type: address.type || 'Home',
      email: address.email || '',
      phone: address.phone || '',
      addressLine1: address.addressLine1 || address.address || '',
      addressLine2: address.addressLine2 || '',
      city: address.city || '',
      state: address.state || '',
      country: address.country || 'India',
      pincode: address.pincode || '',
    })
    setShowAddressForm(true)
  }

  const handleDeleteAddress = async (addressId: string) => {
    try {
      await removeAddress(addressId)
      const updated = addresses.filter((a) => (a._id || a.id) !== addressId)
      setAddresses(updated)
      if (selectedAddressId === addressId) {
        setSelectedAddressId(updated[0] ? updated[0]._id || updated[0].id : null)
      }
      if (editingAddressId === addressId) resetForm()
      toast.success('Address removed')
    } catch (error: any) {
      console.error('Failed to delete address', error)
      toast.error(error?.response?.data?.message || 'Failed to delete address')
    }
  }

  const COD_EXTRA_CHARGE = 50
  const deliveryFee = appliedCoupon
    ? appliedCoupon.shippingFee
    : (displayTotalPrice > 0 && displayTotalPrice < 500 ? 50 : 0)
  const discount = appliedCoupon?.discount || 0
  const codFee = paymentMethod === 'COD' ? COD_EXTRA_CHARGE : 0
  const baseTotal = appliedCoupon ? appliedCoupon.total : displayTotalPrice + deliveryFee
  const finalTotal = baseTotal + codFee

  const handlePlaceOrder = async () => {
    setCheckoutError('')
    if (!selectedAddressId) {
      setCheckoutError('Please select a delivery address')
      return
    }
    const selectedAddress = addresses.find((a) => (a._id || a.id) === selectedAddressId)
    if (!selectedAddress) {
      setCheckoutError('Selected address not found. Please pick or add an address.')
      return
    }
    if (isBuyNow && !buyNowProduct) {
      setCheckoutError(buyNowError || 'Product details are unavailable.')
      return
    }
    if (!isBuyNow && items.length === 0) {
      setCheckoutError('Your cart is empty.')
      return
    }

    const cleanSelectedPhone = normalizeIndianPhone(selectedAddress.phone || '')
    const cleanSelectedPincode = String(selectedAddress.pincode || '').replace(/\D/g, '').slice(0, 6)
    if (!/^[6-9]\d{9}$/.test(cleanSelectedPhone)) {
      const msg = 'Selected address has an invalid 10-digit mobile number. Please edit the address.'
      setCheckoutError(msg)
      toast.error(msg)
      return
    }
    if (!/^\d{6}$/.test(cleanSelectedPincode)) {
      const msg = 'Selected address has an invalid 6-digit pincode. Please edit the address.'
      setCheckoutError(msg)
      toast.error(msg)
      return
    }
    if (!String(selectedAddress.addressLine1 || selectedAddress.address || '').trim() || !String(selectedAddress.city || '').trim() || !String(selectedAddress.state || '').trim()) {
      const msg = 'Selected address is incomplete (missing street, city, or state). Please edit the address.'
      setCheckoutError(msg)
      toast.error(msg)
      return
    }

    const normalizedAddress = {
      type: selectedAddress.type || 'Home',
      name:
        selectedAddress.name ||
        `${selectedAddress.firstName || ''} ${selectedAddress.lastName || ''}`.trim() ||
        'Customer',
      phone: cleanSelectedPhone,
      addressLine1: String(selectedAddress.addressLine1 || selectedAddress.address || '').trim(),
      addressLine2: String(selectedAddress.addressLine2 || selectedAddress.landmark || selectedAddress.area || '').trim(),
      city: String(selectedAddress.city || '').trim(),
      state: String(selectedAddress.state || '').trim(),
      pincode: cleanSelectedPincode,
    }

    setPlacingOrder(true)
    try {
      // Stock validation for BOTH Buy Now and Cart Checkout before order creation
      const stockPayload = isBuyNow
        ? [{ productId: buyNowResolvedProductId, quantity: buyNowQuantity }]
        : items.map((item) => ({ productId: item.productId, quantity: item.quantity }))

      const stockRes = await checkStock(stockPayload)
      const stockRows = Array.isArray(stockRes?.data) ? stockRes.data : []
      const hasUnavailable = stockRows.some(
        (d: any) =>
          d &&
          (d.inStock === false ||
            d.isActive === false ||
            (typeof d.availableStock === 'number' &&
              typeof d.requestedQuantity === 'number' &&
              d.availableStock < d.requestedQuantity))
      )
      if ((stockRes && (stockRes.allInStock === false || stockRes.success === false)) || hasUnavailable) {
        const msg = formatStockFailureMessage(stockRes)
        setStockIssueError(msg)
        setCheckoutError(msg)
        toast.error(msg)
        return
      }

      if (paymentMethod === 'PREPAID') {
        setPaymentLoading(true)
      }

      let backendOrder: any
      if (isBuyNow && buyNowProductId) {
        // Buy Now flow ignores local storage and sends payload directly
        backendOrder = await buyNow({
          productId: buyNowResolvedProductId,
          quantity: buyNowQuantity,
          address: normalizedAddress,
          ...(appliedCoupon?.code ? { couponCode: appliedCoupon.code } : {}),
          ...(buyNowResolvedVariantId && buyNowResolvedVariantId !== 'default' ? { variantId: buyNowResolvedVariantId } : {}),
          ...(paymentMethod === 'COD' ? { paymentMethod: 'COD' } : {}),
        })
      } else {
        // Cart Checkout flow
        backendOrder = await placeOrderFromCart({
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            ...(i.variantId && i.variantId !== 'default' ? { variantId: i.variantId } : {}),
          })),
          address: normalizedAddress,
          ...(appliedCoupon?.code ? { couponCode: appliedCoupon.code } : {}),
          ...(paymentMethod === 'COD' ? { paymentMethod: 'COD' } : {}),
        })
      }

      const resData = backendOrder?.data || backendOrder || {}
      const appOrderId =
        resData?._id ||
        resData?.id ||
        resData?.orderId ||
        resData?.order?._id ||
        resData?.order?.id ||
        backendOrder?.orderId ||
        backendOrder?._id

      if (!appOrderId) {
        console.error('Missing order ID in response:', backendOrder)
        throw new Error('Could not find order ID from checkout response')
      }

      if (paymentMethod === 'COD') {
        const codOrderId =
          resData?.customOrderId ||
          resData?.order?.customOrderId ||
          appOrderId ||
          'ORDER'
        if (!isBuyNow) {
          clearCart()
        }
        clearStoredCoupon()
        setOrderPlaced(true)
        router.push(`/order-success?orderId=${encodeURIComponent(codOrderId)}&total=${finalTotal}&method=cod`)
        return
      }

      const returnUrl = typeof window !== 'undefined'
        ? `${window.location.origin}/checkout?cf_order_id={order_id}`
        : undefined
      const orderRes = await createPaymentOrder(appOrderId, returnUrl)
      const cfOrderId = orderRes?.data?.orderId || orderRes?.orderId
      const paymentSessionId = orderRes?.data?.paymentSessionId || orderRes?.paymentSessionId
      const cashfreeModeRaw =
        orderRes?.data?.mode ||
        orderRes?.mode ||
        process.env.NEXT_PUBLIC_CASHFREE_ENV ||
        'sandbox'
      const cashfreeMode = cashfreeModeRaw === 'production' ? 'production' : 'sandbox'

      if (!cfOrderId || !paymentSessionId) {
        throw new Error('Failed to initialize Cashfree payment session')
      }

      if (typeof window !== 'undefined') {
        sessionStorage.setItem('cf_buy_now', isBuyNow ? 'true' : 'false')
      }

      await loadCashfreeSdk()

      const CashfreeFactory = (window as any).Cashfree
      if (typeof CashfreeFactory !== 'function') {
        throw new Error('Cashfree SDK failed to initialize')
      }

      const cashfree = CashfreeFactory({ mode: cashfreeMode })
      const checkoutResult = await cashfree.checkout({
        paymentSessionId,
        redirectTarget: '_modal',
      })

      if (checkoutResult?.error) {
        throw new Error(checkoutResult.error.message || 'Payment failed or cancelled')
      }

      if (checkoutResult?.redirect) {
        return
      }

      if (!checkoutResult?.paymentDetails) {
        throw new Error('Payment cancelled by user. Please try again.')
      }

      const verifyResult = await verifyPayment({ orderId: cfOrderId })

      const orderId =
        verifyResult?.order?.customOrderId ||
        resData?.customOrderId ||
        resData?.order?.customOrderId ||
        appOrderId ||
        'ORDER'
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('cf_buy_now')
      }
      if (!isBuyNow) {
        clearCart()
      }
      clearStoredCoupon()
      setOrderPlaced(true)
      router.push(`/order-success?orderId=${encodeURIComponent(orderId)}&total=${finalTotal}`)
    } catch (error: any) {
      console.error('Failed to place order', error)
      const msg =
        error?.response?.data?.message ||
        error?.description ||
        error?.message ||
        'Failed to place order. Please try again.'
      setCheckoutError(msg)
      toast.error(msg)
    } finally {
      setPlacingOrder(false)
      setPaymentLoading(false)
    }
  }

  const handleApplyCoupon = async () => {
    setCouponError('')
    if (!couponCode.trim()) {
      setCouponError('Enter a coupon code')
      return
    }
    if (!displayTotalPrice || displayTotalPrice <= 0) {
      setCouponError('Add items or wait for product details to load before applying a coupon')
      return
    }
    if (!hasValidAuthToken()) {
      setCouponError('Please login to apply a coupon')
      return
    }
    setCouponLoading(true)
    try {
      const result = await validateCoupon({ code: couponCode.trim(), subtotal: displayTotalPrice })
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

  return (
    <div className="min-h-screen flex flex-col bg-[#f7faf8]">
      <main className="flex-1 pb-24 lg:pb-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
          {/* Top Breadcrumb + Stepper Header */}
          <div className="mb-6 sm:mb-8">
            <div className="mb-3 flex items-center gap-2 text-xs sm:text-sm">
              <Link href="/" className="text-[#1a5f48] hover:underline font-medium">Home</Link>
              <span className="text-gray-400">/</span>
              <Link href="/products" className="text-[#1a5f48] hover:underline font-medium">Products</Link>
              <span className="text-gray-400">/</span>
              {!isBuyNow && (
                <>
                  <Link href="/cart" className="text-[#1a5f48] hover:underline font-medium">Cart</Link>
                  <span className="text-gray-400">/</span>
                </>
              )}
              <span className="text-muted-foreground">Checkout</span>
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#143d2e] tracking-tight">
                  Secure Checkout
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1 inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#1a5f48]" />
                  256-bit encrypted checkout powered by Cashfree
                </p>
              </div>

              {/* Clean 3-Step Indicator */}
              <div className="inline-flex items-center gap-2 sm:gap-3 bg-white border border-gray-200/80 rounded-full px-3.5 py-2 shadow-xs w-fit">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1a5f48]">
                  <span className="w-5 h-5 rounded-full bg-[#1a5f48] text-white flex items-center justify-center text-[10px]">
                    {selectedAddressId ? <Check className="w-3 h-3" /> : '1'}
                  </span>
                  Address
                </span>
                <span className="w-4 h-px bg-gray-300" />
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${selectedAddressId ? 'text-[#1a5f48]' : 'text-gray-400'}`}>
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${selectedAddressId ? 'bg-[#1a5f48] text-white' : 'bg-gray-100 text-gray-500'}`}>
                    2
                  </span>
                  Payment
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

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left Column: Delivery Address + Payment Method */}
            <div className="lg:col-span-7 space-y-6">
              {/* Step 1: Delivery Address Card (Saved Addresses + Collapsible Add/Edit Form unified) */}
              <div className="bg-white border border-gray-200/80 rounded-2xl p-5 sm:p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#e9f5ef] text-[#1a5f48] flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-bold text-gray-900">Delivery Address</h2>
                        <Badge variant="secondary" className="text-[11px] bg-[#eef6f2] text-[#1a5f48] border-0">
                          {isLoadingAddresses ? 'Loading...' : `${addresses.length} saved`}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {addresses.length === 0
                          ? 'Add a delivery address to place your order'
                          : 'Select where you want your order delivered'}
                      </p>
                    </div>
                  </div>

                  {!showAddressForm && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingAddressId(null)
                        setShowAddressForm(true)
                      }}
                      className="rounded-full border-[#1a5f48]/30 text-[#1a5f48] hover:bg-[#1a5f48] hover:text-white text-xs font-bold gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add New Address
                    </Button>
                  )}
                </div>

                {/* Saved Addresses Grid */}
                {addresses.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {addresses.map((addr) => {
                      const id = addr._id || addr.id
                      const isSelected = selectedAddressId === id
                      return (
                        <div
                          key={id}
                          onClick={() => setSelectedAddressId(id)}
                          className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all ${
                            isSelected
                              ? 'border-[#1a5f48] bg-[#f4faf7] shadow-xs'
                              : 'border-gray-200/80 bg-white hover:border-[#1a5f48]/40'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {addr.type && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-700">
                                  {addr.type}
                                </span>
                              )}
                              {addr.isDefault && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#1a5f48] text-white">
                                  Default
                                </span>
                              )}
                            </div>
                            <span
                              className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors shrink-0 ${
                                isSelected
                                  ? 'bg-[#1a5f48] border-[#1a5f48] text-white'
                                  : 'border-gray-300 bg-white'
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3" />}
                            </span>
                          </div>

                          <p className="mt-2.5 font-bold text-sm text-gray-900">
                            {addr.name || `${addr.firstName || ''} ${addr.lastName || ''}`.trim()}
                          </p>
                          <p className="text-xs font-semibold text-[#1a5f48] mt-0.5">{addr.phone}</p>
                          <p className="text-xs text-gray-600 mt-2 leading-relaxed">
                            {addr.addressLine1 || addr.address}
                            {addr.addressLine2 ? `, ${addr.addressLine2}` : ''}
                            {addr.area ? `, ${addr.area}` : ''}
                            {addr.landmark ? `, ${addr.landmark}` : ''}
                            {addr.city ? `, ${addr.city}` : ''}
                            {addr.state ? `, ${addr.state}` : ''}
                            {addr.country ? `, ${addr.country}` : ''}
                            {addr.pincode ? ` - ${addr.pincode}` : ''}
                          </p>
                          {addr.email && (
                            <p className="text-[11px] text-gray-400 mt-1 truncate">{addr.email}</p>
                          )}

                          <div className="flex items-center gap-3 mt-3 pt-2.5 border-t border-gray-100">
                            <button
                              type="button"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1a5f48] hover:underline cursor-pointer"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleEditAddress(addr)
                              }}
                            >
                              <Pencil className="w-3 h-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleDeleteAddress(id)
                              }}
                            >
                              <Trash2 className="w-3 h-3" />
                              Delete
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}

                {!addresses.length && !isLoadingAddresses && !showAddressForm && (
                  <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50/70 p-6 text-center space-y-3">
                    <p className="text-sm font-medium text-gray-600">
                      No saved delivery addresses found.
                    </p>
                    <Button
                      type="button"
                      onClick={() => setShowAddressForm(true)}
                      className="rounded-full bg-[#1a5f48] hover:bg-[#144a38] text-white text-xs font-bold px-5"
                    >
                      <Plus className="w-4 h-4 mr-1.5" />
                      Add Delivery Address
                    </Button>
                  </div>
                )}

                {/* Unified Inline Add / Edit Address Form */}
                {showAddressForm && (
                  <div className={`${addresses.length > 0 ? 'mt-5 pt-5 border-t border-gray-100' : ''}`}>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-bold text-gray-900">
                        {editingAddressId ? 'Edit Delivery Address' : 'Add a New Delivery Address'}
                      </h3>
                      <button
                        type="button"
                        className="text-xs font-semibold text-gray-500 hover:text-gray-800 underline cursor-pointer"
                        onClick={resetForm}
                      >
                        Cancel
                      </button>
                    </div>

                    <form onSubmit={handleSaveAddress} className="space-y-3.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <Input
                          name="name"
                          placeholder="Full Name"
                          value={formData.name}
                          onChange={handleInputChange}
                          className="h-10 rounded-xl"
                          required
                        />
                        <Select
                          value={formData.type}
                          onValueChange={(val) => setFormData((p) => ({ ...p, type: val }))}
                        >
                          <SelectTrigger className="h-10 rounded-xl">
                            <SelectValue placeholder="Address Type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Home">Home</SelectItem>
                            <SelectItem value="Work">Work</SelectItem>
                            <SelectItem value="Office">Office</SelectItem>
                            <SelectItem value="Other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {addressError && (
                        <p className="text-xs font-medium text-destructive">{addressError}</p>
                      )}

                      <div>
                        <IndianPhoneInput
                          id="checkout-phone"
                          name="phone"
                          value={formData.phone}
                          onChange={(val) => {
                            setFormData((prev) => ({ ...prev, phone: val }))
                            const trimmed = val.trim()
                            if (trimmed && !/^[+]?[\d\s()-]+$/.test(trimmed)) {
                              setPhoneError('Phone number can only contain digits')
                            } else if (phoneError) {
                              setPhoneError(validateIndianPhone(val) || '')
                            }
                            if (addressError) setAddressError('')
                          }}
                          onBlur={handlePhoneBlur}
                          error={Boolean(phoneError)}
                          heightClassName="[&_.react-tel-input_.form-control]:!h-10 [&_.react-tel-input_.form-control]:!rounded-xl"
                          placeholder="Phone Number (10-digit mobile)"
                          required
                        />
                        {phoneError && (
                          <p className="text-xs text-destructive mt-1">{phoneError}</p>
                        )}
                      </div>

                      <Input
                        name="addressLine1"
                        placeholder="House / Flat No., Building, Street"
                        value={formData.addressLine1}
                        onChange={handleInputChange}
                        className="h-10 rounded-xl"
                        required
                      />
                      <Input
                        name="addressLine2"
                        placeholder="Area, Colony, Landmark (optional)"
                        value={formData.addressLine2}
                        onChange={handleInputChange}
                        className="h-10 rounded-xl"
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                        <Input
                          name="city"
                          placeholder="City"
                          value={formData.city}
                          onChange={handleInputChange}
                          className="h-10 rounded-xl"
                          required
                        />
                        <Input
                          name="state"
                          placeholder="State"
                          value={formData.state}
                          onChange={handleInputChange}
                          className="h-10 rounded-xl"
                          required
                        />
                        <Input
                          name="pincode"
                          placeholder="6-digit Pincode"
                          value={formData.pincode}
                          onChange={handleInputChange}
                          className="h-10 rounded-xl"
                          required
                        />
                      </div>

                      <Input
                        name="country"
                        placeholder="Country"
                        value={formData.country}
                        onChange={handleInputChange}
                        className="h-10 rounded-xl"
                      />

                      <div className="flex gap-3 pt-1">
                        <Button
                          type="submit"
                          className="flex-1 rounded-xl h-10 bg-[#1a5f48] text-white hover:bg-[#144a38] font-semibold"
                          disabled={isSavingAddress}
                        >
                          {isSavingAddress ? 'Saving...' : editingAddressId ? 'Update Address' : 'Save Address'}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={resetForm}
                          className="rounded-xl h-10 px-5"
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  </div>
                )}
              </div>

              {/* Step 2: Payment Method Card */}
              <div className="bg-white border border-gray-200/80 rounded-2xl p-5 sm:p-6 shadow-xs">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-xl bg-[#e9f5ef] text-[#1a5f48] flex items-center justify-center shrink-0">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">Payment Method</h2>
                    <p className="text-xs text-muted-foreground">Instant online checkout via Cashfree</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('PREPAID')}
                  className="w-full flex items-center justify-between gap-3 p-4 rounded-xl border-2 border-[#1a5f48] bg-[#f4faf7] text-left transition-all"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-5 h-5 mt-0.5 rounded-full bg-[#1a5f48] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                    <div>
                      <span className="font-bold text-sm text-gray-900 block">
                        Online Payment (Prepaid)
                      </span>
                      <span className="text-xs text-gray-600 mt-0.5 block">
                        Google Pay, PhonePe, Paytm, UPI, Credit/Debit Cards &amp; Netbanking
                      </span>
                    </div>
                  </div>
                  <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-white border border-[#cde8d9] text-[#1a5f48] shrink-0">
                    Instant
                  </span>
                </button>
              </div>

              {(stockIssueError || checkoutError) && (
                <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                  <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-semibold">Unable to proceed with order</p>
                    <p>{checkoutError || stockIssueError}</p>
                    {!isBuyNow && stockIssueError && (
                      <Link href="/cart" className="mt-1 inline-block font-semibold underline text-red-900">
                        Review your cart
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Sticky Order Summary + Pay CTA */}
            <div className="lg:col-span-5">
              <div className="sticky top-24 bg-white border border-gray-200/80 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                  <h2 className="text-lg font-bold text-gray-900">Order Summary</h2>
                  <span className="text-xs font-semibold text-muted-foreground">
                    {displayItems.reduce((acc, item) => acc + item.quantity, 0)} items
                  </span>
                </div>

                {/* Items List */}
                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {isBuyNow && isLoadingBuyNow && (
                    <p className="text-sm text-muted-foreground">Loading product details...</p>
                  )}
                  {isBuyNow && buyNowError && (
                    <p className="text-sm text-destructive">{buyNowError}</p>
                  )}
                  {displayItems.map((item) => (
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

                {/* Coupon Section */}
                <div className="pt-4 border-t border-gray-100">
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
                    <span className="font-medium text-gray-900">₹{displayTotalPrice.toLocaleString()}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Coupon ({appliedCoupon?.code})</span>
                      <span className="text-[#1a5f48] font-bold">-₹{discount.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shipping</span>
                    <span className={deliveryFee > 0 ? 'font-medium text-gray-900' : 'font-bold text-[#1a5f48]'}>
                      {deliveryFee > 0 ? `₹${deliveryFee}` : 'FREE'}
                    </span>
                  </div>
                  {codFee > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">COD Charge</span>
                      <span className="font-medium text-gray-900">₹{codFee}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Taxes</span>
                    <span>Included in price</span>
                  </div>
                </div>

                {/* Grand Total + Primary Pay CTA */}
                <div className="pt-4 border-t border-gray-200 space-y-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-base font-bold text-gray-900">Total Payable</span>
                    <span className="text-2xl font-extrabold text-[#143d2e]">
                      ₹{finalTotal.toLocaleString()}
                    </span>
                  </div>

                  <Button
                    type="button"
                    onClick={handlePlaceOrder}
                    disabled={
                      !selectedAddressId ||
                      placingOrder ||
                      paymentLoading ||
                      Boolean(stockIssueError) ||
                      (isBuyNow && (!buyNowProduct || isLoadingBuyNow || Boolean(buyNowError)))
                    }
                    className="w-full rounded-full bg-[#1a5f48] hover:bg-[#144a38] text-white h-12 text-sm sm:text-base font-bold shadow-md hover:shadow-lg transition-all cursor-pointer"
                  >
                    {paymentLoading ? (
                      'Opening Cashfree Payment...'
                    ) : placingOrder ? (
                      'Creating Order...'
                    ) : (
                      <span className="inline-flex items-center gap-2">
                        Pay ₹{finalTotal.toLocaleString()} Securely
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    )}
                  </Button>

                  <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] text-gray-500">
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

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div>Loading checkout...</div>}>
      <CheckoutForm />
    </Suspense>
  )
}
