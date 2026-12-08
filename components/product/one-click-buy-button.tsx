'use client'

import React from 'react'
import { ChevronRight, Loader2, ShieldCheck } from 'lucide-react'

interface OneClickBuyButtonProps {
  onClick: () => void
  disabled?: boolean
  loading?: boolean
  label?: string
  loadingLabel?: string
  className?: string
}

export function OneClickBuyButton({
  onClick,
  disabled = false,
  loading = false,
  label = 'BUY NOW',
  loadingLabel = 'OPENING CHECKOUT...',
  className = '',
}: OneClickBuyButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      className={`group relative w-full min-h-[54px] px-5 py-2.5 rounded-full bg-[#0f241d] hover:bg-[#143328] active:scale-[0.995] text-white shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${className}`}
    >
      <div className="flex items-center justify-center gap-2.5 sm:gap-3">
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin text-emerald-300" />
            <span className="text-xs sm:text-sm font-extrabold tracking-wider uppercase">
              {loadingLabel}
            </span>
          </>
        ) : (
          <>
            <span className="text-sm sm:text-[15px] font-extrabold tracking-wider uppercase">
              {label}
            </span>

            {/* Overlapping Google Pay, PhonePe & Paytm/UPI circular icons */}
            <span className="flex items-center -space-x-1.5" aria-hidden="true">
              {/* Google Pay */}
              <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white border border-gray-200 shadow-xs flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
                  <path
                    d="M20.28 12.2c0-.64-.06-1.26-.17-1.85H12v3.5h4.64a3.96 3.96 0 0 1-1.72 2.6v2.16h2.78c1.63-1.5 2.58-3.7 2.58-6.41Z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 20.65c2.33 0 4.29-.77 5.72-2.09l-2.78-2.16c-.77.52-1.76.83-2.94.83-2.26 0-4.18-1.53-4.86-3.58H4.27v2.22A8.64 8.64 0 0 0 12 20.65Z"
                    fill="#34A853"
                  />
                  <path
                    d="M7.14 13.65a5.2 5.2 0 0 1 0-3.3V8.13H4.27a8.65 8.65 0 0 0 0 7.74l2.87-2.22Z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 6.77c1.27 0 2.41.44 3.31 1.3l2.48-2.48C16.28 4.19 14.32 3.35 12 3.35A8.64 8.64 0 0 0 4.27 8.13l2.87 2.22c.68-2.05 2.6-3.58 4.86-3.58Z"
                    fill="#EA4335"
                  />
                </svg>
              </span>

              {/* PhonePe */}
              <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#5f259f] border border-white shadow-xs flex items-center justify-center">
                <span className="text-[11px] sm:text-xs font-extrabold text-white leading-none">
                  पे
                </span>
              </span>

              {/* Paytm / UPI */}
              <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white border border-gray-200 shadow-xs flex items-center justify-center">
                <span className="text-[7px] sm:text-[8px] font-black tracking-tighter leading-none">
                  <span className="text-[#002970]">Pay</span>
                  <span className="text-[#00baf2]">tm</span>
                </span>
              </span>
            </span>

            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-white/90 transition-transform duration-200 group-hover:translate-x-0.5" />
          </>
        )}
      </div>

      {/* Subtle Cashfree badge in bottom-right */}
      {!loading && (
        <span className="hidden sm:inline-flex items-center gap-1 absolute bottom-1 right-4 text-[9px] font-medium text-white/65 tracking-wide">
          <ShieldCheck className="w-2.5 h-2.5 text-emerald-300" />
          Cashfree 1-Click
        </span>
      )}
    </button>
  )
}
