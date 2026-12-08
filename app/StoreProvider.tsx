'use client'

import { useEffect, useRef } from 'react'
import { Provider } from 'react-redux'
import { makeStore, AppStore } from '@/lib/store'
import { initializeAuth } from '@/lib/features/authSlice'

export default function StoreProvider({
    children,
}: {
    children: React.ReactNode
}) {
    const storeRef = useRef<AppStore>(null)

    if (!storeRef.current) {
        storeRef.current = makeStore()
    }

    useEffect(() => {
        const syncAuth = () => {
            storeRef.current?.dispatch(initializeAuth())
        }
        syncAuth()
        window.addEventListener('gk-auth-updated', syncAuth)
        window.addEventListener('storage', syncAuth)
        return () => {
            window.removeEventListener('gk-auth-updated', syncAuth)
            window.removeEventListener('storage', syncAuth)
        }
    }, [])

    return <Provider store={storeRef.current}>{children}</Provider>
}
