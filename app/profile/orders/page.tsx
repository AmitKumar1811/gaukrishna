'use client'

import { useEffect, useState } from 'react'
import { getOrders } from '@/app/api/user-service'
import { extractProductImageUrl } from '@/lib/products'
import {
    Loader2,
    Package,
    ChevronRight,
    Truck,
    ShoppingBag,
    ArrowRight,
    Banknote,
    CreditCard,
} from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'

interface OrderItem {
    name: string
    quantity: number
    price?: number
    image?: string
}

interface Order {
    orderId: string
    rawTrackRef: string
    _id: string
    date: string
    status: string
    paymentMethod: string
    waybill: string | null
    total: string
    items: OrderItem[]
}

function getStatusPillStyle(status: string) {
    const s = status.toLowerCase()
    if (s.includes('deliver')) {
        return { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' }
    }
    if (s.includes('ship') || s.includes('transit') || s.includes('manifest')) {
        return { bg: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-500' }
    }
    if (s.includes('cancel') || s.includes('fail')) {
        return { bg: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-500' }
    }
    if (s.includes('confirm') || s.includes('paid')) {
        return { bg: 'bg-[#e9f5ef] text-[#1a5f48] border-[#cde8d9]', dot: 'bg-[#1a5f48]' }
    }
    return { bg: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500' }
}

export default function OrderPage() {
    const [orders, setOrders] = useState<Order[]>([])
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        const fetchOrders = async () => {
            try {
                const data = await getOrders()
                const mappedOrders: Order[] = (Array.isArray(data) ? data : []).map((order: any) => {
                    const statusStr =
                        order.delhiveryShipmentStatus || order.orderStatus || order.status || 'processing'
                    const displayStatus =
                        statusStr.charAt(0).toUpperCase() + statusStr.slice(1).toLowerCase()
                    const mappedItems: OrderItem[] =
                        Array.isArray(order.items) && order.items.length > 0
                            ? order.items.map((i: any) => {
                                  const resolved = i.image && i.image !== '/placeholder.svg' ? String(i.image) : undefined
                                  return {
                                      name: i.name || 'Product',
                                      quantity: Number(i.quantity) || 1,
                                      price: Number(i.price) || undefined,
                                      image: resolved,
                                  }
                              })
                            : Array.isArray(order.products)
                              ? order.products.map((p: any) => {
                                    const extracted = extractProductImageUrl(p.productId || p)
                                    return {
                                        name: p.productId?.name || p.name || 'Product',
                                        quantity: Number(p.quantity) || 1,
                                        price: Number(p.priceSnapshot) || undefined,
                                        image: extracted !== '/placeholder.svg' ? extracted : undefined,
                                    }
                                })
                              : []
                    const rawTotal =
                        typeof order.totalAmount === 'number'
                            ? `₹${order.totalAmount.toLocaleString('en-IN')}`
                            : order.total || '₹0'
                    return {
                        orderId: order.customOrderId
                            ? `#${order.customOrderId}`
                            : order.orderId || `#ORD-${order._id?.slice(-6) || '0000'}`,
                        rawTrackRef: order.customOrderId || order.orderId || order._id,
                        _id: order._id,
                        date:
                            order.date ||
                            (order.createdAt
                                ? new Date(order.createdAt).toLocaleDateString('en-IN', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                  })
                                : ''),
                        status: displayStatus,
                        paymentMethod: String(order.paymentMethod || 'PREPAID').toUpperCase(),
                        waybill: order.delhiveryWaybill || order.shipmentWaybill || null,
                        total: rawTotal,
                        items: mappedItems,
                    }
                })
                setOrders(mappedOrders)
            } catch (error) {
                console.error('Failed to fetch orders:', error)
                toast.error('Failed to load orders')
            } finally {
                setIsLoading(false)
            }
        }

        fetchOrders()
    }, [])

    if (isLoading) {
        return (
            <div className="space-y-3.5">
                <div className="hidden md:block h-8 w-44 rounded-lg bg-gray-200 animate-pulse mb-4" />
                {[1, 2, 3].map((i) => (
                    <div
                        key={i}
                        className="bg-white rounded-2xl border border-gray-200/80 p-4 space-y-3 animate-pulse"
                    >
                        <div className="flex justify-between">
                            <div className="h-4 w-32 bg-gray-200 rounded" />
                            <div className="h-5 w-20 bg-gray-200 rounded-full" />
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-gray-200 rounded-xl" />
                            <div className="flex-1 space-y-2">
                                <div className="h-3.5 w-3/4 bg-gray-200 rounded" />
                                <div className="h-3 w-1/3 bg-gray-100 rounded" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        )
    }

    return (
        <div className="space-y-4 md:space-y-6">
            <div className="flex items-center justify-between px-0.5 md:px-0">
                <div>
                    <h1 className="text-lg sm:text-2xl font-serif font-bold text-[#143d2e]">
                        Order History
                    </h1>
                    <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                        {orders.length} {orders.length === 1 ? 'order' : 'orders'} placed
                    </p>
                </div>
            </div>

            {orders.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-200/80 p-8 sm:p-12 text-center shadow-xs space-y-4">
                    <div className="w-14 h-14 rounded-2xl bg-[#e9f5ef] text-[#1a5f48] flex items-center justify-center mx-auto">
                        <ShoppingBag className="w-7 h-7" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">No orders yet</h2>
                        <p className="text-xs sm:text-sm text-gray-500 mt-1">
                            Your pure A2 Ghee &amp; Ayurvedic orders will appear here.
                        </p>
                    </div>
                    <Link
                        href="/products"
                        className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#1a5f48] text-white text-sm font-bold hover:bg-[#144a38] transition-colors shadow-sm"
                    >
                        Start Shopping
                        <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>
            ) : (
                <div className="space-y-3.5 sm:space-y-4">
                    {orders.map((order) => {
                        const statusStyle = getStatusPillStyle(order.status)
                        const isCod = order.paymentMethod === 'COD'
                        const isTrackable =
                            Boolean(order.waybill) ||
                            ['shipped', 'transit', 'in transit', 'manifested', 'confirmed'].includes(
                                order.status.toLowerCase()
                            )
                        const previewItems = order.items.slice(0, 2)
                        const extraCount = Math.max(0, order.items.length - previewItems.length)

                        return (
                            <div
                                key={order._id || order.orderId}
                                className="bg-white border border-gray-200/80 rounded-2xl shadow-xs overflow-hidden hover:border-[#1a5f48]/30 transition-all"
                            >
                                {/* Top Card Header */}
                                <Link
                                    href={`/profile/orders/${order._id}`}
                                    className="block px-4 py-3.5 bg-[#f7faf8]/80 border-b border-gray-100 active:bg-gray-100/70 transition-colors"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-bold rounded-full border ${statusStyle.bg}`}
                                        >
                                            <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                                            {order.status}
                                        </span>
                                        <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                                            {order.date}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2 mt-2">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <span className="font-mono font-bold text-xs sm:text-sm text-[#143d2e] truncate">
                                                {order.orderId}
                                            </span>
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-gray-200 text-[10px] font-bold text-gray-600 shrink-0">
                                                {isCod ? (
                                                    <Banknote className="w-3 h-3 text-amber-600" />
                                                ) : (
                                                    <CreditCard className="w-3 h-3 text-[#1a5f48]" />
                                                )}
                                                {isCod ? 'COD' : 'Prepaid'}
                                            </span>
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                                    </div>
                                </Link>

                                {/* Items Preview */}
                                <Link href={`/profile/orders/${order._id}`} className="block px-4 py-3.5 space-y-2.5">
                                    {previewItems.length > 0 ? (
                                        previewItems.map((item, idx) => (
                                            <div key={idx} className="flex items-center gap-3">
                                                {item.image && (
                                                    <div className="w-12 h-12 rounded-xl bg-[#f7faf8] border border-gray-200/80 overflow-hidden shrink-0 flex items-center justify-center">
                                                        <img
                                                            src={item.image}
                                                            alt={item.name}
                                                            onError={(e) => {
                                                                e.currentTarget.onerror = null
                                                                e.currentTarget.parentElement?.classList.add('hidden')
                                                            }}
                                                            className="w-full h-full object-contain p-1"
                                                        />
                                                    </div>
                                                )}
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-xs sm:text-sm font-semibold text-gray-900 line-clamp-1">
                                                        {item.name}
                                                    </p>
                                                    <p className="text-[11px] text-gray-500 mt-0.5">
                                                        Qty: {item.quantity}
                                                        {item.price ? ` · ₹${item.price.toLocaleString('en-IN')}` : ''}
                                                    </p>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="flex items-center gap-2 text-xs text-gray-500">
                                            <Package className="w-4 h-4 text-gray-400" />
                                            <span>Order items</span>
                                        </div>
                                    )}
                                    {extraCount > 0 && (
                                        <p className="text-[11px] font-semibold text-[#1a5f48]">
                                            +{extraCount} more {extraCount === 1 ? 'item' : 'items'}
                                        </p>
                                    )}
                                </Link>

                                {/* Bottom Total + App Touch Actions */}
                                <div className="px-4 py-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 bg-white">
                                    <div>
                                        <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                            Total Paid
                                        </p>
                                        <p className="text-base sm:text-lg font-extrabold text-[#143d2e] leading-tight">
                                            {order.total}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {isTrackable && (
                                            <Link
                                                href={`/track-order?orderId=${encodeURIComponent(order.rawTrackRef)}`}
                                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold text-[#1a5f48] bg-[#e9f5ef] hover:bg-[#d8eee3] active:scale-95 transition-all"
                                            >
                                                <Truck className="w-3.5 h-3.5" />
                                                Track
                                            </Link>
                                        )}
                                        {order.status.toLowerCase() === 'delivered' && (
                                            <Link
                                                href="/products"
                                                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-xs font-bold text-[#1a5f48] border border-[#1a5f48]/30 hover:bg-[#f4faf7] active:scale-95 transition-all"
                                            >
                                                Buy Again
                                            </Link>
                                        )}
                                        <Link
                                            href={`/profile/orders/${order._id}`}
                                            className="inline-flex items-center gap-1 px-4 py-2 rounded-full text-xs font-bold text-white bg-[#1a5f48] hover:bg-[#144a38] active:scale-95 transition-all shadow-xs"
                                        >
                                            Details
                                            <ChevronRight className="w-3.5 h-3.5" />
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
