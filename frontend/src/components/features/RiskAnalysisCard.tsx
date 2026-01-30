import React, { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Activity, Heart, AlertTriangle, CheckCircle, Thermometer, Ruler, Weight, ArrowRight } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useNavigate } from 'react-router-dom'

// Define the shape of the response from Python
interface AnalysisResult {
  risk_level: 'Healthy' | 'Warning' | 'Critical' | 'Insufficient Data' | 'Unknown'
  vitals_detected: {
    bp: string | null
    sugar: number | null
    heart_rate: number | null
    height: number | null
    weight: number | null
    age: number | null
  }
}

interface FullAnalysisResponse {
  prediction: AnalysisResult
  detailed_analysis: string
  tips: string[]
  follow_up_prompt: string
}

export function RiskAnalysisCard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<FullAnalysisResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const analyzeHealth = async () => {
    if (!user) return
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('http://127.0.0.1:8000/analyze_health', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id })
      })

      const data = await response.json()

      if (data.success) {
        setResult({
          prediction: data.prediction,
          detailed_analysis: data.detailed_analysis,
          tips: data.tips,
          follow_up_prompt: data.follow_up_prompt
        })
      } else {
        setError(data.error || "Failed to analyze records")
      }
    } catch (err) {
      setError("Server connection failed. Is the Python backend running?")
    } finally {
      setLoading(false)
    }
  }

  const handleConsultAI = () => {
    if (!result) return
    navigate('/patient/chat', {
      state: {
        autoSend: true,
        prompt: `I just received this health analysis: "${result.follow_up_prompt}". Can you guide me through this?`
      }
    })
  }

  // Helper to determine color based on risk
  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'Healthy': return 'bg-emerald-100 text-emerald-700 border-emerald-200'
      case 'Warning': return 'bg-amber-100 text-amber-700 border-amber-200'
      case 'Critical': return 'bg-red-100 text-red-700 border-red-200'
      default: return 'bg-slate-100 text-slate-700 border-slate-200'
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
              Our AI scans your records for vitals (BP, Sugar, Weight) and provides a comprehensive health forecast.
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
            <div className={`p-4 rounded-xl border flex items-center gap-4 ${getRiskColor(result.prediction.risk_level)}`}>
              {getRiskIcon(result.prediction.risk_level)}
              <div>
                <h3 className="font-bold text-lg uppercase tracking-wider">
                  {result.prediction.risk_level} Risk
                </h3>
                <p className="text-xs opacity-90">
                  Based on recent clinical data
                </p>
              </div>
            </div>

            {/* 2. Extracted Vitals Grid */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-slate-50 p-3 rounded-lg text-center border border-slate-100">
                <Heart className="w-4 h-4 text-rose-500 mx-auto mb-1" />
                <span className="block text-xs text-slate-400 uppercase">BP</span>
                <span className="font-bold text-slate-700">{result.prediction.vitals_detected.bp || "--"}</span>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg text-center border border-slate-100">
                <Thermometer className="w-4 h-4 text-blue-500 mx-auto mb-1" />
                <span className="block text-xs text-slate-400 uppercase">Sugar</span>
                <span className="font-bold text-slate-700">{result.prediction.vitals_detected.sugar || "--"}</span>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg text-center border border-slate-100">
                <Activity className="w-4 h-4 text-emerald-500 mx-auto mb-1" />
                <span className="block text-xs text-slate-400 uppercase">H. Rate</span>
                <span className="font-bold text-slate-700">{result.prediction.vitals_detected.heart_rate || "--"}</span>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg text-center border border-slate-100">
                <Ruler className="w-4 h-4 text-indigo-500 mx-auto mb-1" />
                <span className="block text-xs text-slate-400 uppercase">Height</span>
                <span className="font-bold text-slate-700">
                  {result.prediction.vitals_detected.height ? `${result.prediction.vitals_detected.height} cm` : "--"}
                </span>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg text-center border border-slate-100">
                <Weight className="w-4 h-4 text-orange-500 mx-auto mb-1" />
                <span className="block text-xs text-slate-400 uppercase">Weight</span>
                <span className="font-bold text-slate-700">
                  {result.prediction.vitals_detected.weight ? `${result.prediction.vitals_detected.weight} kg` : "--"}
                </span>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg text-center border border-slate-100">
                <span className="block text-[10px] text-slate-400 uppercase mb-1">Age</span>
                <span className="font-bold text-slate-700">{result.prediction.vitals_detected.age || "--"}</span>
              </div>
            </div>

            {/* 3. Detailed AI Analysis */}
            <div className="bg-white border border-slate-200 p-4 rounded-lg">
              <h4 className="font-semibold text-sm mb-2 text-slate-800">Compresensive Analysis:</h4>
              <div className="prose prose-sm prose-slate max-w-none text-slate-600 leading-relaxed">
                <ReactMarkdown>{result.detailed_analysis}</ReactMarkdown>
              </div>
            </div>

            {/* 4. Tips */}
            <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-lg">
              <h4 className="font-semibold text-sm mb-2 text-indigo-900">Recommended Steps:</h4>
              <ul className="list-disc pl-4 space-y-1">
                {result.tips.map((tip, idx) => (
                  <li key={idx} className="text-sm text-indigo-800">{tip}</li>
                ))}
              </ul>
            </div>

            {/* 5. Action Button */}
            <div className="pt-2">
              <p className="text-xs text-center text-slate-500 mb-2">{result.follow_up_prompt}</p>
              <Button
                onClick={handleConsultAI}
                className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white shadow-lg shadow-indigo-200"
              >
                Yes, Give Me More Tips <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>

            <Button variant="ghost" onClick={() => setResult(null)} className="w-full text-xs h-8 text-slate-400 hover:text-slate-600">
              Reset Analysis
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}