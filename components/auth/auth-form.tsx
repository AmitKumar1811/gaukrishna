"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { IndianPhoneInput } from "@/components/ui/indian-phone-input"
import { normalizeIndianPhone, validateIndianPhone } from "@/lib/validation"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"
import { useDispatch } from "react-redux"
import { setCredentials } from "@/lib/features/authSlice"
import {
    Loader2,
    Eye,
    EyeOff,
    ArrowLeft,
    CheckCircle2
} from "lucide-react"
import { REGEXP_ONLY_DIGITS } from "input-otp"
import { motion, AnimatePresence } from "framer-motion"

import { Button } from "@/components/ui/button"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
// @ts-ignore
import { signInWithGoogle } from "@/lib/firebaseAuth"
import { loginUser, registerUser, forgotPasswordUser, verifyResetOtp, resetPasswordWithOtp, googleLoginUser, sendLoginOtp, verifyLoginOtp } from "@/app/api/auth-service"

const isValidEmailOrPhone = (val: string) => {
    const clean = val.trim()
    if (!clean) return false
    if (clean.includes("@")) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)
    }
    return !validateIndianPhone(clean)
}

const loginSchema = z.object({
    email: z.string().refine(isValidEmailOrPhone, {
        message: "Enter a valid email or 10-digit phone number",
    }),
    password: z.string().min(6, { message: "Password must be at least 6 characters" }),
})

const registerSchema = z.object({
    fullName: z.string().min(2, { message: "Name must be at least 2 characters" }),
    email: z.string().email({ message: "Invalid email address" }),
    phone: z.string().superRefine((val, ctx) => {
        const err = validateIndianPhone(val)
        if (err) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: err,
            })
        }
    }),
    password: z.string().min(6, { message: "Password must be at least 6 characters" }),
})

const forgotPasswordSchema = z.object({
    email: z.string().refine(isValidEmailOrPhone, {
        message: "Enter a valid email or 10-digit phone number",
    }),
})

const verifyOtpSchema = z.object({
    otp: z.string().regex(/^\d{6}$/, { message: "Please enter the 6-digit OTP" }),
})

const resetPasswordSchema = z
    .object({
        password: z.string().min(6, { message: "Password must be at least 6 characters" }),
        confirmPassword: z.string().min(6, { message: "Please confirm your password" }),
    })
    .refine((data) => data.password === data.confirmPassword, {
        message: "Passwords do not match",
        path: ["confirmPassword"],
    })

type LoginValues = z.infer<typeof loginSchema>
type RegisterValues = z.infer<typeof registerSchema>
type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>
type VerifyOtpValues = z.infer<typeof verifyOtpSchema>
type ResetPasswordValues = z.infer<typeof resetPasswordSchema>

