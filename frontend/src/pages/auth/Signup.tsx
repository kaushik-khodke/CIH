import React, { useMemo, useState } from 'react'
import { TiltCard } from '@/components/ui/TiltCard'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { supabase } from '@/lib/supabase'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { UserPlus, Stethoscope } from 'lucide-react'

const signupSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number'),
  hospital: z.string().optional(),
  licenseId: z.string().optional(),
})

type SignupFormData = z.infer<typeof signupSchema>

function generateUHID() {
  // 10-digit numeric UHID (simple demo generation)
  const base = Math.floor(1000000000 + Math.random() * 9000000000)
  return String(base)
}

export function Signup() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const roleParam = searchParams.get('role')
  const initialRole: 'patient' | 'doctor' = roleParam === 'doctor' ? 'doctor' : 'patient'
  const [role, setRole] = useState<'patient' | 'doctor'>(initialRole)

  const [isLoading, setIsLoading] = useState(false)
  const [cooldownSeconds, setCooldownSeconds] = useState(0)

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
  })

  const password = watch('password')

  const passwordStrength = useMemo(() => {
    const pwd = password || ''
    if (!pwd) return { strength: 0, label: '' }

    let strength = 0
    if (pwd.length >= 8) strength++
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) strength++
    if (/\d/.test(pwd)) strength++
    if (/[^a-zA-Z\d]/.test(pwd)) strength++

    const labels = ['', t('auth.weak'), t('auth.medium'), t('auth.strong'), t('auth.strong')]
    return { strength, label: labels[strength] }
  }, [password, t])

  const startCooldown = (sec: number) => {
    setCooldownSeconds(sec)
    const timer = setInterval(() => {
      setCooldownSeconds((s) => {
        if (s <= 1) {
          clearInterval(timer)
          return 0
        }
        return s - 1
      })
    }, 1000)
  }


  const onSubmit = async (data: SignupFormData) => {
    if (isLoading || cooldownSeconds > 0) return

    // ✅ throttle must be here, not at component top-level
    const last = Number(localStorage.getItem('signup_last_ts') || '0')
    const now = Date.now()
    const waitMs = 12000 - (now - last)
    if (waitMs > 0) {
      startCooldown(Math.ceil(waitMs / 1000))
      throw new Error(`Please wait ${Math.ceil(waitMs / 1000)} seconds and try again.`)
    }
    localStorage.setItem('signup_last_ts', String(now))

    setIsLoading(true)
    try {

      // ---- 1) Auth signup ----
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            role,
            full_name: data.fullName,
            phone: data.phone,
          },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      })

      if (authError) {
        // 429 Too Many Requests -> cooldown
        if ((authError as any).status === 429) {
          startCooldown(12) // matches what you saw in browser alert [file:126]
          throw new Error(`For security purposes, you can only request this after 12 seconds.`)
        }
        throw authError
      }

      if (!authData.session) {
        alert('Check your email to confirm your account, then login.')
        return
      }

      const user = authData.user
      if (!user) throw new Error('Signup succeeded but no user returned.')

      // ---- 2) Create profile ----
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert(
          {
            id: user.id,
            role,
            full_name: data.fullName,
            phone: data.phone,
          },
          { onConflict: 'id' }
        )

      if (profileError) throw profileError


      // ---- 3) Create role-specific record ----
      if (role === 'patient') {
        const { data: existing, error: existingErr } = await supabase
          .from('patients')
          .select('uhid')
          .eq('id', user.id)
          .maybeSingle()

        if (existingErr) throw existingErr

        const uhid = existing?.uhid ?? generateUHID()

        const { error: patientError } = await supabase
          .from('patients')
          .upsert(
            {
              id: user.id,
              user_id: user.id,
              // keep same uhid if you already created it earlier; otherwise generate once
              uhid: generateUHID(),
              full_name: data.fullName,
              phone: data.phone,
              profile_completed: false,
            },
            { onConflict: 'id' }
          )

        if (patientError) throw patientError
      } else {
        // doctors table you used: id, hospital, license_id (keep as-is)
        const { error: doctorError } = await supabase
          .from('doctors')
          .upsert(
            {
              id: user.id,
              hospital: data.hospital ?? null,
              license_id: data.licenseId ?? null,
            },
            { onConflict: 'id' }
          )

        if (doctorError) throw doctorError

      }

      // If email confirmations are ON, user may need to verify email.
      // Still redirect; your app can handle unconfirmed sessions.
      navigate('/dashboard')
    } catch (error: any) {
      alert(error.message || 'Signup failed')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden py-10">
      {/* Background */}
      <div className="fixed inset-0 -z-10 bg-background">
        <div className="absolute inset-0 bg-grid-pattern opacity-[0.2]" />
        <div className="absolute inset-0 mask-radial-faded bg-background/0" />
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md relative z-10 p-4">
        <TiltCard>
          <Card className="glass-card border-white/10 shadow-2xl">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center justify-center gap-3 text-2xl font-heading font-bold">
                <div className="p-2 rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
                  <UserPlus className="w-6 h-6" />
                </div>
                {t('auth.signup')}
              </CardTitle>
            </CardHeader>

            <CardContent>
              <div className="flex gap-4 p-1 bg-muted/50 rounded-xl mb-6 relative overflow-hidden">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className={`flex-1 rounded-lg text-sm font-medium transition-all duration-300 ${role === 'patient' ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:bg-white/5'}`}
                  onClick={() => setRole('patient')}
                  disabled={isLoading}
                >
                  {t('auth.role_patient')}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className={`flex-1 rounded-lg text-sm font-medium transition-all duration-300 ${role === 'doctor' ? 'bg-secondary text-secondary-foreground shadow-md' : 'text-muted-foreground hover:bg-white/5'}`}
                  onClick={() => setRole('doctor')}
                  disabled={isLoading}
                >
                  <Stethoscope className="w-4 h-4 mr-2" />
                  {t('auth.role_doctor')}
                </Button>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <Input placeholder="Full Name" {...register('fullName')} className="bg-white/5 border-white/10 focus:border-primary/50 h-11" />
                  {errors.fullName && <p className="text-xs text-red-400 mt-1 pl-1">{String(errors.fullName.message)}</p>}
                </div>

                <div>
                  <Input placeholder="Email" type="email" {...register('email')} className="bg-white/5 border-white/10 focus:border-primary/50 h-11" />
                  {errors.email && <p className="text-xs text-red-400 mt-1 pl-1">{String(errors.email.message)}</p>}
                </div>

                <div>
                  <Input placeholder="Phone (+91...)" {...register('phone')} className="bg-white/5 border-white/10 focus:border-primary/50 h-11" />
                  {errors.phone && <p className="text-xs text-red-400 mt-1 pl-1">{String(errors.phone.message)}</p>}
                </div>

                <div>
                  <Input placeholder="Password" type="password" {...register('password')} className="bg-white/5 border-white/10 focus:border-primary/50 h-11" />
                  {errors.password && <p className="text-xs text-red-400 mt-1 pl-1">{String(errors.password.message)}</p>}

                  {password && (
                    <div className="mt-3">
                      <div className="flex gap-1 h-1.5 mb-2">
                        {[1, 2, 3, 4].map((i) => (
                          <div
                            key={i}
                            className={`flex-1 rounded-full transition-all duration-500 ${i <= passwordStrength.strength ? 'bg-gradient-to-r from-teal-400 to-emerald-500' : 'bg-muted/30'
                              }`}
                          />
                        ))}
                      </div>
                      <p className="text-xs text-right text-muted-foreground">
                        {t('auth.password_strength')}: <span className="font-medium text-foreground">{passwordStrength.label}</span>
                      </p>
                    </div>
                  )}
                </div>

                {role === 'doctor' && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-4 pt-2">
                    <div>
                      <Input placeholder="Hospital (optional)" {...register('hospital')} className="bg-white/5 border-white/10 focus:border-secondary/50 h-11" />
                      {errors.hospital && <p className="text-xs text-red-400 mt-1 pl-1">{String(errors.hospital.message)}</p>}
                    </div>
                    <div>
                      <Input placeholder="License ID (optional)" {...register('licenseId')} className="bg-white/5 border-white/10 focus:border-secondary/50 h-11" />
                      {errors.licenseId && (
                        <p className="text-xs text-red-400 mt-1 pl-1">{String(errors.licenseId.message)}</p>
                      )}
                    </div>
                  </motion.div>
                )}

                {cooldownSeconds > 0 && (
                  <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm text-center font-medium">
                    Too many requests. Please wait {cooldownSeconds}s and try again.
                  </div>
                )}

                <Button type="submit" className="w-full h-11 text-lg btn-gradient shadow-lg hover:shadow-primary/25 transition-all mt-4" disabled={isLoading || cooldownSeconds > 0}>
                  {isLoading ? <span className="animate-pulse">Creating Account...</span> : t('auth.signup')}
                </Button>

                <p className="text-center text-sm text-muted-foreground pt-2">
                  {t('auth.have_account')}{' '}
                  <span
                    className="text-primary cursor-pointer hover:underline font-medium hover:text-primary/80 transition-colors"
                    onClick={() => !isLoading && navigate('/login')}
                  >
                    {t('auth.login')}
                  </span>
                </p>
              </form>
            </CardContent>
          </Card>
        </TiltCard>
      </motion.div>
    </div>
  )
}
