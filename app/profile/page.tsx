'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSelector, useDispatch } from 'react-redux'
import { RootState } from '@/lib/store'
import { updateProfile } from '@/app/api/user-service'
import { setCredentials } from '@/lib/features/authSlice'
import { toast } from 'sonner'
import {
    Edit2,
    Save,
    X,
    User as UserIcon,
    Mail,
    Phone,
    Package,
    MapPin,
    Heart,
    ChevronRight,
    ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { IndianPhoneInput } from '@/components/ui/indian-phone-input'
import { normalizeIndianPhone, validateIndianPhone } from '@/lib/validation'

function getInitials(name?: string) {
    const clean = String(name || '').trim()
    if (!clean) return 'GK'
    const parts = clean.split(/\s+/).filter(Boolean)
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export default function ProfilePage() {
    const { user, token } = useSelector((state: RootState) => state.auth)
    const dispatch = useDispatch()
    const [isEditing, setIsEditing] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [errors, setErrors] = useState<{ name?: string; phone?: string }>({})
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
    })

    const validateName = (name: string): string | undefined => {
        if (!name || name.trim().length === 0) {
            return 'Name is required'
        }
        if (name.trim().length < 2) {
            return 'Name must be at least 2 characters'
        }
        if (name.trim().length > 50) {
            return 'Name must be less than 50 characters'
        }
        if (!/^[a-zA-Z\s]+$/.test(name)) {
            return 'Name can only contain letters and spaces'
        }
        return undefined
    }

    const validatePhone = (phone: string): string | undefined => validateIndianPhone(phone)

    const handleEditClick = () => {
        if (user) {
            setFormData({
                name: user.name || '',
                phone: user.phone || '',
            })
        }
        setErrors({})
        setIsEditing(true)
    }

    const handleCancel = () => {
        setIsEditing(false)
        setErrors({})
    }

    const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value
        setFormData({ ...formData, name: value })
        if (errors.name) {
            setErrors({ ...errors, name: undefined })
        }
    }

    const handlePhoneChange = (value: string) => {
        setFormData((prev) => ({ ...prev, phone: value }))
        const trimmed = value.trim()
        if (trimmed && !/^[+]?[\d\s()-]+$/.test(trimmed)) {
            setErrors((prev) => ({ ...prev, phone: 'Phone number can only contain digits' }))
            return
        }
        if (errors.phone) {
            setErrors((prev) => ({ ...prev, phone: validatePhone(value) }))
        }
    }

    const handlePhoneBlur = () => {
        setErrors((prev) => ({ ...prev, phone: validatePhone(formData.phone) }))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const nameError = validateName(formData.name)
        const phoneError = validatePhone(formData.phone)

        if (nameError || phoneError) {
            setErrors({
                name: nameError,
                phone: phoneError,
            })
            return
        }

        setIsLoading(true)
        try {
            const payload = {
                name: formData.name.trim(),
                phone: normalizeIndianPhone(formData.phone),
            }
            const updatedUser = await updateProfile(payload)
            if (user && token) {
                dispatch(
                    setCredentials({
                        user: { ...user, ...updatedUser },
                        token: token,
                    })
                )
            }
            toast.success('Profile updated successfully')
            setIsEditing(false)
            setErrors({})
        } catch (error: any) {
            console.error('Update profile error:', error)
            toast.error(error.response?.data?.message || 'Failed to update profile')
        } finally {
            setIsLoading(false)
        }
    }

    if (!user) {
        return (
            <div className="space-y-4 animate-pulse">
                <div className="h-32 rounded-2xl bg-gray-200/80" />
                <div className="h-44 rounded-2xl bg-gray-200/70" />
            </div>
        )
    }

    const quickLinks = [
        {
            title: 'My Orders',
            subtitle: 'Track & reorder',
            href: '/profile/orders',
            icon: Package,
        },
        {
            title: 'Addresses',
            subtitle: 'Saved locations',
            href: '/profile/addresses',
            icon: MapPin,
        },
        {
            title: 'Wishlist',
            subtitle: 'Saved items',
            href: '/profile/wishlist',
            icon: Heart,
        },
    ]

    return (
        <div className="space-y-4 md:space-y-6">
            {/* Desktop Heading */}
            <div className="hidden md:flex justify-between items-center gap-4">
                <div>
                    <h1 className="text-2xl lg:text-3xl font-serif font-bold text-[#143d2e]">
                        Account Details
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">Manage your personal information</p>
                </div>
                {!isEditing && (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleEditClick}
                        className="rounded-full px-4 flex items-center gap-2 text-[#1a5f48] border-[#1a5f48] hover:bg-[#e9f5ef] hover:text-[#1a5f48] cursor-pointer"
                    >
                        <Edit2 className="h-3.5 w-3.5" />
                        Edit Profile
                    </Button>
                )}
            </div>

            {/* App Hero Profile Card */}
            <div className="rounded-2xl overflow-hidden shadow-sm border border-[#1a5f48]/15 bg-gradient-to-br from-[#143d2e] via-[#1a5f48] to-[#23755a] p-5 sm:p-7 text-white">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center shrink-0 text-lg sm:text-xl font-bold tracking-wide text-white shadow-inner">
                            {getInitials(user.name)}
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                                <h2 className="text-lg sm:text-2xl font-bold truncate">
                                    {user.name || 'User'}
                                </h2>
                                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                            </div>
                            <p className="text-xs sm:text-sm text-white/80 truncate mt-0.5">
                                {user.email || 'No email linked'}
                            </p>
                            {user.phone && (
                                <p className="text-xs text-emerald-200/90 mt-0.5 font-medium">
                                    +91 {normalizeIndianPhone(user.phone)}
                                </p>
                            )}
                        </div>
                    </div>

                    {!isEditing && (
                        <button
                            type="button"
                            onClick={handleEditClick}
                            className="md:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-semibold text-white shrink-0 active:scale-95 transition-all"
                        >
                            <Edit2 className="h-3.5 w-3.5" />
                            Edit
                        </button>
                    )}
                </div>
            </div>

            {/* Mobile App Quick-Access Menu */}
            {!isEditing && (
                <div className="md:hidden bg-white rounded-2xl border border-gray-200/80 shadow-xs divide-y divide-gray-100 overflow-hidden">
                    {quickLinks.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className="flex items-center justify-between px-4 py-3.5 active:bg-gray-50 transition-colors"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <span className="w-9 h-9 rounded-xl bg-[#e9f5ef] text-[#1a5f48] flex items-center justify-center shrink-0">
                                    <item.icon className="w-4 h-4" />
                                </span>
                                <div className="min-w-0">
                                    <p className="text-sm font-bold text-gray-900 leading-tight">
                                        {item.title}
                                    </p>
                                    <p className="text-[11px] text-gray-500 mt-0.5">{item.subtitle}</p>
                                </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                        </Link>
                    ))}
                </div>
            )}

            {/* Personal Info / Edit Form Card */}
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs overflow-hidden">
                <div className="px-4 sm:px-6 py-3.5 border-b border-gray-100 flex items-center justify-between">
                    <h3 className="text-sm sm:text-base font-bold text-gray-900">
                        {isEditing ? 'Edit Personal Details' : 'Personal Information'}
                    </h3>
                    {isEditing && (
                        <button
                            type="button"
                            onClick={handleCancel}
                            className="text-xs font-semibold text-gray-500 hover:text-gray-800"
                        >
                            Cancel
                        </button>
                    )}
                </div>

                {isEditing ? (
                    <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
                        <div className="space-y-1.5">
                            <Label htmlFor="name" className="text-xs sm:text-sm font-semibold text-gray-700">
                                Full Name <span className="text-red-500">*</span>
                            </Label>
                            <div className="relative">
                                <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    id="name"
                                    value={formData.name}
                                    onChange={handleNameChange}
                                    className={`pl-10 h-12 rounded-xl bg-gray-50/70 focus:bg-white ${
                                        errors.name ? 'border-red-500 focus:ring-red-500' : 'border-gray-200'
                                    }`}
                                    placeholder="Enter your full name"
                                />
                            </div>
                            {errors.name && (
                                <p className="text-xs text-red-500 mt-1">{errors.name}</p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="phone" className="text-xs sm:text-sm font-semibold text-gray-700">
                                Phone Number <span className="text-red-500">*</span>
                            </Label>
                            <IndianPhoneInput
                                id="phone"
                                name="phone"
                                value={formData.phone}
                                onChange={handlePhoneChange}
                                onBlur={handlePhoneBlur}
                                error={Boolean(errors.phone)}
                                heightClassName="[&_.react-tel-input_.form-control]:!h-12 [&_.react-tel-input_.form-control]:!rounded-xl"
                                placeholder="Enter 10-digit mobile number"
                            />
                            {errors.phone && (
                                <p className="text-xs text-red-500 mt-1">{errors.phone}</p>
                            )}
                        </div>

                        <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                            <Button
                                type="submit"
                                disabled={isLoading}
                                className="rounded-full bg-[#1a5f48] hover:bg-[#144a38] text-white h-12 font-bold flex-1 sm:flex-none sm:min-w-[160px] cursor-pointer"
                            >
                                {isLoading ? (
                                    'Saving...'
                                ) : (
                                    <>
                                        <Save className="mr-2 h-4 w-4" /> Save Changes
                                    </>
                                )}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleCancel}
                                disabled={isLoading}
                                className="rounded-full h-12 flex-1 sm:flex-none sm:min-w-[110px] border-gray-200 cursor-pointer"
                            >
                                <X className="mr-2 h-4 w-4" /> Cancel
                            </Button>
                        </div>
                    </form>
                ) : (
                    <div className="divide-y divide-gray-100">
                        <div className="flex items-center gap-3.5 px-4 sm:px-6 py-4">
                            <span className="w-9 h-9 rounded-xl bg-[#f4faf7] text-[#1a5f48] flex items-center justify-center shrink-0">
                                <UserIcon className="h-4 w-4" />
                            </span>
                            <div className="flex-1 min-w-0">
                                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                                    Full Name
                                </p>
                                <p className="text-sm sm:text-base font-semibold text-gray-900 break-words mt-0.5">
                                    {user.name || 'Not provided'}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3.5 px-4 sm:px-6 py-4">
                            <span className="w-9 h-9 rounded-xl bg-[#f4faf7] text-[#1a5f48] flex items-center justify-center shrink-0">
                                <Mail className="h-4 w-4" />
                            </span>
                            <div className="flex-1 min-w-0">
                                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                                    Email Address
                                </p>
                                <p className="text-sm sm:text-base font-semibold text-gray-900 break-all mt-0.5">
                                    {user.email || 'Not provided'}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3.5 px-4 sm:px-6 py-4">
                            <span className="w-9 h-9 rounded-xl bg-[#f4faf7] text-[#1a5f48] flex items-center justify-center shrink-0">
                                <Phone className="h-4 w-4" />
                            </span>
                            <div className="flex-1 min-w-0">
                                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                                    Phone Number
                                </p>
                                <p className="text-sm sm:text-base font-semibold text-gray-900 break-words mt-0.5">
                                    {user.phone || 'Not provided'}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
