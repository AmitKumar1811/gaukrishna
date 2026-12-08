'use client'

import React from 'react'

interface OrderSummaryItemRowProps {
  productName: string
  size: string
  price: number
  quantity: number
  image?: string
}

/** Shared compact line-item row with thumbnail and quantity pill for Cart and Checkout summaries. */
export function OrderSummaryItemRow({
  productName,
  size,
  price,
  quantity,
  image,
}: OrderSummaryItemRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm pt-1.5">
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative w-12 h-12 rounded-xl border border-gray-200/80 bg-[#f7faf8] shrink-0 overflow-visible">
          <img
            src={image || '/placeholder.svg'}
            alt={productName}
            onError={(e) => {
              e.currentTarget.onerror = null
              e.currentTarget.src = '/placeholder.svg'
            }}
            className="w-full h-full object-contain rounded-xl p-1"
          />
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#1a5f48] text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
            {quantity}
          </span>
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-gray-900 leading-snug line-clamp-2">
            {productName}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {size} · ₹{price.toLocaleString()} × {quantity}
          </p>
        </div>
      </div>
      <span className="font-bold text-gray-900 shrink-0">
        ₹{(price * quantity).toLocaleString()}
      </span>
    </div>
  )
}
