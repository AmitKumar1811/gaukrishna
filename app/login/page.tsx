import { Suspense } from 'react'
import { AuthForm } from '@/components/auth/auth-form'
import { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export const metadata: Metadata = {
    title: 'Authentication',
    description: 'Login or Register to access your account',
}

export default function LoginPage() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-secondary/10 to-primary/5 flex flex-col">
            <div className="w-full flex-1 bg-card relative">
                <div className="grid lg:grid-cols-2 min-h-screen">
                    <div className="px-4 py-5 sm:px-8 sm:py-8 md:p-12 lg:p-16 flex flex-col relative">
                        {/* Responsive Top Bar with Back to Home Button */}
                        <div className="flex items-center justify-between gap-3 w-full max-w-md mx-auto mb-5 sm:mb-6">
                            <Link
                                href="/"
                                className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full border border-gray-200 bg-white hover:bg-[#f2f8f5] hover:border-[#1A4D2E]/30 text-xs sm:text-sm font-semibold text-[#1A4D2E] shadow-xs transition-all"
                            >
                                <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                <span>Back to Home</span>
                            </Link>

                            <Link href="/" className="relative h-8 w-28 sm:h-9 sm:w-32 shrink-0 overflow-hidden lg:hidden">
                                <Image
                                    src="/logo1.png"
                                    alt="Gau Krishna"
                                    fill
                                    className="object-contain scale-[1.6]"
                                    sizes="128px"
                                />
                            </Link>
                        </div>

                        <div className="flex-1 flex flex-col justify-center">
                            <Suspense fallback={<div className="text-center text-muted-foreground">Loading...</div>}>
                                <AuthForm />
                            </Suspense>
                        </div>
                    </div>

                    <div className="hidden lg:block relative p-4">
                        <div className="h-full w-full rounded-[2rem] overflow-hidden relative">
                            <Image
                                src="/images/a2-ghee.webp"
                                alt="Desi cow in a field"
                                fill
                                className="object-cover"
                                priority
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
