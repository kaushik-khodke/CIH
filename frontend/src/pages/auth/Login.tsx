import React, { useState } from 'react'

import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { supabase } from '@/lib/supabase'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { LogIn } from 'lucide-react'

const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
})

type LoginFormData = z.infer<typeof loginSchema>

export function Login() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      })

      if (error) throw error

      navigate('/dashboard')
    } catch (error: any) {
      alert(error.message || 'Login failed')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      {/* Background */}
      <div className="fixed inset-0 -z-10 bg-background">
        <div className="absolute inset-0 bg-grid-pattern opacity-[0.2]" />
        <div className="absolute inset-0 mask-radial-faded bg-background/0" />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md relative z-10 p-4"
      >
        <Card className="border-border/40 shadow-xl bg-card">
          <CardHeader>
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-6 ring-1 ring-primary/20 shadow-sm">
              <LogIn className="w-8 h-8 text-primary" />
            </div>
            <CardTitle className="text-center text-3xl font-heading font-bold text-foreground">
              {t('auth.login')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Input
                  {...register('email')}
                  type="email"
                  placeholder={t('auth.email')}
                  error={errors.email?.message}
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Input
                  {...register('password')}
                  type="password"
                  placeholder={t('auth.password')}
                  error={errors.password?.message}
                  className="h-11"
                />
              </div>

              <Button type="submit" className="w-full h-11 text-lg shadow-lg hover:shadow-primary/25 transition-all" isLoading={isLoading}>
                {t('auth.login')}
              </Button>

              <p className="text-center text-sm text-muted-foreground pt-2">
                {t('auth.no_account')}{' '}
                <a href="/signup" className="text-primary hover:text-primary/80 font-medium transition-colors hover:underline">
                  {t('auth.signup')}
                </a>
              </p>

              <div className="pt-6 mt-6 border-t border-border">
                <p className="text-xs text-center text-muted-foreground mb-3 font-medium uppercase tracking-wider opacity-70">
                  Demo Credentials
                </p>
                <div className="bg-muted/50 rounded-lg p-3 text-xs font-mono text-center space-y-1 text-muted-foreground border border-border">
                  <p>patient@demo.com • Demo@1234</p>
                  <p>doctor@demo.com • Demo@1234</p>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
