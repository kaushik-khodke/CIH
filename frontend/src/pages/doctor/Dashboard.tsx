import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'

import { Activity, QrCode, Users, Clock, CheckCircle2, ArrowRight } from 'lucide-react'
import { TiltCard } from '@/components/ui/TiltCard'

type DoctorData = {
  hospital?: string | null
  license_id?: string | null
  profiles?: { full_name?: string | null } | null
}

type PatientRow = {
  id: string
  uhid?: string | null
  profiles?: { full_name?: string | null } | null
}

type ConsentRow = {
  id: string
  patient_id: string
  access_type: string | null
  expires_at: string | null
  created_at: string
}

type Stats = {
  uniquePatients: number
  pending: number
  approved: number
}

// ... imports

function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string
  value: number
  icon: React.ReactNode
  tone: 'primary' | 'warning' | 'success'
}) {
  const toneClasses =
    tone === 'primary'
      ? 'border-primary/20 bg-primary/5'
      : tone === 'warning'
        ? 'border-warning/20 bg-warning/5'
        : 'border-emerald-500/20 bg-emerald-500/5'

  const textClasses =
    tone === 'primary' ? 'text-primary' : tone === 'warning' ? 'text-warning' : 'text-emerald-500'

  return (
    <TiltCard>
      <Card className={`glass-card ${toneClasses} h-full transition-all`}>
        <CardContent className="p-6 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">{label}</p>
            <p className={`text-3xl font-bold mt-2 ${textClasses}`}>{value}</p>
          </div>
          <div className={`h-12 w-12 rounded-xl border bg-background/50 backdrop-blur-sm flex items-center justify-center ${textClasses}`}>
            {icon}
          </div>
        </CardContent>
      </Card>
    </TiltCard>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [doctorData, setDoctorData] = useState<DoctorData | null>(null)

  const [stats, setStats] = useState<Stats>({
    uniquePatients: 0,
    pending: 0,
    approved: 0,
  })

  const [patients, setPatients] = useState<PatientRow[]>([])
  const [approvedConsents, setApprovedConsents] = useState<ConsentRow[]>([])

  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const doctorName = useMemo(() => {
    const n = doctorData?.profiles?.full_name?.trim()
    return n ? `Welcome back, Dr. ${n}` : 'Welcome back'
  }, [doctorData])

  const fetchDoctorDashboard = async () => {
    if (!user) return
    setLoading(true)

    // 1) Doctor profile
    const { data: doctorRow, error: doctorErr } = await supabase
      .from('doctors')
      .select('hospital, license_id, profiles(full_name)')
      .eq('user_id', user.id)
      .maybeSingle()

    if (doctorErr) console.error(doctorErr)
    setDoctorData((doctorRow ?? null) as any)

    // 2) Consent requests for this doctor
    const { data: consentRows, error: consentErr } = await supabase
      .from('consent_requests')
      .select('id, patient_id, status, access_type, expires_at, created_at')
      .eq('doctor_id', user.id)

    if (consentErr) console.error(consentErr)

    const all = consentRows ?? []

    const nextStats: Stats = { uniquePatients: 0, pending: 0, approved: 0 }
    const patientSet = new Set<string>()

    for (const r of all as any[]) {
      if (r.patient_id) patientSet.add(r.patient_id)
      if (r.status === 'pending') nextStats.pending++
      if (r.status === 'approved') nextStats.approved++
    }

    nextStats.uniquePatients = patientSet.size
    setStats(nextStats)

    // Approved consents list
    const approved = (all as any[])
      .filter((r) => r.status === 'approved')
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

    setApprovedConsents(approved as ConsentRow[])

    // 3) Patients list
    if (patientSet.size === 0) {
      setPatients([])
    } else {
      const ids = Array.from(patientSet)
      const { data: patientRows, error: patientErr } = await supabase
        .from('patients')
        .select('id, uhid, profiles(full_name)')
        .in('id', ids)
        .order('created_at', { ascending: false })

      if (patientErr) console.error(patientErr)
      setPatients((patientRows ?? []) as any)
    }

    setLastUpdated(new Date())
    setLoading(false)
  }

  useEffect(() => {
    fetchDoctorDashboard()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const isConsentActive = (c: ConsentRow) => {
    if (!c.expires_at) return true
    return new Date(c.expires_at).getTime() > Date.now()
  }

  const canAccessPatient = (patientId: string) => {
    return approvedConsents.some((c) => c.patient_id === patientId && isConsentActive(c))
  }

  if (!user) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 md:px-6 py-10">
        <Card className="glass-card">
          <CardContent className="p-8 text-center">
            <p className="text-base font-semibold">Please login.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 md:px-6 py-6 space-y-8 relative font-sans selection:bg-primary/30">
      {/* Background */}
      <div className="fixed inset-0 -z-10 bg-background">
        <div className="absolute inset-0 bg-grid-pattern opacity-[0.2]" />
        <div className="absolute inset-0 mask-radial-faded bg-background/0" />
      </div>

      {/* Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-4xl font-bold tracking-tight font-heading gradient-text">{doctorName}</h1>
          <p className="text-sm text-muted-foreground mt-2 font-medium">
            {(doctorData?.hospital ?? '—') + ' • License: ' + (doctorData?.license_id ?? 'N/A')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {lastUpdated ? (
            <span className="text-xs text-muted-foreground bg-secondary/10 px-2 py-1 rounded-full border border-secondary/20">
              Updated:{' '}
              <span className="font-medium text-secondary">
                {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </span>
          ) : null}

          <Button variant="outline" size="sm" onClick={fetchDoctorDashboard} className="shadow-sm hover:shadow-md transition-all">
            Refresh
          </Button>
        </div>
      </div>

      {/* Top actions */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TiltCard>
            <Card className="glass-card h-full">
              <CardContent className="p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex items-start gap-4">
                  <div className="h-12 w-12 rounded-2xl border bg-primary/10 flex items-center justify-center text-primary">
                    <QrCode className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-lg font-semibold">Scan Patient QR</p>
                    <p className="text-sm text-muted-foreground">Instantly request access to patient records via QR code</p>
                  </div>
                </div>

                <Button onClick={() => navigate('/scan')} className="gap-2 btn-gradient shadow-lg shadow-primary/20">
                  Scan Now <ArrowRight className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </TiltCard>
        </div>

        <div>
          <TiltCard>
            <Card className="glass-card border-emerald-500/20 bg-emerald-500/5 h-full">
              <CardContent className="p-6 flex items-center justify-between">
                <div className="flex items-start gap-3">
                  <div className="h-12 w-12 rounded-2xl border bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                    <Activity className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Quick Overview</p>
                    <div className="flex gap-4 mt-1">
                      <div>
                        <p className="text-2xl font-bold text-foreground">{stats.uniquePatients}</p>
                        <p className="text-[10px] uppercase text-muted-foreground">Patients</p>
                      </div>
                      <div className="w-px h-8 bg-border"></div>
                      <div>
                        <p className="text-2xl font-bold text-foreground">{stats.pending}</p>
                        <p className="text-[10px] uppercase text-muted-foreground">Pending</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TiltCard>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid gap-6 md:grid-cols-3">
        <StatCard label="My Patients" value={stats.uniquePatients} icon={<Users className="h-5 w-5" />} tone="primary" />
        <StatCard label="Pending Requests" value={stats.pending} icon={<Clock className="h-5 w-5" />} tone="warning" />
        <StatCard label="Active Consents" value={stats.approved} icon={<CheckCircle2 className="h-5 w-5" />} tone="success" />
      </div>

      {/* Active Consents with Access button */}
      <Card className="glass-card">
        <CardHeader className="flex flex-row items-start justify-between gap-3 border-b border-white/5 pb-4 mb-4">
          <div>
            <CardTitle className="text-xl font-heading">Active Consents</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Patients who approved your access. Use “View Records” to open their health records.
            </p>
          </div>
          <Badge variant={stats.approved > 0 ? 'default' : 'outline'} className="ml-auto">
            {stats.approved > 0 ? `${stats.approved} approved` : 'No approvals'}
          </Badge>
        </CardHeader>

        <CardContent className="space-y-3">
          {loading ? (
            <p className="text-sm text-muted-foreground animate-pulse">Loading active consents...</p>
          ) : approvedConsents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/20 bg-white/5 p-8 text-center">
              <p className="text-sm font-semibold">No active consents yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Ask the patient to approve your request from their Consent page.
              </p>
              <div className="pt-4">
                <Button variant="outline" onClick={() => navigate('@/doctor/scan')}>
                  Scan a patient QR
                </Button>
              </div>
            </div>
          ) : (
            approvedConsents.map((c) => {
              const active = isConsentActive(c)
              return (
                <div key={c.id} className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/5 p-4 md:flex-row md:items-center md:justify-between hover:bg-white/10 transition-colors">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-primary/80" />
                        <p className="text-sm font-semibold">Patient</p>
                      </div>
                      <Badge variant={active ? 'default' : 'secondary'} className="text-[10px] h-5">
                        {active ? 'Active' : 'Expired'}
                      </Badge>
                      <Badge variant="outline" className="text-[10px] h-5 border-primary/20 text-primary">{(c.access_type ?? 'read').toUpperCase()}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono break-all pl-4">
                      patient_id: {c.patient_id}
                    </p>
                    <p className="text-xs text-muted-foreground pl-4">
                      Expires:{' '}
                      <span className={active ? 'text-primary' : 'text-destructive'}>{c.expires_at ? new Date(c.expires_at).toLocaleString() : 'Never'}</span>
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      disabled={!active}
                      onClick={() => navigate(`/doctor/patient/${c.patient_id}`)}
                      className="gap-2 shadow-sm"
                      size="sm"
                    >
                      View Records <ArrowRight className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>

      {/* My Patients list (with conditional Access button) */}
      <Card className="glass-card">
        <CardHeader className="flex flex-row items-center justify-between border-b border-white/5 pb-4 mb-4">
          <CardTitle className="text-xl font-heading">My Patients</CardTitle>
          <Badge variant={patients.length > 0 ? 'default' : 'outline'}>{patients.length}</Badge>
        </CardHeader>

        <CardContent className="space-y-3">
          {loading ? (
            <p className="text-sm text-muted-foreground animate-pulse">Loading patients...</p>
          ) : patients.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/20 bg-white/5 p-8 text-center">
              <p className="text-sm font-semibold">No patients yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Scan a patient QR to request access.
              </p>
              <div className="pt-4">
                <Button onClick={() => navigate('@/doctor/scan')}>Scan</Button>
              </div>
            </div>
          ) : (
            patients.map((p) => {
              const canAccess = canAccessPatient(p.id)
              return (
                <div key={p.id} className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/5 p-4 md:flex-row md:items-center md:justify-between hover:bg-white/10 transition-colors">
                  <div>
                    <p className="text-sm font-semibold flex items-center gap-2">
                      <Users className="w-4 h-4 text-muted-foreground" />
                      {p.profiles?.full_name ?? 'Patient'}
                    </p>
                    {p.uhid && (
                      <p className="text-xs text-muted-foreground mt-1 pl-6">
                        UHID: <span className="font-mono bg-primary/10 text-primary px-1 rounded">{p.uhid}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => navigate(`/doctor/patient/${p.id}`)} className="hover:bg-primary/10 hover:text-primary">
                      Profile
                    </Button>

                    {canAccess ? (
                      <Button onClick={() => navigate(`/doctor/patient/${p.id}`)} className="gap-2 shadow-sm" size="sm">
                        Access Records <ArrowRight className="h-3 w-3" />
                      </Button>
                    ) : (
                      <Button variant="outline" disabled size="sm" className="opacity-50">
                        Awaiting consent
                      </Button>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>
    </div>
  )
}
