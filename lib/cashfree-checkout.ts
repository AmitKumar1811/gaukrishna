'use client'

import { createOneClickOrder, getAllAddresses, verifyPayment } from '@/app/api/api-service'
import { clearStoredCoupon, getStoredCoupon } from '@/lib/coupon-storage'

function hasValidToken(): boolean {
  if (typeof window === 'undefined') return false
  const token = localStorage.getItem('token')
  return Boolean(token && token !== 'null' && token !== 'undefined' && token.trim() !== '')
}

function normalizeAddresses(res: any): any[] {
  if (Array.isArray(res)) return res
  if (Array.isArray(res?.data?.data)) return res.data.data
  if (Array.isArray(res?.data)) return res.data
  return []
}

export function loadCashfreeSdk(): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('Window is unavailable'))
      return
    }
    if (typeof (window as any).Cashfree === 'function') {
      resolve()
      return
    }
    const existing = document.querySelector<HTMLScriptElement>('script[src*="sdk.cashfree.com/js/v3/cashfree.js"]')
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Failed to load Cashfree SDK')), { once: true })
      return
    }
    const script = document.createElement('script')
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load Cashfree checkout SDK'))
    document.body.appendChild(script)
  })
}

export interface OneClickFlowParams {
  productId?: string
  quantity?: number
  items?: { productId: string; quantity: number }[]
  couponCode?: string
  isBuyNow: boolean
  onSuccessRedirect: (url: string) => void
  onFallbackToCheckout: () => void
  clearCart?: () => void
}

export type OneClickResult =
  | { status: 'redirected' }
  | { status: 'fallback' }
  | { status: 'completed'; url: string }

export async function triggerCashfreeOneClick(params: OneClickFlowParams): Promise<OneClickResult> {
  if (!hasValidToken()) {
    params.onFallbackToCheckout()
    return { status: 'fallback' }
  }

  let addresses: any[] = []
  try {
    const addrRes = await getAllAddresses()
    addresses = normalizeAddresses(addrRes)
  } catch {
    params.onFallbackToCheckout()
    return { status: 'fallback' }
  }

  const defaultAddress = addresses.find((a) => a.isDefault) || addresses[0]
  if (!defaultAddress) {
    params.onFallbackToCheckout()
    return { status: 'fallback' }
  }

  const storedCoupon = params.couponCode || (!params.isBuyNow ? getStoredCoupon()?.code : undefined)
  const returnUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/checkout?cf_order_id={order_id}`
      : undefined

  let sessionRes: any
  try {
    sessionRes = await createOneClickOrder({
      ...(params.productId ? { productId: params.productId, quantity: params.quantity || 1 } : {}),
      ...(params.items ? { items: params.items } : {}),
      addressId: defaultAddress._id || defaultAddress.id,
      ...(storedCoupon ? { couponCode: storedCoupon } : {}),
      ...(returnUrl ? { returnUrl } : {}),
    })
  } catch (err: any) {
    if (err?.response?.data?.code === 'ADDRESS_REQUIRED') {
      params.onFallbackToCheckout()
      return { status: 'fallback' }
    }
    throw err
  }

  const cfOrderId = sessionRes?.orderId
  const paymentSessionId = sessionRes?.paymentSessionId
  const cashfreeModeRaw =
    sessionRes?.mode || process.env.NEXT_PUBLIC_CASHFREE_ENV || 'sandbox'
  const cashfreeMode = cashfreeModeRaw === 'production' ? 'production' : 'sandbox'

  if (!cfOrderId || !paymentSessionId) {
    throw new Error('Failed to initialize Cashfree One Click Checkout')
  }

  if (typeof window !== 'undefined') {
    sessionStorage.setItem('cf_buy_now', params.isBuyNow ? 'true' : 'false')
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
    return { status: 'redirected' }
  }

  if (!checkoutResult?.paymentDetails) {
    throw new Error('Payment cancelled by user. Please try again.')
  }

  const verifyResult = await verifyPayment({ orderId: cfOrderId })
  if (!params.isBuyNow && params.clearCart) {
    params.clearCart()
  }
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem('cf_buy_now')
  }
  clearStoredCoupon()

  const resolvedOrderId =
    verifyResult?.order?.customOrderId ||
    verifyResult?.order?._id ||
    sessionRes?.customOrderId ||
    cfOrderId
  const paidTotal = verifyResult?.order?.totalAmount ?? sessionRes?.amount ?? ''
  const successUrl = `/order-success?orderId=${encodeURIComponent(resolvedOrderId)}&total=${paidTotal}`
  params.onSuccessRedirect(successUrl)
  return { status: 'completed', url: successUrl }
}
