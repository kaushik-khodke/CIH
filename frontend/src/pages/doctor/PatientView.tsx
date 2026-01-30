import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Timeline } from '@/components/ui/Timeline'
import { supabase, callEdgeFunction } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { ArrowLeft, User, Calendar, FileText, AlertCircle } from 'lucide-react'

export function PatientView() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { patientId } = useParams()
  const navigate = useNavigate()
  const [patientData, setPatientData] = useState<any>(null)
  const [records, setRecords] = useState<any[]>([])
  const [consent, setConsent] = useState<any>(null)
  const [hasAccess, setHasAccess] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    checkAccess()
  }, [patientId, user])

  const checkAccess = async () => {
    if (!user || !patientId) return

    setIsLoading(true)

    // Check consent
    const { data: consentData } = await supabase
      .from('consent_requests')
      .select('*')
      .eq('patient_id', patientId)
      .eq('doctor_id', user.id)
      .eq('status', 'approved')
      .single()

    if (consentData) {
      // Check if expired
      const isExpired = consentData.expires_at && new Date(consentData.expires_at) < new Date()
      setHasAccess(!isExpired)
      setConsent(consentData)

      if (!isExpired) {
        await fetchPatientData()
        await fetchRecords()
      }
    }

    setIsLoading(false)
  }

  const fetchPatientData = async () => {
    const { data } = await supabase
      .from('patients')
      .select('*, profiles!inner(*)')
      .eq('id', patientId)
      .single()

    setPatientData(data)
  }

  const fetchRecords = async () => {
    const { data } = await supabase
      .from('records')
      .select('*')
      .eq('patient_id', patientId)
      .order('record_date', { ascending: false })

    setRecords(data || [])
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  if (!hasAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <AlertCircle className="w-16 h-16 mx-auto text-error mb-4" />
            <h2 className="text-2xl font-bold mb-2">{t('doctor.access_denied')}</h2>
            <p className="text-muted-foreground mb-6">
              {consent?.status === 'pending'
                ? 'Your access request is pending patient approval.'
                : consent?.expires_at && new Date(consent.expires_at) < new Date()
                  ? t('doctor.access_expired')
                  : 'You do not have permission to view this patient\'s records.'}
            </p>
            <Button onClick={() => navigate('/doctor/dashboard')}>
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative overflow-hidden font-sans">
      <div className="fixed inset-0 -z-10 bg-background">
        <div className="absolute inset-0 bg-grid-pattern opacity-[0.2]" />
        <div className="absolute inset-0 mask-radial-faded bg-background/0" />
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Button
            variant="ghost"
            onClick={() => navigate('/doctor/dashboard')}
            className="mb-4 text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t('doctor.back_dashboard')}
          </Button>

          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-4xl font-bold mb-2 font-heading">
                {patientData?.profiles.full_name}
              </h1>
              <div className="flex items-center gap-3 text-muted-foreground">
                <span className="flex items-center gap-1"><User className="w-4 h-4" /> Start ID: {patientData?.health_id}</span>
              </div>
            </div>
            <Badge className="px-3 py-1 text-sm bg-primary/10 text-primary hover:bg-primary/20 border-primary/20">
              {consent.access_type === 'read_write' ? t('doctor.read_write') : t('doctor.read_only')}
            </Badge>
          </div>
        </motion.div>

        {/* Access Info */}
        <Card className="mb-8 glass-card border-primary/20 bg-primary/5">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium mb-1 text-primary">{t('doctor.your_access')}</p>
                <p className="text-xs text-muted-foreground">
                  {consent.access_type === 'read_write'
                    ? 'You can view and add records'
                    : 'You can view records only'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium mb-1 flex items-center justify-end gap-1"><Calendar className="w-4 h-4" /> Expires</p>
                <p className="text-xs text-muted-foreground font-mono">
                  {consent.expires_at
                    ? new Date(consent.expires_at).toLocaleDateString()
                    : 'Never'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card className="glass-card hover:border-primary/40 transition-colors">
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground mb-1 uppercase tracking-wide">Total Records</p>
              <p className="text-3xl font-bold text-foreground">{records.length}</p>
            </CardContent>
          </Card>
          <Card className="glass-card hover:border-blue-400/40 transition-colors">
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground mb-1 uppercase tracking-wide">Prescriptions</p>
              <p className="text-3xl font-bold text-blue-500">
                {records.filter(r => r.record_type === 'prescription').length}
              </p>
            </CardContent>
          </Card>
          <Card className="glass-card hover:border-purple-400/40 transition-colors">
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground mb-1 uppercase tracking-wide">Lab Reports</p>
              <p className="text-3xl font-bold text-purple-500">
                {records.filter(r => r.record_type === 'lab_report').length}
              </p>
            </CardContent>
          </Card>
          <Card className="glass-card hover:border-orange-400/40 transition-colors">
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground mb-1 uppercase tracking-wide">Imaging</p>
              <p className="text-3xl font-bold text-orange-500">
                {records.filter(r => r.record_type === 'imaging').length}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Records Timeline */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle>{t('doctor.patient_records')}</CardTitle>
          </CardHeader>
          <CardContent>
            {records.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-8 h-8 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground">{t('patient.no_records')}</p>
              </div>
            ) : (
              <Timeline
                items={records.map(record => ({
                  title: record.title,
                  date: new Date(record.record_date).toLocaleDateString(),
                  description: `${record.record_type} • ${record.doctor_name || 'Unknown'}`,
                  icon: <FileText className="w-4 h-4" />,
                }))}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
