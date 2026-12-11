'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getOrderById } from '@/app/api/api-service'
import { extractProductImageUrl } from '@/lib/products'
import {
    ArrowLeft,
    Package,
    MapPin,
    Receipt,
    Truck,
    Banknote,
    CreditCard,
    Check,
    Copy,
    Phone,
    XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'

const PROGRESS_STEPS = ['Placed', 'Confirmed', 'Shipped', 'Delivered']

function getProgressStepIndex(status: string): number {
    const s = status.toLowerCase()
    if (s.includes('cancel')) return -1
    if (s.includes('deliver')) return 3
    if (s.includes('ship') || s.includes('transit') || s.includes('dispatch') || s.includes('out for')) return 2
    if (s.includes('confirm') || s.includes('manifest') || s.includes('pack') || s.includes('process') || s.includes('paid')) return 1
    return 0
}

export default function OrderDetailsPage() {
    const params = useParams()
    const router = useRouter()
    const orderId = params.id as string
    const [order, setOrder] = useState<any>(null)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        const fetchOrder = async () => {
            if (!orderId) return
            try {
                const data = await getOrderById(orderId)
                setOrder(data)
            } catch (error) {
                console.error('Failed to fetch order details:', error)
                toast.error('Failed to load order details')
                router.push('/profile/orders')
            } finally {
                setIsLoading(false)
            }
        }
        fetchOrder()
    }, [orderId, router])

    if (isLoading) {
        return (
            <div className="space-y-4 animate-pulse">
                <div className="h-12 w-48 bg-gray-200 rounded-xl" />
                <div className="h-32 bg-white rounded-2xl border border-gray-200/80" />
                <div className="h-44 bg-white rounded-2xl border border-gray-200/80" />
            </div>
        )
    }

    if (!order) return null

    const statusStr = order.delhiveryShipmentStatus || order.orderStatus || order.status || 'processing'
    const displayStatus = statusStr.charAt(0).toUpperCase() + statusStr.slice(1).toLowerCase()
    const orderStatusStr = order.orderStatus
        ? order.orderStatus.charAt(0).toUpperCase() + order.orderStatus.slice(1).toLowerCase()
        : null
    const dateStr = order.createdAt
        ? new Date(order.createdAt).toLocaleString('en-IN', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
          })
        : 'Unknown Date'
    const displayOrderId = order.customOrderId
        ? `#${order.customOrderId}`
        : order.cashfreeOrderId || `#ORD-${order._id?.slice(-6) || '0000'}`
    const waybill = order.delhiveryWaybill || order.shipmentWaybill
    const isCod = String(order.paymentMethod || '').toUpperCase() === 'COD'
    const paymentStatusRaw = String(order.paymentStatus || 'pending').toLowerCase()
    const paymentStatusLabel =
        isCod && paymentStatusRaw === 'pending'
            ? 'Pay on Delivery'
            : paymentStatusRaw.charAt(0).toUpperCase() + paymentStatusRaw.slice(1)
    const subtotal =
        typeof order.subtotal === 'number'
            ? order.subtotal
            : (order.products || []).reduce(
                  (sum: number, item: any) =>
                      sum + (Number(item.priceSnapshot) || 0) * (Number(item.quantity) || 1),
                  0
              )
    const shippingFee = Number(order.shippingFee) || 0
    const codFee = Number(order.codFee) || 0
    const discountAmount = Number(order.discountAmount) || 0
    const totalItemCount =
        order.products?.reduce((sum: number, i: any) => sum + (Number(i.quantity) || 1), 0) || 0
    const trackingHistory = Array.isArray(order.trackingHistory)
        ? [...order.trackingHistory].sort(
              (a, b) =>
                  new Date(b.statusDateTime || b.createdAt || 0).getTime() -
                  new Date(a.statusDateTime || a.createdAt || 0).getTime()
          )
        : []
    const stepIndex = getProgressStepIndex(displayStatus)
    const isCancelled = stepIndex === -1
    const canTrack =
        Boolean(waybill) ||
        ['Shipped', 'Transit', 'In transit', 'Manifested', 'Confirmed'].includes(displayStatus)

    const handleCopyWaybill = async () => {
        if (!waybill) return
        try {
            await navigator.clipboard.writeText(waybill)
            toast.success('Waybill ID copied')
        } catch {
            toast.error('Could not copy waybill ID')
        }
    }

    return (
        <div className="space-y-4 sm:space-y-6">
            {/* App-style Top Back Bar */}
            <div className="flex items-center justify-between gap-3">
                <Link
                    href="/profile/orders"
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white md:bg-[#f4faf7] border border-gray-200/80 text-xs sm:text-sm font-semibold text-[#143d2e] hover:bg-[#e9f5ef] active:scale-95 transition-all shadow-xs"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Orders
                </Link>
                <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                        displayStatus === 'Delivered'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : ['Shipped', 'Transit', 'In transit'].includes(displayStatus)
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : isCancelled
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : 'bg-[#e9f5ef] text-[#1a5f48] border-[#cde8d9]'
                    }`}
                >
                    {displayStatus}
                </span>
            </div>

            {/* Order Hero Summary + Stepper Card */}
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs p-4 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-lg sm:text-2xl font-serif font-bold text-[#143d2e] break-all">
                                Order {displayOrderId}
                            </h1>
                            <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                    isCod
                                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                                        : 'bg-[#e9f5ef] text-[#1a5f48] border-[#cde8d9]'
                                }`}
                            >
                                {isCod ? (
                                    <Banknote className="h-3 w-3" />
                                ) : (
                                    <CreditCard className="h-3 w-3" />
                                )}
                                {isCod ? 'COD' : 'Prepaid'}
                            </span>
                        </div>
                        <p className="text-xs sm:text-sm text-gray-500 mt-1">Placed on {dateStr}</p>
                    </div>

                    {canTrack && (
                        <Link
                            href={`/track-order?orderId=${encodeURIComponent(order.customOrderId || order.orderId || order._id)}`}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold text-white bg-[#1a5f48] hover:bg-[#144a38] active:scale-95 transition-all shadow-sm"
                        >
                            <Truck className="h-4 w-4" />
                            Track Live Shipment
                        </Link>
                    )}
                </div>

                {/* Visual 4-Step Delivery Stepper */}
                {isCancelled ? (
                    <div className="flex items-center gap-2.5 rounded-xl bg-red-50 border border-red-200 px-3.5 py-3 text-xs sm:text-sm font-semibold text-red-700">
                        <XCircle className="w-4 h-4 shrink-0" />
                        This order has been cancelled.
                    </div>
                ) : (
                    <div className="pt-2">
                        <div className="grid grid-cols-4 gap-1 relative">
                            {PROGRESS_STEPS.map((label, idx) => {
                                const completed = idx <= stepIndex
                                const isCurrent = idx === stepIndex
                                return (
                                    <div key={label} className="flex flex-col items-center relative">
                                        {idx > 0 && (
                                            <div
                                                className={`absolute top-3.5 -left-1/2 w-full h-0.5 ${
                                                    idx <= stepIndex ? 'bg-[#1a5f48]' : 'bg-gray-200'
                                                }`}
                                            />
                                        )}
                                        <span
                                            className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold transition-colors ${
                                                completed
                                                    ? 'bg-[#1a5f48] text-white'
                                                    : 'bg-gray-100 text-gray-400 border border-gray-200'
                                            } ${isCurrent ? 'ring-4 ring-[#1a5f48]/15' : ''}`}
                                        >
                                            {completed ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                                        </span>
                                        <span
                                            className={`mt-1.5 text-[10px] sm:text-xs font-semibold text-center ${
                                                completed ? 'text-[#143d2e]' : 'text-gray-400'
                                            }`}
                                        >
                                            {label}
                                        </span>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}

                {waybill && (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-[#f7faf8] border border-gray-200/80 px-3.5 py-2.5">
                        <div className="min-w-0">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                Waybill / AWB Number
                            </p>
                            <p className="text-xs sm:text-sm font-mono font-bold text-[#143d2e] truncate">
                                {waybill}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={handleCopyWaybill}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-gray-200 text-xs font-semibold text-gray-700 hover:border-[#1a5f48] active:scale-95 transition-all shrink-0 cursor-pointer"
                        >
                            <Copy className="w-3.5 h-3.5" />
                            Copy
                        </button>
                    </div>
                )}
            </div>

            {/* Items Ordered Card */}
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs overflow-hidden">
                <div className="px-4 sm:px-6 py-3.5 border-b border-gray-100 flex items-center justify-between">
                    <h2 className="text-sm sm:text-base font-bold text-gray-900 flex items-center gap-2">
                        <Package className="h-4 w-4 text-[#1a5f48]" />
                        Items Ordered
                    </h2>
                    <span className="text-xs font-semibold text-gray-500">
                        {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'}
                    </span>
                </div>

                <div className="divide-y divide-gray-100">
                    {order.products?.map((item: any, idx: number) => {
                        const prod = item.productId || {}
                        const unitPrice = Number(item.priceSnapshot) || 0
                        const qty = Number(item.quantity) || 1
                        const extractedImg = extractProductImageUrl(prod)
                        const imgSrc = extractedImg !== '/placeholder.svg' ? extractedImg : undefined
                        return (
                            <div key={idx} className="flex items-center justify-between gap-3 p-4 sm:px-6">
                                <div className="flex items-center gap-3 min-w-0">
                                    {imgSrc && (
                                        <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-[#f7faf8] border border-gray-200/80 shrink-0">
                                            <img
                                                src={imgSrc}
                                                alt={prod.name || 'Product'}
                                                onError={(e) => {
                                                    e.currentTarget.onerror = null
                                                    e.currentTarget.parentElement?.classList.add('hidden')
                                                }}
                                                className="w-full h-full object-contain rounded-xl p-1"
                                            />
                                            <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#1a5f48] text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                                                {qty}
                                            </span>
                                        </div>
                                    )}
                                    <div className="min-w-0">
                                        {prod.slug ? (
                                            <Link
                                                href={`/products/${prod.slug}`}
                                                className="font-semibold text-xs sm:text-sm text-gray-900 hover:text-[#1a5f48] transition-colors line-clamp-2"
                                            >
                                                {prod.name || 'Product'}
                                            </Link>
                                        ) : (
                                            <p className="font-semibold text-xs sm:text-sm text-gray-900 line-clamp-2">
                                                {prod.name || 'Product'}
                                            </p>
                                        )}
                                        <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5">
                                            ₹{unitPrice.toLocaleString('en-IN')} × {qty}
                                        </p>
                                    </div>
                                </div>
                                <p className="font-bold text-sm sm:text-base text-[#143d2e] text-right shrink-0">
                                    ₹{(unitPrice * qty).toLocaleString('en-IN')}
                                </p>
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Shipping Address + Payment Breakdown Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
                {order.addressSnapshot && (
                    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs p-4 sm:p-6">
                        <h2 className="text-sm sm:text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-[#1a5f48]" />
                            Delivery Address
                        </h2>
                        <div className="text-xs sm:text-sm text-gray-600 space-y-1 leading-relaxed">
                            <p className="font-bold text-gray-900 text-sm sm:text-base">
                                {order.addressSnapshot.fullName}
                            </p>
                            {order.addressSnapshot.addressLine && <p>{order.addressSnapshot.addressLine}</p>}
                            {order.addressSnapshot.landmark && <p>{order.addressSnapshot.landmark}</p>}
                            <p>
                                {[order.addressSnapshot.city, order.addressSnapshot.state]
                                    .filter(Boolean)
                                    .join(', ')}
                                {order.addressSnapshot.pincode ? ` - ${order.addressSnapshot.pincode}` : ''}
                            </p>
                            <p>{order.addressSnapshot.country || 'India'}</p>
                            {order.addressSnapshot.phone && (
                                <p className="pt-2 inline-flex items-center gap-1.5 font-semibold text-gray-800">
                                    <Phone className="w-3.5 h-3.5 text-[#1a5f48]" />
                                    {order.addressSnapshot.phone}
                                </p>
                            )}
                        </div>
                    </div>
                )}

                <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs p-4 sm:p-6">
                    <h2 className="text-sm sm:text-base font-bold text-gray-900 mb-3.5 flex items-center gap-2">
                        <Receipt className="h-4 w-4 text-[#1a5f48]" />
                        Payment Summary
                    </h2>
                    <div className="space-y-2.5 text-xs sm:text-sm">
                        <div className="flex justify-between gap-2">
                            <span className="text-gray-500">Payment Method</span>
                            <span className="text-gray-900 font-semibold text-right">
                                {isCod ? 'Cash on Delivery (COD)' : 'Online Payment'}
                            </span>
                        </div>
                        <div className="flex justify-between gap-2">
                            <span className="text-gray-500">Payment Status</span>
                            <span
                                className={`font-bold ${
                                    paymentStatusRaw === 'paid'
                                        ? 'text-emerald-700'
                                        : paymentStatusRaw === 'failed'
                                          ? 'text-red-600'
                                          : 'text-amber-700'
                                }`}
                            >
                                {paymentStatusLabel}
                            </span>
                        </div>
                        {orderStatusStr && (
                            <div className="flex justify-between gap-2">
                                <span className="text-gray-500">Order Status</span>
                                <span className="text-gray-900 font-semibold">{orderStatusStr}</span>
                            </div>
                        )}
                        {order.cashfreePaymentId && (
                            <div className="flex justify-between gap-2">
                                <span className="text-gray-500 shrink-0">Payment ID</span>
                                <span className="text-gray-900 font-mono text-[11px] sm:text-xs truncate">
                                    {order.cashfreePaymentId}
                                </span>
                            </div>
                        )}

                        <div className="pt-3 mt-3 border-t border-gray-100 space-y-2">
                            <div className="flex justify-between">
                                <span className="text-gray-500">Subtotal</span>
                                <span className="text-gray-900 font-medium">
                                    ₹{subtotal.toLocaleString('en-IN')}
                                </span>
                            </div>
                            {discountAmount > 0 && (
                                <div className="flex justify-between">
                                    <span className="text-gray-500">
                                        Discount{order.couponCode ? ` (${order.couponCode})` : ''}
                                    </span>
                                    <span className="text-[#1a5f48] font-bold">
                                        -₹{discountAmount.toLocaleString('en-IN')}
                                    </span>
                                </div>
                            )}
                            <div className="flex justify-between">
                                <span className="text-gray-500">Shipping</span>
                                <span
                                    className={
                                        shippingFee > 0 ? 'text-gray-900 font-medium' : 'text-[#1a5f48] font-bold'
                                    }
                                >
                                    {shippingFee > 0 ? `₹${shippingFee.toLocaleString('en-IN')}` : 'FREE'}
                                </span>
                            </div>
                            {codFee > 0 && (
                                <div className="flex justify-between">
                                    <span className="text-gray-500">COD Charge</span>
                                    <span className="text-gray-900 font-medium">
                                        ₹{codFee.toLocaleString('en-IN')}
                                    </span>
                                </div>
                            )}
                        </div>

                        <div className="pt-3 mt-3 border-t border-gray-200 flex justify-between items-baseline">
                            <span className="font-bold text-gray-900 text-sm sm:text-base">
                                {isCod && paymentStatusRaw === 'pending' ? 'Payable on Delivery' : 'Total Paid'}
                            </span>
                            <span className="font-extrabold text-lg sm:text-xl text-[#143d2e]">
                                ₹{(order.totalAmount || 0).toLocaleString('en-IN')}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Shipment Updates Timeline */}
            {trackingHistory.length > 0 && (
                <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs p-4 sm:p-6">
                    <h2 className="text-sm sm:text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <Truck className="h-4 w-4 text-[#1a5f48]" />
                        Shipment Updates
                    </h2>
                    <div className="space-y-4">
                        {trackingHistory.map((event: any, idx: number) => {
                            const eventTime = event.statusDateTime || event.createdAt
                            const formattedTime = eventTime
                                ? new Date(eventTime).toLocaleString('en-IN', {
                                      day: 'numeric',
                                      month: 'short',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                  })
                                : ''
                            return (
                                <div key={idx} className="flex gap-3">
                                    <div className="flex flex-col items-center">
                                        <div
                                            className={`w-3 h-3 rounded-full mt-1 ${
                                                idx === 0
                                                    ? 'bg-[#1a5f48] ring-4 ring-[#1a5f48]/15'
                                                    : 'bg-gray-300'
                                            }`}
                                        />
                                        {idx < trackingHistory.length - 1 && (
                                            <div className="w-0.5 flex-1 bg-gray-200 my-1" />
                                        )}
                                    </div>
                                    <div className="pb-2 flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                                            <p className="font-bold text-xs sm:text-sm text-gray-900">
                                                {event.status || 'Update'}
                                            </p>
                                            {formattedTime && (
                                                <span className="text-[11px] text-gray-500">{formattedTime}</span>
                                            )}
                                        </div>
                                        {event.instructions && (
                                            <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                                                {event.instructions}
                                            </p>
                                        )}
                                        {event.location && (
                                            <p className="text-[11px] text-gray-500 mt-0.5">{event.location}</p>
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}
        </div>
    )
}
