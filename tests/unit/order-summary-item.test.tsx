import React from 'react'
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { OrderSummaryItemRow } from '@/components/order-summary-item'

describe('OrderSummaryItemRow', () => {
  it('renders product thumbnail, quantity badge, unit price, and subtotal', () => {
    render(
      <OrderSummaryItemRow
        productName="A2 Gir Cow Ghee"
        size="1000ml"
        price={1650}
        quantity={2}
        image="https://images.unsplash.com/ghee.jpg"
      />
    )

    const img = screen.getByRole('img', { name: 'A2 Gir Cow Ghee' }) as HTMLImageElement
    expect(img.src).toContain('https://images.unsplash.com/ghee.jpg')
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('A2 Gir Cow Ghee')).toBeInTheDocument()
    expect(screen.getByText('₹3,300')).toBeInTheDocument()
  })

  it('falls back to /placeholder.svg when image is missing or fails to load', () => {
    render(
      <OrderSummaryItemRow
        productName="Shatavari Pak"
        size="500g"
        price={750}
        quantity={1}
        image="https://broken.invalid/img.png"
      />
    )

    const img = screen.getByRole('img', { name: 'Shatavari Pak' }) as HTMLImageElement
    fireEvent.error(img)
    expect(img.src).toContain('/placeholder.svg')
  })
})
