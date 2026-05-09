'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

type LoginFormData = z.infer<typeof loginSchema>

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true)
    try {
      const result = await signIn('credentials', {
        email: data.email,
        password: data.password,
        redirect: false,
      })

      if (result?.error) {
        setIsLoading(false)
        toast.error('Invalid email or password')
      } else {
        // We do a manual redirect here but skip the router.refresh() if not needed
        // OR use window.location for a clean state reset which is often faster for session hydration
        window.location.href = '/dashboard'
      }
    } catch {
      setIsLoading(false)
      toast.error('Something went wrong. Please try again.')
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left: Form Panel */}
      <div className="flex-1 lg:w-1/2 flex flex-col justify-center px-8 py-12 bg-white">
        {/* HomeButton wordmark */}
        <div className="mb-12">
          <div className="flex items-center gap-2 mb-1">
            <svg width="32" height="28" viewBox="0 0 32 28" fill="none">
              <path
                d="M16 2L2 14h4v12h8v-8h4v8h8V14h4L16 2z"
                stroke="#1A1A1A"
                strokeWidth="2"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
            <span
              style={{
                fontFamily: 'GuggenheimSans, sans-serif',
                fontWeight: 700,
                fontSize: '1.1rem',
                color: '#1A1A1A',
                letterSpacing: '-0.02em',
              }}
            >
              HOME BUTTON
            </span>
          </div>
          <p
            style={{
              fontFamily: 'GuggenheimSans, sans-serif',
              fontSize: '0.75rem',
              color: '#6B7280',
              letterSpacing: '0.08em',
            }}
          >
            FOLIO HR
          </p>
        </div>

        <div className="max-w-sm w-full">
          <h1
            style={{
              fontFamily: 'GuggenheimSans, sans-serif',
              fontWeight: 700,
              fontSize: '2rem',
              color: '#1A1A1A',
              letterSpacing: '-0.03em',
              marginBottom: '0.5rem',
            }}
          >
            Sign in
          </h1>
          <p style={{ color: '#3B414B', fontSize: '0.9rem', marginBottom: '2rem' }}>
            Welcome back to your workspace
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Email */}
            <div className="space-y-1.5">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@company.com"
                autoComplete="email"
                autoFocus
                {...register('email')}
                className={errors.email ? 'border-red-400 focus-visible:ring-red-400' : ''}
              />
              {errors.email && (
                <p className="text-xs text-red-500">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  {...register('password')}
                  className={`pr-10 ${errors.password ? 'border-red-400 focus-visible:ring-red-400' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#3B414B] transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-500">{errors.password.message}</p>
              )}
            </div>

            {/* Submit */}
            <Button type="submit" className="w-full h-10" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign in'
              )}
            </Button>
          </form>

          {/* Demo credentials */}
          <div className="mt-6 pt-5 border-t border-[#E5E7EB]">
            <p className="text-xs text-[#6B7280] text-center mb-2">Demo accounts</p>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setValue('email', 'admin@folio.hr')
                  setValue('password', 'admin123')
                }}
                className="w-full text-left px-3 py-2 rounded-lg bg-[#F3F4F6] hover:bg-[#F1EEFA] transition-colors text-xs"
              >
                <span className="font-medium text-[#1A1A1A]">Admin / HR</span>
                <span className="text-[#6B7280] ml-2">admin@folio.hr · admin123</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setValue('email', 'employee@folio.hr')
                  setValue('password', 'employee123')
                }}
                className="w-full text-left px-3 py-2 rounded-lg bg-[#F3F4F6] hover:bg-[#F1EEFA] transition-colors text-xs"
              >
                <span className="font-medium text-[#1A1A1A]">Employee</span>
                <span className="text-[#6B7280] ml-2">employee@folio.hr · employee123</span>
              </button>
            </div>
          </div>

          <p className="text-center text-xs text-[#6B7280] mt-6">
            © 2026 HomeButton · Folio HR
          </p>
        </div>
      </div>

      {/* Right: Brand Panel (hidden on mobile) */}
      <div
        className="hidden lg:flex lg:w-1/2 flex-col items-center justify-center relative overflow-hidden"
        style={{
          background:
            'linear-gradient(135deg, #EDE9FE 0%, #A78BFA 30%, #6347AE 60%, #6347AE 100%)',
        }}
      >
        {/* Decorative orb */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 60% 40%, rgba(255,255,255,0.15) 0%, transparent 70%)',
          }}
        />

        <div className="relative z-10 text-center px-12">
          <h2
            style={{
              fontFamily: 'GuggenheimSans, sans-serif',
              fontWeight: 700,
              fontSize: '3rem',
              color: '#FFFFFF',
              letterSpacing: '-0.03em',
              lineHeight: 1.15,
            }}
          >
            People Management,
            <br />
            Simplified.
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.75)', marginTop: '1rem', fontSize: '1rem' }}>
            From onboarding to attendance — everything in one place.
          </p>
          <div className="mt-10 space-y-3 text-left">
            {[
              'Smart onboarding workflows',
              'Real-time attendance tracking',
              'AI-powered HR insights',
            ].map((f) => (
              <div key={f} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                  <span style={{ color: 'white', fontSize: '0.65rem' }}>✓</span>
                </div>
                <span style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.9rem' }}>{f}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