export function AuthForm() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const rawRedirect = searchParams?.get("redirect") || "/"
    const redirectTarget = rawRedirect.startsWith("/") && !rawRedirect.startsWith("//") ? rawRedirect : "/"
    const dispatch = useDispatch()
    const [activeTab, setActiveTab] = useState<"login" | "register">("register")
    const [isForgotPassword, setIsForgotPassword] = useState(false)
    const [resetStep, setResetStep] = useState<"email" | "otp" | "password">("email")
    const [resetEmail, setResetEmail] = useState("")
    const [verifiedOtp, setVerifiedOtp] = useState("")
    const [showPassword, setShowPassword] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [otpLoginMode, setOtpLoginMode] = useState(false)
    const [otpLoginStep, setOtpLoginStep] = useState<"identifier" | "otp">("identifier")
    const [otpIdentifier, setOtpIdentifier] = useState("")
    const [loginOtpCode, setLoginOtpCode] = useState("")
    const [otpTargetEmail, setOtpTargetEmail] = useState("")

    const loginForm = useForm<LoginValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: "",
            password: "",
        },
    })

    const registerForm = useForm<RegisterValues>({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            fullName: "",
            email: "",
            phone: "",
            password: "",
        },
    })

    const forgotPasswordForm = useForm<ForgotPasswordValues>({
        resolver: zodResolver(forgotPasswordSchema),
        defaultValues: {
            email: "",
        },
    })

    const verifyOtpForm = useForm<VerifyOtpValues>({
        resolver: zodResolver(verifyOtpSchema),
        defaultValues: {
            otp: "",
        },
    })

    const resetPasswordForm = useForm<ResetPasswordValues>({
        resolver: zodResolver(resetPasswordSchema),
        defaultValues: {
            password: "",
            confirmPassword: "",
        },
    })

    async function onLoginSubmit(data: LoginValues) {
        setIsLoading(true)
        try {
            const cleanIdentifier = data.email.trim()
            const res = await loginUser({
                identifier: cleanIdentifier,
                ...(cleanIdentifier.includes("@") ? { email: cleanIdentifier } : {}),
                password: data.password,
            })
            const token = res?.accessToken || res?.token

            if (token) {
                dispatch(setCredentials({ user: res.user, token: token }))
                toast.success("Logged in successfully!")
                router.push(redirectTarget)
                router.refresh()
            } else {
                toast.success("Logged in!")
                router.push(redirectTarget)
            }
        } catch (error: any) {
            console.error("Login Error:", error)
            if (error?.response?.data?.code === "PASSWORD_NOT_SET") {
                toast.info("1-Click / Google account detected — sign in using OTP or set a password.")
                setOtpIdentifier(data.email.trim())
                setOtpLoginMode(true)
                setOtpLoginStep("identifier")
            } else {
                toast.error(error.response?.data?.message || "Login failed. Please check your credentials.")
            }
        } finally {
            setIsLoading(false)
        }
    }

    async function handleSendLoginOtp(e: React.FormEvent) {
        e.preventDefault()
        const clean = otpIdentifier.trim()
        if (!isValidEmailOrPhone(clean)) {
            toast.error("Please enter a valid email or 10-digit phone number")
            return
        }
        setIsLoading(true)
        try {
            const res = await sendLoginOtp(clean)
            setOtpTargetEmail(res?.email || clean)
            setLoginOtpCode("")
            setOtpLoginStep("otp")
            toast.success(res?.message || "6-digit login OTP sent to your email.")
        } catch (error: any) {
            toast.error(error?.response?.data?.message || "Could not send login OTP.")
        } finally {
            setIsLoading(false)
        }
    }

    async function handleVerifyLoginOtp(e: React.FormEvent) {
        e.preventDefault()
        if (!/^\d{6}$/.test(loginOtpCode.trim())) {
            toast.error("Please enter the 6-digit OTP")
            return
        }
        setIsLoading(true)
        try {
            const res = await verifyLoginOtp({
                identifier: otpIdentifier.trim(),
                otp: loginOtpCode.trim(),
            })
            const token = res?.accessToken || res?.token
            if (token) {
                dispatch(setCredentials({ user: res.user, token }))
                toast.success("Logged in successfully!")
                router.push(redirectTarget)
                router.refresh()
            }
        } catch (error: any) {
            toast.error(error?.response?.data?.message || "Invalid or expired OTP.")
        } finally {
            setIsLoading(false)
        }
    }

    async function onRegisterSubmit(data: RegisterValues) {
        setIsLoading(true)
        try {
            const payload = {
                name: data.fullName,
                email: data.email,
                phone: normalizeIndianPhone(data.phone),
                password: data.password
            }
            const res = await registerUser(payload)
            toast.success("Registration successful! Please login.")
            setActiveTab("login")
        } catch (error: any) {
            console.error("Register Error:", error)
            toast.error(error.response?.data?.message || "Registration failed. Please try again.")
        } finally {
            setIsLoading(false)
        }
    }

    async function onForgotPasswordSubmit(data: ForgotPasswordValues) {
        setIsLoading(true)
        try {
            const cleanEmail = data.email.trim()
            await forgotPasswordUser(cleanEmail)
            setResetEmail(cleanEmail)
            setVerifiedOtp("")
            setResetStep("otp")
            verifyOtpForm.reset({ otp: "" })
            resetPasswordForm.reset({ password: "", confirmPassword: "" })
            toast.success("6-digit OTP sent to your email.")
        } catch (error: any) {
            console.error("Forgot Password Error:", error)
            toast.error(error.response?.data?.message || "Failed to send OTP.")
        } finally {
            setIsLoading(false)
        }
    }

    async function onVerifyOtpSubmit(data: VerifyOtpValues) {
        setIsLoading(true)
        try {
            await verifyResetOtp({
                email: resetEmail,
                otp: data.otp,
            })
            setVerifiedOtp(data.otp)
            setResetStep("password")
            resetPasswordForm.reset({ password: "", confirmPassword: "" })
            toast.success("OTP verified! Please enter your new password.")
        } catch (error: any) {
            console.error("OTP Verification Error:", error)
            toast.error(error.response?.data?.message || "Invalid or expired OTP.")
        } finally {
            setIsLoading(false)
        }
    }

    async function onResetPasswordSubmit(data: ResetPasswordValues) {
        setIsLoading(true)
        try {
            await resetPasswordWithOtp({
                email: resetEmail,
                otp: verifiedOtp,
                password: data.password,
            })
            toast.success("Password reset successfully! Please login.")
            setIsForgotPassword(false)
            setResetStep("email")
            setResetEmail("")
            setVerifiedOtp("")
            setActiveTab("login")
            forgotPasswordForm.reset()
            verifyOtpForm.reset()
            resetPasswordForm.reset()
        } catch (error: any) {
            console.error("Reset Password Error:", error)
            toast.error(error.response?.data?.message || "Invalid or expired OTP.")
        } finally {
            setIsLoading(false)
        }
    }

    async function handleResendOtp() {
        if (!resetEmail || isLoading) return
        setIsLoading(true)
        try {
            await forgotPasswordUser(resetEmail)
            setVerifiedOtp("")
            verifyOtpForm.reset({ otp: "" })
            toast.success("New 6-digit OTP sent to your email.")
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to resend OTP.")
        } finally {
            setIsLoading(false)
        }
    }

    const handleGoogleLogin = async () => {
        setIsLoading(true)
        try {
            const user = await signInWithGoogle()
            const idToken = await user.getIdToken()

            const payload = {
                token: idToken,
                user: {
                    name: user.displayName,
                    email: user.email,
                    photoUrl: user.photoURL,
                    uid: user.uid
                }
            }

            const res = await googleLoginUser(payload)
            if (res?.accessToken) {
                dispatch(setCredentials({ user: res.user, token: res.accessToken })) // Update Redux state
                toast.success("Google login successful!")
                router.push(redirectTarget)
                router.refresh()
            } else {
                // If backend doesn't return a token but accepts the login
                // This path seems risky, but keeping existing logic with added dispatch if possible.
                // Assuming res.user exists even if token is missing in this specific branch,
                // otherwise we might need to rely on the firebase token.
                // For now, let's stick to the happy path where backend returns token.
                const fallbackUser = {
                    name: user.displayName || '',
                    email: user.email || '',
                    photoUrl: user.photoURL || '',
                    uid: user.uid
                };
                dispatch(setCredentials({ user: res?.user || fallbackUser, token: idToken }))
                toast.success("Google login successful!")
                router.push(redirectTarget)
            }
        } catch (error: any) {
            console.error("Google Login Error:", error)
            toast.error("Google login failed.")
        } finally {
            setIsLoading(false)
        }
    }

    const GoogleIcon = () => (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" className="mr-2 h-4 w-4">
            <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
        </svg>
    )



    if (isForgotPassword) {
        return (
            <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col h-full justify-center w-full max-w-md mx-auto"
            >
                <div className="mb-8">
                    <Button
                        variant="ghost"
                        onClick={() => {
                            setIsForgotPassword(false)
                            setResetStep("email")
                            setVerifiedOtp("")
                        }}
                        className="mb-4 pl-0 hover:bg-transparent hover:text-[#1A4D2E]"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Login
                    </Button>
                    <motion.h1 
                        initial={{ opacity: 0, filter: "blur(8px)", y: 15 }}
                        animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                        transition={{ duration: 0.6, ease: "easeOut", delay: 0.1 }}
                        className="text-4xl font-bold text-[#1A4D2E] font-serif"
                    >
                        स्मृति-पुनर्प्राप्तिः
                    </motion.h1>
                    <p className="text-muted-foreground mt-2 text-sm">
                        {resetStep === "email"
                            ? "Enter your email or phone number to receive a 6-digit OTP"
                            : resetStep === "otp"
                                ? `Enter the 6-digit OTP sent to your email`
                                : "Create a new password for your account"}
                    </p>
                </div>

                {resetStep === "email" ? (
                    <Form key="step-email" {...forgotPasswordForm}>
                        <form onSubmit={forgotPasswordForm.handleSubmit(onForgotPasswordSubmit)} className="space-y-4">
                            <FormField
                                control={forgotPasswordForm.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-sm font-semibold">Email or Phone Number</FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder="Enter your email or 10-digit phone"
                                                className="h-11 rounded-md border-gray-200 focus:border-[#1A4D2E] focus:ring-[#1A4D2E] bg-white transition-colors"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <Button type="submit" size="lg" className="w-full h-11 rounded-md text-base bg-[#1A4D2E] hover:bg-[#143D24] text-white font-medium shadow-sm transition-transform active:scale-[0.98]" disabled={isLoading}>
                                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Send 6-Digit OTP
                            </Button>
                        </form>
                    </Form>
                ) : resetStep === "otp" ? (
                    <Form key="step-otp" {...verifyOtpForm}>
                        <form onSubmit={verifyOtpForm.handleSubmit(onVerifyOtpSubmit)} className="space-y-5">
                            <FormField
                                control={verifyOtpForm.control}
                                name="otp"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-sm font-semibold">Verification Code</FormLabel>
                                        <FormControl>
                                            <InputOTP
                                                maxLength={6}
                                                pattern={REGEXP_ONLY_DIGITS}
                                                autoFocus
                                                autoComplete="one-time-code"
                                                value={field.value}
                                                onChange={field.onChange}
                                                containerClassName="justify-between pt-1"
                                            >
                                                <InputOTPGroup className="w-full justify-between gap-2 sm:gap-3">
                                                    {[0, 1, 2, 3, 4, 5].map((idx) => (
                                                        <InputOTPSlot
                                                            key={idx}
                                                            index={idx}
                                                            className="h-12 flex-1 rounded-lg border border-gray-300 bg-white text-lg font-bold text-[#1A4D2E] shadow-xs first:rounded-lg last:rounded-lg"
                                                        />
                                                    ))}
                                                </InputOTPGroup>
                                            </InputOTP>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <Button type="submit" size="lg" className="w-full h-11 rounded-md text-base bg-[#1A4D2E] hover:bg-[#143D24] text-white font-medium shadow-sm transition-transform active:scale-[0.98]" disabled={isLoading}>
                                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Verify OTP
                            </Button>

                            <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setResetStep("email")
                                        setVerifiedOtp("")
                                    }}
                                    className="hover:text-[#1A4D2E] hover:underline"
                                >
                                    Change email
                                </button>
                                <button
                                    type="button"
                                    onClick={handleResendOtp}
                                    disabled={isLoading}
                                    className="font-semibold text-[#1A4D2E] hover:underline disabled:opacity-50"
                                >
                                    Resend OTP
                                </button>
                            </div>
                        </form>
                    </Form>
                ) : (
                    <Form key="step-password" {...resetPasswordForm}>
                        <form onSubmit={resetPasswordForm.handleSubmit(onResetPasswordSubmit)} className="space-y-4">
                            <div className="flex items-center gap-2 rounded-lg bg-[#dcf0e8]/60 border border-[#1A4D2E]/20 px-3 py-2 text-xs font-medium text-[#1A4D2E]">
                                <CheckCircle2 className="h-4 w-4 shrink-0" />
                                <span>OTP verified for {resetEmail}</span>
                            </div>

                            <FormField
                                control={resetPasswordForm.control}
                                name="password"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-sm font-semibold">New Password</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <Input
                                                    type={showPassword ? "text" : "password"}
                                                    autoComplete="new-password"
                                                    placeholder="Enter new password (min 6 chars)"
                                                    className="pr-12 h-11 rounded-md border-gray-200 focus:border-[#1A4D2E] focus:ring-[#1A4D2E] bg-white"
                                                    {...field}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword(!showPassword)}
                                                    className="absolute right-4 top-3.5 text-muted-foreground hover:text-foreground focus:outline-none"
                                                >
                                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                </button>
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={resetPasswordForm.control}
                                name="confirmPassword"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-sm font-semibold">Confirm Password</FormLabel>
                                        <FormControl>
                                            <Input
                                                type={showPassword ? "text" : "password"}
                                                autoComplete="new-password"
                                                placeholder="Confirm new password"
                                                className="h-11 rounded-md border-gray-200 focus:border-[#1A4D2E] focus:ring-[#1A4D2E] bg-white"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <Button type="submit" size="lg" className="w-full h-11 rounded-md text-base bg-[#1A4D2E] hover:bg-[#143D24] text-white font-medium shadow-sm transition-transform active:scale-[0.98]" disabled={isLoading}>
                                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Reset Password
                            </Button>
                        </form>
                    </Form>
                )}
            </motion.div>
        )
    }

    return (
        <AnimatePresence mode="wait">
            <motion.div 
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col h-full justify-center w-full max-w-md mx-auto"
            >
                <div className="mb-8 text-center sm:text-left">
                    <motion.h1 
                        key={activeTab}
                        initial={{ opacity: 0, filter: "blur(8px)", y: 15 }}
                        animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                        transition={{ duration: 0.6, ease: "easeOut", delay: 0.1 }}
                        className="text-4xl font-bold text-[#1A4D2E] font-serif"
                    >
                        {activeTab === "login" ? "सुस्वागतम्" : "नव आरम्भः"}
                    </motion.h1>
                    <p className="text-muted-foreground mt-3 text-sm">
                        {activeTab === "login"
                            ? "Get started for a seamless shopping experience"
                            : "Join us for a seamless shopping experience"}
                    </p>
                </div>

            <div className="mb-6">
                <Button
                    variant="outline"
                    className="w-full h-10 sm:h-11 border-gray-200 text-gray-800 hover:bg-gray-50 hover:text-gray-900 hover:border-gray-300 bg-white transition-transform active:scale-[0.98] shadow-sm rounded-lg text-sm sm:text-base font-medium"
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={isLoading}
                >
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <GoogleIcon />}
                    Continue with Google
                </Button>
            </div>

            <div className="relative mb-6">
                <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-gray-200" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground font-medium tracking-wider">
                        Or continue with
                    </span>
                </div>
            </div>

            <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as "login" | "register")} className="w-full">
                <TabsList className="hidden">
                    <TabsTrigger value="login">Login</TabsTrigger>
                    <TabsTrigger value="register">Register</TabsTrigger>
                </TabsList>

                <TabsContent value="login">
                    {otpLoginMode ? (
                        <div className="space-y-4">
                            {otpLoginStep === "identifier" ? (
                                <form onSubmit={handleSendLoginOtp} className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold block">Email or Phone Number</label>
                                        <Input
                                            value={otpIdentifier}
                                            onChange={(e) => setOtpIdentifier(e.target.value)}
                                            placeholder="Enter your email or 10-digit phone"
                                            className="h-11 rounded-md border-gray-200 focus:border-[#1A4D2E] focus:ring-[#1A4D2E] bg-white"
                                        />
                                        <p className="text-xs text-muted-foreground">
                                            Used 1-Click Checkout? Enter your email or phone to get a login OTP on your email.
                                        </p>
                                    </div>
                                    <Button type="submit" size="lg" className="w-full h-11 rounded-md text-base bg-[#1A4D2E] hover:bg-[#143D24] text-white font-medium" disabled={isLoading}>
                                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        Send Login OTP
                                    </Button>
                                </form>
                            ) : (
                                <form onSubmit={handleVerifyLoginOtp} className="space-y-4">
                                    <p className="text-xs text-muted-foreground">
                                        Enter the 6-digit OTP sent to <span className="font-semibold text-foreground">{otpTargetEmail}</span>
                                    </p>
                                    <InputOTP
                                        maxLength={6}
                                        pattern={REGEXP_ONLY_DIGITS}
                                        autoFocus
                                        value={loginOtpCode}
                                        onChange={setLoginOtpCode}
                                        containerClassName="justify-between pt-1"
                                    >
                                        <InputOTPGroup className="w-full justify-between gap-2 sm:gap-3">
                                            {[0, 1, 2, 3, 4, 5].map((idx) => (
                                                <InputOTPSlot
                                                    key={idx}
                                                    index={idx}
                                                    className="h-12 flex-1 rounded-lg border border-gray-300 bg-white text-lg font-bold text-[#1A4D2E] shadow-xs first:rounded-lg last:rounded-lg"
                                                />
                                            ))}
                                        </InputOTPGroup>
                                    </InputOTP>
                                    <Button type="submit" size="lg" className="w-full h-11 rounded-md text-base bg-[#1A4D2E] hover:bg-[#143D24] text-white font-medium" disabled={isLoading}>
                                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        Verify &amp; Login
                                    </Button>
                                    <button
                                        type="button"
                                        onClick={() => setOtpLoginStep("identifier")}
                                        className="w-full text-xs text-muted-foreground hover:text-[#1A4D2E] underline"
                                    >
                                        Change email / phone
                                    </button>
                                </form>
                            )}
                            <button
                                type="button"
                                onClick={() => {
                                    setOtpLoginMode(false)
                                    setOtpLoginStep("identifier")
                                }}
                                className="w-full text-xs font-medium text-[#1A4D2E] hover:underline"
                            >
                                Login with password instead
                            </button>
                        </div>
                    ) : (
                    <Form {...loginForm}>
                        <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                            <FormField
                                control={loginForm.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-sm font-semibold">Email or Phone Number</FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder="Enter email or 10-digit phone"
                                                className="h-11 rounded-md border-gray-200 focus:border-[#1A4D2E] focus:ring-[#1A4D2E] bg-white"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={loginForm.control}
                                name="password"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-sm font-semibold">Password</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <Input
                                                    type={showPassword ? "text" : "password"}
                                                    placeholder="Enter your password"
                                                    className="pr-12 h-11 rounded-md border-gray-200 focus:border-[#1A4D2E] focus:ring-[#1A4D2E] bg-white transition-colors"
                                                    {...field}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword(!showPassword)}
                                                    className="absolute right-4 top-3.5 text-muted-foreground hover:text-foreground focus:outline-none"
                                                >
                                                    {showPassword ? (
                                                        <EyeOff className="h-4 w-4" />
                                                    ) : (
                                                        <Eye className="h-4 w-4" />
                                                    )}
                                                </button>
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <div className="flex items-center justify-between gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setOtpIdentifier(loginForm.getValues("email") || "")
                                        setOtpLoginMode(true)
                                        setOtpLoginStep("identifier")
                                    }}
                                    className="text-xs text-[#1A4D2E] hover:underline font-semibold"
                                >
                                    Login with OTP (No Password)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsForgotPassword(true)}
                                    className="text-xs text-muted-foreground hover:text-[#1A4D2E] hover:underline font-medium"
                                >
                                    Forgot password?
                                </button>
                            </div>

                            <Button type="submit" size="lg" className="w-full h-11 rounded-md text-base bg-[#1A4D2E] hover:bg-[#143D24] text-white font-medium shadow-sm transition-transform active:scale-[0.98]" disabled={isLoading}>
                                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Login
                            </Button>
                        </form>
                    </Form>
                    )}
                </TabsContent>

                <TabsContent value="register">
                    <Form {...registerForm}>
                        <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-4">
                            <FormField
                                control={registerForm.control}
                                name="fullName"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-sm font-semibold">Full Name</FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder="Enter your full name"
                                                className="h-11 rounded-md border-gray-200 focus:border-[#1A4D2E] focus:ring-[#1A4D2E] bg-white"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={registerForm.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-sm font-semibold">Email</FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder="Enter your email"
                                                className="h-11 rounded-md border-gray-200 focus:border-[#1A4D2E] focus:ring-[#1A4D2E] bg-white"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={registerForm.control}
                                name="phone"
                                render={({ field: { onChange, onBlur, value }, fieldState }) => (
                                    <FormItem>
                                        <FormLabel className="text-sm font-semibold">Phone Number</FormLabel>
                                        <FormControl>
                                            <IndianPhoneInput
                                                id="register-phone"
                                                name="phone"
                                                value={value}
                                                onChange={onChange}
                                                onBlur={onBlur}
                                                error={Boolean(fieldState.error)}
                                                heightClassName="[&_.react-tel-input_.form-control]:!h-11"
                                                placeholder="Enter 10-digit mobile number"
                                                required
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={registerForm.control}
                                name="password"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-sm font-semibold">Password</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <Input
                                                    type={showPassword ? "text" : "password"}
                                                    placeholder="Enter your password"
                                                    className="pr-12 h-11 rounded-md border-gray-200 focus:border-[#1A4D2E] focus:ring-[#1A4D2E] bg-white"
                                                    {...field}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword(!showPassword)}
                                                    className="absolute right-4 top-3.5 text-muted-foreground hover:text-foreground focus:outline-none"
                                                >
                                                    {showPassword ? (
                                                        <EyeOff className="h-4 w-4" />
                                                    ) : (
                                                        <Eye className="h-4 w-4" />
                                                    )}
                                                </button>
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <Button type="submit" size="lg" className="w-full h-11 rounded-md text-base bg-[#1A4D2E] hover:bg-[#143D24] text-white font-medium shadow-sm transition-transform active:scale-[0.98]" disabled={isLoading}>
                                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Register
                            </Button>
                        </form>
                    </Form>
                </TabsContent>
            </Tabs>

            <div className="mt-8 text-center text-sm text-foreground">
                {activeTab === "login" ? (
                    <>
                        Don&apos;t have an account?{" "}
                        <button
                            onClick={() => setActiveTab("register")}
                            className="text-[#1A4D2E] font-bold hover:underline underline-offset-4 transition-colors"
                        >
                            Register
                        </button>
                    </>
                ) : (
                    <>
                        Already have an account?{" "}
                        <button
                            onClick={() => setActiveTab("login")}
                            className="text-[#1A4D2E] font-bold hover:underline underline-offset-4 transition-colors"
                        >
                            Log in
                        </button>
                    </>
                )}
            </div>
            </motion.div>
        </AnimatePresence>
    )
}
