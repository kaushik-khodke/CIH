import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Activity, Heart, AlertTriangle, CheckCircle, Thermometer } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'

// Define the shape of the response from Python
interface AnalysisResult {
  risk_level: 'Healthy' | 'Warning' | 'Critical'
  vitals_detected: {
    bp: string
    sugar: number
    heart_rate: number
  }
}

export function RiskAnalysisCard() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const analyzeHealth = async () => {
    if (!user) return
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('http://127.0.0.1:5000/analyze_health', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id })
      })

      const data = await response.json()

      if (data.success) {
        setResult(data.prediction)
      } else {
        setError(data.error || "Failed to analyze records")
      }
    } catch (err) {
      setError("Server connection failed. Is the Python backend running?")
    } finally {
      setLoading(false)
    }
  }

  // Helper to determine color based on risk
  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'Healthy': return 'bg-emerald-100 text-emerald-700 border-emerald-200'
      case 'Warning': return 'bg-amber-100 text-amber-700 border-amber-200'
      case 'Critical': return 'bg-red-100 text-red-700 border-red-200'
      default: return 'bg-slate-100 text-slate-700'
    }
  }

  const getRiskIcon = (risk: string) => {
    switch (risk) {
      case 'Healthy': return <CheckCircle className="w-8 h-8 text-emerald-600" />
      case 'Warning': return <AlertTriangle className="w-8 h-8 text-amber-600" />
      case 'Critical': return <Activity className="w-8 h-8 text-red-600" />
      default: return <Activity className="w-8 h-8 text-slate-400" />
    }
  }

  return (
    <Card className="border-l-4 border-l-violet-500 shadow-md">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-xl">
          <Activity className="w-5 h-5 text-violet-600" />
          Predictive Health AI
        </CardTitle>
        <p className="text-sm text-slate-500">
          Analyzes your history to detect early risks.
        </p>
      </CardHeader>

      <CardContent className="pt-4">
        {!result ? (
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-violet-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Activity className="w-8 h-8 text-violet-400" />
            </div>
            <p className="text-slate-600 mb-4 text-sm">
              Our Random Forest model will scan your records for patterns like rising BP or irregular sugar levels.
            </p>
            <Button 
              onClick={analyzeHealth} 
              disabled={loading}
              className="w-full bg-violet-600 hover:bg-violet-700 text-white"
            >
              {loading ? "Analyzing Vitals..." : "Run Health Analysis"}
            </Button>
            {error && <p className="text-red-500 text-xs mt-3">{error}</p>}
          </div>
        ) : (
          <div className="space-y-6">
            {/* 1. Risk Badge */}
            <div className={`p-4 rounded-xl border flex items-center gap-4 ${getRiskColor(result.risk_level)}`}>
              {getRiskIcon(result.risk_level)}
              <div>
                <h3 className="font-bold text-lg uppercase tracking-wider">
                  {result.risk_level} Risk Detected
                </h3>
                <p className="text-xs opacity-90">
                  Based on recent vitals extraction
                </p>
              </div>
            </div>

            {/* 2. Extracted Vitals Grid */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-slate-50 p-3 rounded-lg text-center border border-slate-100">
                <Heart className="w-4 h-4 text-rose-500 mx-auto mb-1" />
                <span className="block text-xs text-slate-400 uppercase">BP</span>
                <span className="font-bold text-slate-700">{result.vitals_detected.bp || "--"}</span>
              </div>
              
              <div className="bg-slate-50 p-3 rounded-lg text-center border border-slate-100">
                <Thermometer className="w-4 h-4 text-blue-500 mx-auto mb-1" />
                <span className="block text-xs text-slate-400 uppercase">Sugar</span>
                <span className="font-bold text-slate-700">{result.vitals_detected.sugar || "--"}</span>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg text-center border border-slate-100">
                <Activity className="w-4 h-4 text-emerald-500 mx-auto mb-1" />
                <span className="block text-xs text-slate-400 uppercase">H. Rate</span>
                <span className="font-bold text-slate-700">{result.vitals_detected.heart_rate || "--"}</span>
              </div>
            </div>

            {/* 3. AI Recommendation */}
            <div className="bg-white border border-slate-200 p-4 rounded-lg">
                <h4 className="font-semibold text-sm mb-2 text-slate-800">AI Recommendation:</h4>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {result.risk_level === 'Critical' 
                    ? "⚠️ Immediate Action: Your vitals indicate high risk. The system recommends scheduling a doctor's visit immediately." 
                    : result.risk_level === 'Warning'
                    ? "⚠️ Caution: Your sugar or BP levels are slightly elevated. Monitor them daily for the next week."
                    : "✅ Great Job: Your vitals are within the healthy range. Continue your current lifestyle."}
                </p>
            </div>

            <Button variant="outline" onClick={() => setResult(null)} className="w-full text-xs h-8">
              Reset Analysis
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}