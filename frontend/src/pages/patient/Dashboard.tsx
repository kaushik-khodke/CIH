import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { SmartHealthCard } from '@/components/features/SmartHealthCard'
import { ProfileSetup } from '@/components/features/ProfileSetup'
import { SetPinDialog } from '@/components/features/SetPinDialog'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/lib/supabase'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import {
  FileText,
  Upload,
  Shield,
  MessageSquare,
  Activity,
  TrendingUp,
} from 'lucide-react'
import { ConsentRequestsList } from '@/components/features/ConsentRequestsList'
import { RiskAnalysisCard } from '@/components/features/RiskAnalysisCard'
import { TiltCard } from '@/components/ui/TiltCard'

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { t } = useTranslation()

  // State management
  const [showProfileSetup, setShowProfileSetup] = useState(false)
  const [showPinDialog, setShowPinDialog] = useState(false)
  const [patientData, setPatientData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    records: 0,
    consents: 0,
  })

  useEffect(() => {
    if (user) {
      fetchPatientProfile()
      fetchStats()
    }
  }, [user])

  const fetchPatientProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('patients')
        .select('*')
        .eq('user_id', user?.id)
        .single()

      if (error && error.code !== 'PGRST116') {
        throw error
      }

      setPatientData(data)
    } catch (error) {
      console.error('Error fetching profile:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    if (!user) return

    try {
      const { count: recordsCount, error: recordsError } = await supabase
        .from('records')
        .select('id', { count: 'exact', head: true })
        .eq('patient_id', user.id)

      if (recordsError) throw recordsError

      const { count: consentsCount, error: consentsError } = await supabase
        .from('consent_requests')
        .select('id', { count: 'exact', head: true })
        .eq('patient_id', user.id)
        .eq('status', 'pending')

      if (consentsError) throw consentsError

      setStats({ records: recordsCount ?? 0, consents: consentsCount ?? 0 })
    } catch (e) {
      console.error(e)
    }
  }

  const quickActions = [
    {
      title: t('patient.my_records'),
      description: 'View and manage all medical records',
      icon: FileText,
      color: 'from-blue-500 to-cyan-500',
      onClick: () => navigate('/patient/records'),
    },
    {
      title: t('patient.upload_record'),
      description: 'Add new medical documents',
      icon: Upload,
      color: 'from-green-500 to-emerald-500',
      onClick: () => navigate('/patient/records'),
    },
    {
      title: t('patient.consent_management'),
      description: 'Control data access permissions',
      icon: Shield,
      color: 'from-orange-500 to-amber-500',
      onClick: () => navigate('/patient/consent'),
    },
    {
      title: t('patient.ai_assistant'),
      description: 'Chat with our AI for health insights',
      icon: MessageSquare,
      color: 'from-purple-500 to-pink-500',
      onClick: () => navigate('/patient/chat'),
    },
  ]

  if (!user) return null

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="min-h-screen relative overflow-hidden font-sans selection:bg-primary/30">
      {/* Dynamic Background */}
      <div className="fixed inset-0 -z-10 bg-background">
        <div className="absolute inset-0 bg-grid-pattern opacity-[0.2]" />
        <div className="absolute inset-0 mask-radial-faded bg-background/0" />
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 font-heading">
            {t('patient.dashboard_title')}
          </h1>
          <p className="text-muted-foreground">
            {t('patient.dashboard_subtitle')}
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <TiltCard>
              <Card className="glass-card border-primary/20 hover:border-primary/40 transition-colors h-full">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">
                        {t('patient.total_records')}
                      </p>
                      <p className="text-4xl font-bold text-primary">{stats.records}</p>
                    </div>
                    <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                      <FileText className="w-8 h-8 text-primary" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TiltCard>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <TiltCard>
              <Card className="glass-card border-warning/20 hover:border-warning/40 transition-colors h-full">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">
                        {t('patient.pending_consents')}
                      </p>
                      <p className="text-4xl font-bold text-warning">{stats.consents}</p>
                    </div>
                    <div className="w-16 h-16 rounded-2xl bg-warning/10 flex items-center justify-center">
                      <Shield className="w-8 h-8 text-warning" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TiltCard>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Smart Health Card + Consent Requests */}
          <div className="lg:col-span-1 space-y-6">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="text-2xl">🏥</span>
                  {t('patient.smart_card')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {patientData?.profile_completed ? (
                  <SmartHealthCard
                    patientData={patientData}
                    userId={user?.id || ''}
                    hasPinSet={!!patientData?.smart_pin}
                    onSetPin={() => setShowPinDialog(true)}
                  />
                ) : (
                  <div className="text-center py-8">
                    <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                      <span className="text-4xl">🎴</span>
                    </div>
                    <h3 className="font-semibold text-lg mb-2">
                      Generate Your Smart Health Card
                    </h3>
                    <p className="text-sm text-muted-foreground mb-6">
                      Complete your profile to get a digital health card with unique UHID
                    </p>
                    <Button
                      onClick={() => setShowProfileSetup(true)}
                      className="w-full"
                      size="lg"
                    >
                      Setup Profile Now
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Added Consent Requests Here */}
            <ConsentRequestsList />
          </div>

          {/* Right Column: AI Risk Widget + Quick Actions + Activity */}
          <div className="lg:col-span-2 space-y-6">

            {/* 1. Predictive Health AI (Top Priority) */}
            <RiskAnalysisCard />

            {/* 2. Quick Actions */}
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>{t('patient.quick_actions')}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {quickActions.map((action, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.1 }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <button
                        onClick={action.onClick}
                        className="w-full text-left group"
                      >
                        <div className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br hover:shadow-xl transition-all duration-300 border border-border hover:border-primary/50">
                          <div className={`absolute inset-0 bg-gradient-to-br ${action.color} opacity-0 group-hover:opacity-10 transition-opacity`} />

                          <div className="relative z-10">
                            <div className="flex items-start gap-4">
                              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${action.color} flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform`}>
                                <action.icon className="w-6 h-6 text-white" />
                              </div>
                              <div className="flex-1">
                                <h3 className="font-semibold mb-1 group-hover:text-primary transition-colors">
                                  {action.title}
                                </h3>
                                <p className="text-sm text-muted-foreground">
                                  {action.description}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </button>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* 3. Recent Activity */}
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  {t('patient.recent_activity')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                    <TrendingUp className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground">
                    {t('patient.no_activity')}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Modals */}
      <ProfileSetup
        open={showProfileSetup}
        onClose={() => setShowProfileSetup(false)}
        onSuccess={() => {
          fetchPatientProfile()
          setShowPinDialog(true)
        }}
      />

      <SetPinDialog
        open={showPinDialog}
        onClose={() => setShowPinDialog(false)}
        onSuccess={fetchPatientProfile}
        userId={user?.id || ''}
      />
    </div>
  )
}