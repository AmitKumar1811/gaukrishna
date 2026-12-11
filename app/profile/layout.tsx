'use client'

import Link from 'next/link'
import { User, Package, MapPin, Heart, LogOut } from 'lucide-react'
import { Footer } from '@/components/footer'
import { useRouter, usePathname } from 'next/navigation'
import { useDispatch } from 'react-redux'
import { logout } from '@/lib/features/authSlice'
import { logoutUser } from '@/app/api/auth-service'
import { toast } from 'sonner'

const sidebarNavItems = [
    {
        title: 'Account Details',
        shortTitle: 'Profile',
        href: '/profile',
        icon: User,
    },
    {
        title: 'Order history',
        shortTitle: 'Orders',
        href: '/profile/orders',
        icon: Package,
    },
    {
        title: 'Addresses',
        shortTitle: 'Addresses',
        href: '/profile/addresses',
        icon: MapPin,
    },
    {
        title: 'Wishlist',
        shortTitle: 'Wishlist',
        href: '/profile/wishlist',
        icon: Heart,
    },
]

interface ProfileLayoutProps {
    children: React.ReactNode
}

export default function ProfileLayout({ children }: ProfileLayoutProps) {
    const router = useRouter()
    const pathname = usePathname()
    const dispatch = useDispatch()

    const isOrderDetail =
        Boolean(pathname?.startsWith('/profile/orders/')) && pathname !== '/profile/orders'

    const handleLogout = async () => {
        try {
            await logoutUser()
            dispatch(logout())
            toast.success('Logged out successfully')
            router.push('/login')
            router.refresh()
        } catch (error) {
            console.error('Logout failed', error)
            dispatch(logout())
            router.push('/login')
        }
    }

    return (
        <div className="min-h-screen flex flex-col bg-[#f7faf8]">
            <main className="flex-1 mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8 pt-4 pb-24 md:py-10 w-full">
                {/* Mobile App Top Bar + Segmented Pill Navigation (hidden on Order Detail sub-screen) */}
                {!isOrderDetail && (
                    <div className="md:hidden mb-4 space-y-3">
                        <div className="flex items-center justify-between px-0.5">
                            <h2 className="text-xl font-serif font-bold text-[#143d2e] tracking-tight">
                                My Account
                            </h2>
                            <button
                                type="button"
                                onClick={handleLogout}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-red-600 bg-white border border-red-100 shadow-xs active:scale-95 transition-transform"
                            >
                                <LogOut className="h-3.5 w-3.5" />
                                Logout
                            </button>
                        </div>

                        <nav
                            aria-label="Account sections"
                            className="grid grid-cols-2 gap-2"
                        >
                            {sidebarNavItems.map((item) => {
                                const isActive =
                                    item.href === '/profile'
                                        ? pathname === '/profile'
                                        : Boolean(pathname?.startsWith(item.href))
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border transition-all active:scale-95 ${
                                            isActive
                                                ? 'border-[#1a5f48] bg-[#1a5f48] text-white shadow-sm'
                                                : 'border-gray-200/90 bg-white text-gray-700 hover:border-[#1a5f48]/40'
                                        }`}
                                    >
                                        <item.icon
                                            className={`h-4 w-4 shrink-0 ${
                                                isActive ? 'text-white' : 'text-[#1a5f48]'
                                            }`}
                                        />
                                        <span className="truncate">{item.shortTitle}</span>
                                    </Link>
                                )
                            })}
                        </nav>
                    </div>
                )}

                <div className="flex flex-col md:flex-row gap-6 lg:gap-8">
                    {/* Desktop Sidebar */}
                    <aside className="hidden md:block w-64 flex-shrink-0">
                        <h2 className="text-2xl font-serif font-bold text-[#143d2e] mb-6">My Account</h2>
                        <div className="bg-white rounded-2xl shadow-xs border border-gray-200/80 overflow-hidden">
                            <nav className="flex flex-col">
                                {sidebarNavItems.map((item) => {
                                    const isActive =
                                        item.href === '/profile'
                                            ? pathname === '/profile'
                                            : Boolean(pathname?.startsWith(item.href))
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            className={`flex items-center gap-3 px-4 py-3.5 text-sm font-medium transition-colors border-l-4 ${
                                                isActive
                                                    ? 'bg-[#e9f5ef] text-[#1a5f48] border-[#1a5f48] font-semibold'
                                                    : 'text-gray-700 hover:bg-[#f4faf7] hover:text-[#1a5f48] border-transparent'
                                            }`}
                                        >
                                            <item.icon
                                                className={`h-4 w-4 ${isActive ? 'opacity-100' : 'opacity-70'}`}
                                            />
                                            {item.title}
                                        </Link>
                                    )
                                })}

                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="w-full flex items-center gap-3 px-4 py-3.5 text-sm font-medium text-gray-700 hover:bg-red-50 hover:text-red-700 transition-colors border-l-4 border-transparent hover:border-red-500 text-left cursor-pointer"
                                >
                                    <LogOut className="h-4 w-4 opacity-70" />
                                    Log out
                                </button>
                            </nav>
                        </div>
                    </aside>

                    {/* Content Area: Frameless app canvas on mobile, crisp rounded card on desktop */}
                    <div className="flex-1 min-w-0 md:bg-white md:rounded-2xl md:shadow-xs md:border md:border-gray-200/80 md:p-8 md:min-h-[520px]">
                        {children}
                    </div>
                </div>
            </main>

            <div className="hidden md:block">
                <Footer />
            </div>
        </div>
    )
}
