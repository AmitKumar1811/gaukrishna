'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  BadgeCheck,
  CheckCircle2,
  Info,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Truck,
  XCircle,
} from 'lucide-react'
import {
  checkDeliveryServiceability,
  type DeliveryServiceabilityResponse,
} from '@/app/api/api-service'

interface DeliveryCheckCardProps {
  orderAmount?: number
}

const PINCODE_STORAGE_KEY = 'gk_last_checked_pincode'

export function DeliveryCheckCard({ orderAmount = 0 }: DeliveryCheckCardProps) {
  const [pincode, setPincode] = useState('')
  const [checking, setChecking] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [result, setResult] = useState<DeliveryServiceabilityResponse | null>(null)

  const runCheck = async (targetPin: string) => {
    const cleanPin = targetPin.replace(/\D/g, '').slice(0, 6)
    setErrorMsg('')

    if (!/^[1-9]\d{5}$/.test(cleanPin)) {
      setResult(null)
      setErrorMsg('Please enter a valid 6-digit pincode to check delivery options.')
      return
    }

    setChecking(true)
    try {
      const data = await checkDeliveryServiceability(cleanPin)
      setResult(data)
      if (!data.serviceable) {
        setErrorMsg(data.message || `Sorry, delivery is currently unavailable for pincode ${cleanPin}.`)
      } else if (typeof window !== 'undefined') {
        localStorage.setItem(PINCODE_STORAGE_KEY, cleanPin)
      }
    } catch (err: any) {
      setResult(null)
      setErrorMsg(
        err?.response?.data?.message ||
          'Unable to check pincode right now. You can verify delivery at checkout.'
      )
    } finally {
      setChecking(false)
    }
  }

  useEffect(() => {
    if (typeof window === 'undefined') return
    const saved = localStorage.getItem(PINCODE_STORAGE_KEY)
    if (saved && /^[1-9]\d{5}$/.test(saved)) {
      setPincode(saved)
      void runCheck(saved)
    }
  }, [])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void runCheck(pincode)
  }

  const freeThreshold = result?.shippingInfo?.freeShippingAbove ?? 500
  const standardFee = result?.shippingInfo?.standardFee ?? 50
  const qualifiesForFreeShipping = orderAmount >= freeThreshold

  return (
    <div className="rounded-2xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[#14231d]">
            Check Delivery Details
          </h3>
          <p className="text-[11px] sm:text-xs text-muted-foreground">
            Enter pincode for dispatch &amp; estimated delivery date
          </p>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#e9f5ef] text-[#1a5f48]">
          <Truck className="w-3 h-3" />
          Pan-India
        </span>
      </div>

      {/* Pincode Check Input */}
      <form onSubmit={handleSubmit} className="space-y-2">
        <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white pl-3 pr-1.5 py-1.5 focus-within:border-[#1a5f48] focus-within:ring-2 focus-within:ring-[#1a5f48]/15 transition-all">
          <MapPin className="w-4 h-4 text-gray-500 shrink-0" />
          <input
            type="tel"
            inputMode="numeric"
            maxLength={6}
            value={pincode}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 6)
              setPincode(digits)
              if (errorMsg) setErrorMsg('')
            }}
            placeholder="Enter Pincode (e.g. 110001)"
            aria-label="Enter 6-digit delivery pincode"
            className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm font-medium text-foreground placeholder:text-gray-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={checking}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-60 ${
              pincode.length === 6
                ? 'bg-[#1a5f48] text-white hover:bg-[#144a38]'
                : 'bg-[#eef4f1] text-[#1a5f48] hover:bg-[#e1ede7]'
            }`}
          >
            {checking ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Checking
              </span>
            ) : (
              'Check'
            )}
          </button>
        </div>

        {errorMsg && (
          <p className="flex items-start gap-1.5 text-xs font-medium text-red-600 pt-0.5">
            <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </p>
        )}

        {result?.serviceable && !errorMsg && (
          <div className="rounded-xl bg-[#f2f9f5] border border-[#cde8d9] p-3 text-xs space-y-1">
            <div className="flex items-center justify-between gap-2 font-bold text-[#14523c]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#1a5f48] shrink-0" />
                {result.city || result.state
                  ? `Delivering to ${[result.city, result.state].filter(Boolean).join(', ')} (${result.pincode})`
                  : `Delivering to Pincode ${result.pincode}`}
              </span>
            </div>
            <p className="text-[#1f4d3b] font-medium pl-5">
              Estimated delivery by{' '}
              <span className="font-bold">
                {result.estimatedDateRange || result.estimatedDays || '3-5 business days'}
              </span>
              {result.estimatedDays ? ` (${result.estimatedDays})` : ''}
            </p>
            <p className="text-[#4a6b5d] pl-5">
              {qualifiesForFreeShipping
                ? 'Free Express Prepaid Delivery unlocked on this order'
                : `₹${standardFee} standard shipping (Free delivery above ₹${freeThreshold})`}
            </p>
          </div>
        )}
      </form>

      {/* 3-Column Trust Highlights (Fast Delivery, 100% Original Ayurvedic, Easy Returns & Replacement) */}
      <div className="grid grid-cols-3 divide-x divide-dashed divide-gray-200 pt-1">
        <div className="flex flex-col items-center text-center px-1.5 sm:px-2 gap-1.5">
          <div className="w-8 h-8 rounded-lg bg-[#e8f5ef] text-[#1a5f48] flex items-center justify-center">
            <Truck className="w-4 h-4" />
          </div>
          <span className="text-[11px] sm:text-xs font-semibold text-gray-700 leading-tight">
            Fast On-time Deliveries
          </span>
        </div>

        <div className="flex flex-col items-center text-center px-1.5 sm:px-2 gap-1.5">
          <div className="w-8 h-8 rounded-lg bg-[#e8f5ef] text-[#1a5f48] flex items-center justify-center">
            <BadgeCheck className="w-4 h-4" />
          </div>
          <span className="text-[11px] sm:text-xs font-semibold text-gray-700 leading-tight">
            100% Original Ayurvedic &amp; Natural
          </span>
        </div>

        <div className="flex flex-col items-center text-center px-1.5 sm:px-2 gap-1.5">
          <div className="w-8 h-8 rounded-lg bg-[#e8f5ef] text-[#1a5f48] flex items-center justify-center">
            <RefreshCw className="w-4 h-4" />
          </div>
          <span className="text-[11px] sm:text-xs font-semibold text-gray-700 leading-tight">
            Easy Returns &amp; Replacement
          </span>
        </div>
      </div>

      {/* Bottom Authenticity & Replacement Strip */}
      <div className="rounded-xl bg-[#eef6f2] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11px] sm:text-xs">
        <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#143d2e]">
          <ShieldCheck className="w-4 h-4 text-[#1a5f48] shrink-0" />
          100% Pure &amp; Natural • Lab Tested
        </span>
        <Link
          href="/refund-policy"
          className="inline-flex items-center gap-1 font-bold text-[#1a5f48] hover:underline shrink-0"
        >
          Return Policy
          <Info className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  )
}
