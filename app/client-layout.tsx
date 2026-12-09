'use client'

import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import { Toaster } from 'sonner'
import { Header } from '@/components/header'
import { BottomNav } from '@/components/bottom-nav'
import { FloatingCart } from '@/components/floating-cart'

const StoreChatbot = dynamic(
    () => import('@/components/store-chatbot').then((mod) => mod.StoreChatbot),
    { ssr: false }
)

export function ClientLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname()
    const isLoginPage = pathname === '/login'

    if (isLoginPage) {
        return (
            <>
                {children}
                <Toaster richColors position="top-right" />
            </>
        )
    }

    return (
        <>
            <Header />
            {children}
            <FloatingCart />
            <StoreChatbot />
            <BottomNav />
            <Toaster richColors position="top-right" />
        </>
    )
}
