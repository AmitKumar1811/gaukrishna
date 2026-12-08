'use client'

import { createOneClickOrder, getAllAddresses, syncPaymentStatus, verifyPayment } from '@/app/api/api-service'
import { clearStoredCoupon, getStoredCoupon } from '@/lib/coupon-storage'

function readCleanToken(): string | null {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem('token')
  if (!raw || raw === 'null' || raw === 'undefined' || raw.trim() === '') return null
  try {
    const parsed = JSON.parse(raw)
    return typeof parsed === 'string' && parsed.trim() ? parsed.trim() : null
  } catch {
    return raw.trim()
  }
}

export function hasValidToken(): boolean {
  const token = readCleanToken()
  if (!token) return false
  const parts = token.split('.')
  if (parts.length !== 3) return true
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(base64))
    if (typeof payload?.exp === 'number') {
      return payload.exp * 1000 > Date.now()
    }
    return true
  } catch {
    return true
  }
}

export function persistAuthSessionFromResponse(res: any): boolean {
  const token = res?.auth?.accessToken || res?.accessToken
  const user = res?.auth?.user || res?.user
  if (typeof window === 'undefined' || !token || !user) return false
  localStorage.setItem('token', String(token))
  localStorage.setItem('user', JSON.stringify(user))
  window.dispatchEvent(new Event('gk-auth-updated'))
  return true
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
  let defaultAddress: any = null
  if (hasValidToken()) {
    try {
      const addrRes = await getAllAddresses()
      const addresses = normalizeAddresses(addrRes)
      defaultAddress = addresses.find((a) => a.isDefault) || addresses[0] || null
    } catch {
      // Proceed with Cashfree One Click Checkout address collection if profile addresses fail
      defaultAddress = null
    }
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
      ...(defaultAddress ? { addressId: defaultAddress._id || defaultAddress.id } : {}),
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
  const guestSessionId = sessionRes?.guestSessionId
  const cashfreeModeRaw =
    sessionRes?.mode || process.env.NEXT_PUBLIC_CASHFREE_ENV || 'sandbox'
  const cashfreeMode = cashfreeModeRaw === 'production' ? 'production' : 'sandbox'

  if (!cfOrderId || !paymentSessionId) {
    throw new Error('Failed to initialize Cashfree One Click Checkout')
  }

  if (typeof window !== 'undefined') {
    sessionStorage.setItem('cf_buy_now', params.isBuyNow ? 'true' : 'false')
    if (guestSessionId) {
      sessionStorage.setItem('cf_guest_session', String(guestSessionId))
    } else {
      sessionStorage.removeItem('cf_guest_session')
    }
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
    const syncRes = await syncPaymentStatus({
      orderId: cfOrderId,
      ...(guestSessionId ? { guestSessionId } : {}),
      reason: checkoutResult.error.message || 'PAYMENT_FAILED',
    }).catch(() => null)
    persistAuthSessionFromResponse(syncRes)
    throw new Error(checkoutResult.error.message || 'Payment failed or cancelled')
  }

  if (checkoutResult?.redirect) {
    return { status: 'redirected' }
  }

  if (!checkoutResult?.paymentDetails) {
    const syncRes = await syncPaymentStatus({
      orderId: cfOrderId,
      ...(guestSessionId ? { guestSessionId } : {}),
      reason: 'USER_CANCELLED_MODAL',
    }).catch(() => null)
    persistAuthSessionFromResponse(syncRes)
    throw new Error('Payment cancelled by user. Please try again.')
  }

  const verifyResult = await verifyPayment({
    orderId: cfOrderId,
    ...(guestSessionId ? { guestSessionId } : {}),
  })
  persistAuthSessionFromResponse(verifyResult)

  if (!params.isBuyNow && params.clearCart) {
    params.clearCart()
  }
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem('cf_buy_now')
    sessionStorage.removeItem('cf_guest_session')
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
