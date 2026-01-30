import { useState, useRef, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Send,
  Mic,
  Bot,
  User,
  Sparkles,
  Leaf,
  Microscope,
  Lightbulb,
  Flame,
  Volume2,
  StopCircle,
  Heart,
  MessageSquare,
  Keyboard,
  Zap,
  Shield,
  Brain,
  ChevronRight
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useAuth } from '@/hooks/useAuth'
import Orb from '@/components/ui/Orb'

// Web Speech API types
declare global {
  interface Window {
    SpeechRecognition: any
    webkitSpeechRecognition: any
  }
}

interface Message {
  id: string
  text: string
  isUser: boolean
  timestamp: string
}

// Decorative floating particles
function FloatingParticles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 rounded-full bg-primary/20"
          initial={{
            x: Math.random() * 100 + '%',
            y: '100%',
            opacity: 0
          }}
          animate={{
            y: '-100%',
            opacity: [0, 0.5, 0],
          }}
          transition={{
            duration: 8 + Math.random() * 4,
            repeat: Infinity,
            delay: i * 1.5,
            ease: 'linear'
          }}
        />
      ))}
    </div>
  )
}

export function Chat() {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const location = useLocation()

  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [useRecords, setUseRecords] = useState(false)

  // Voice states
  const [isListening, setIsListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const [voiceMode, setVoiceMode] = useState(false) // NEW: Dedicated voice mode
  const [voiceTranscript, setVoiceTranscript] = useState('') // What user said in voice mode
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const recognitionRef = useRef<any>(null)
  const shouldListenRef = useRef(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const hasAutoSentRef = useRef(false)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Handle auto-send from redirect
  useEffect(() => {
    if (location.state?.autoSend && location.state?.prompt && !hasAutoSentRef.current) {
      hasAutoSentRef.current = true
      handleSendMessage(location.state.prompt)
      window.history.replaceState({}, document.title)
    }
  }, [location.state])

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      stopSpeaking()
      stopListening()
    }
  }, [])

  // Start voice mode - opens Orb interface
  const startVoiceMode = () => {
    setVoiceMode(true)
    setVoiceTranscript('')
    setVoiceError(null)
    startListening()
  }

  // Exit voice mode
  const exitVoiceMode = () => {
    stopListening()
    stopSpeaking()
    setVoiceMode(false)
    setVoiceTranscript('')
  }

  // Voice Recognition
  const startListening = () => {
    setVoiceError(null)
    setVoiceTranscript('')

    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setVoiceError('Voice input not supported. Please use Chrome or Edge.')
      return
    }

    shouldListenRef.current = true
    setIsListening(true)

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SpeechRecognition()

    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = i18n.language === 'hi' ? 'hi-IN' : 'en-US'

    recognition.onstart = () => {
      console.log('🎤 Voice recognition started')
    }

    recognition.onresult = (event: any) => {
      let finalTranscript = ''
      let interimTranscript = ''

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript
        } else {
          interimTranscript += event.results[i][0].transcript
        }
      }

      const currentText = finalTranscript || interimTranscript
      if (currentText) {
        if (voiceMode) {
          setVoiceTranscript(currentText)
        } else {
          setInputValue(currentText)
        }
      }
    }

    recognition.onerror = (event: any) => {
      console.warn('Speech error:', event.error)

      if (event.error === 'not-allowed') {
        shouldListenRef.current = false
        setIsListening(false)
        setVoiceError('Microphone access denied. Please allow microphone access.')
      } else if (event.error === 'no-speech') {
        return
      } else if (event.error === 'network') {
        shouldListenRef.current = false
        setIsListening(false)
        setVoiceError('Network error. Please check your connection.')
      } else {
        shouldListenRef.current = false
        setIsListening(false)
        setVoiceError(`Voice error: ${event.error}`)
      }
    }

    recognition.onend = () => {
      if (shouldListenRef.current) {
        setTimeout(() => {
          if (shouldListenRef.current) {
            try {
              recognition.start()
            } catch (e) {
              console.error('Failed to restart recognition', e)
            }
          }
        }, 100)
      } else {
        setIsListening(false)
      }
    }

    recognitionRef.current = recognition
    try {
      recognition.start()
    } catch (e) {
      console.error('Failed to start recognition', e)
      setVoiceError('Could not start voice recognition')
    }
  }

  const stopListening = () => {
    shouldListenRef.current = false
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      setIsListening(false)
    }
  }

  // Play AI voice response
  const playVoiceResponse = async (text: string) => {
    try {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.currentTime = 0
        audioRef.current = null
      }

      window.speechSynthesis.cancel()
      setIsSpeaking(true)

      const response = await fetch('http://127.0.0.1:8000/synthesize_voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text,
          language: i18n.language || 'en',
        }),
      })

      if (!response.ok) {
        throw new Error('Voice synthesis failed')
      }

      const audioBlob = await response.blob()
      const audioUrl = URL.createObjectURL(audioBlob)

      const audio = new Audio(audioUrl)
      audioRef.current = audio

      audio.onended = () => {
        setIsSpeaking(false)
        URL.revokeObjectURL(audioUrl)
        audioRef.current = null
      }

      audio.onerror = () => {
        setIsSpeaking(false)
        URL.revokeObjectURL(audioUrl)
        audioRef.current = null
        speakText(text)
      }

      await audio.play()

    } catch (error) {
      console.error('Voice playback error:', error)
      setIsSpeaking(false)
      speakText(text)
    }
  }

  // Text to speech fallback
  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()

      const cleanText = text
        .replace(/###/g, '')
        .replace(/\*\*/g, '')
        .replace(/\*/g, '')
        .replace(/[-]/g, '')
        .replace(/[\u{1F600}-\u{1F64F}]/gu, '')
        .replace(/[\u{1F300}-\u{1F5FF}]/gu, '')
        .replace(/[\u{1F680}-\u{1F6FF}]/gu, '')
        .replace(/[\u{1F1E0}-\u{1F1FF}]/gu, '')
        .replace(/[\u{2600}-\u{26FF}]/gu, '')
        .replace(/[\u{2700}-\u{27BF}]/gu, '')
        .replace(/[\u{FE00}-\u{FE0F}]/gu, '')
        .replace(/[\u{1F900}-\u{1F9FF}]/gu, '')
        .replace(/[\u{1FA70}-\u{1FAFF}]/gu, '')
        .trim()

      const utterance = new SpeechSynthesisUtterance(cleanText)
      const voices = window.speechSynthesis.getVoices()

      const preferredVoice = voices.find(v =>
        v.name.includes('Google') ||
        v.name.includes('Zira') ||
        v.name.includes('Natural') ||
        v.name.includes('Enhanced') ||
        (v.lang.startsWith('en') && v.name.includes('Female'))
      )

      if (preferredVoice) utterance.voice = preferredVoice

      utterance.rate = 0.85
      utterance.pitch = 1.1
      utterance.volume = 1.0
      utterance.onstart = () => setIsSpeaking(true)
      utterance.onend = () => setIsSpeaking(false)
      utterance.onerror = () => setIsSpeaking(false)

      window.speechSynthesis.speak(utterance)
    }
  }

  const stopSpeaking = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      audioRef.current = null
    }
    window.speechSynthesis.cancel()
    setIsSpeaking(false)
  }

  // Chat logic
  const addMessage = (text: string, isUser: boolean) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      text,
      isUser,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
    setMessages(prev => [...prev, newMessage])
  }

  // Handle voice message (voice mode only - no text display)
  const handleVoiceMessage = async () => {
    if (!voiceTranscript.trim()) return

    stopListening()
    setIsLoading(true)

    try {
      const response = await fetch('http://127.0.0.1:8000/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: voiceTranscript,
          language: i18n.language || 'en',
          user_id: user?.id,
          use_records: useRecords,
          use_voice: true,
        }),
      })

      const result = await response.json()

      if (result.success) {
        await playVoiceResponse(result.response)
      } else {
        setVoiceError(result.error || 'Failed to get response')
      }
    } catch (error) {
      setVoiceError('Connection error. Please try again.')
    } finally {
      setIsLoading(false)
      setVoiceTranscript('')
      // Restart listening for next question
      if (voiceMode && !isSpeaking) {
        startListening()
      }
    }
  }

  // Handle text message
  const handleSendMessage = async (overrideText?: string) => {
    stopListening()
    stopSpeaking()
    const textToSend = overrideText || inputValue

    if (!textToSend.trim()) return

    addMessage(textToSend, true)
    setInputValue('')
    setIsLoading(true)

    try {
      const response = await fetch('http://127.0.0.1:8000/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          language: i18n.language || 'en',
          user_id: user?.id,
          use_records: useRecords,
          use_voice: false,
        }),
      })

      const result = await response.json()

      if (result.success) {
        addMessage(result.response, false)
      } else {
        addMessage(`⚠️ ${result.error}`, false)
      }
    } catch (error) {
      addMessage('❌ Connection Error: Ensure the FastAPI server is running on port 8000.', false)
    } finally {
      setIsLoading(false)
    }
  }

  const quickActions = [
    { text: 'Severe Headache', icon: '🤕', color: 'from-red-500/20 to-orange-500/20' },
    { text: 'Stomach Pain', icon: '🤢', color: 'from-green-500/20 to-emerald-500/20' },
    { text: 'High Fever', icon: '🌡️', color: 'from-amber-500/20 to-yellow-500/20' },
    { text: 'Anxiety Relief', icon: '😌', color: 'from-purple-500/20 to-pink-500/20' },
  ]

  const features = [
    { icon: Brain, label: 'AI-Powered', color: 'text-purple-500' },
    { icon: Shield, label: 'Private & Secure', color: 'text-green-500' },
    { icon: Zap, label: 'Instant Response', color: 'text-amber-500' },
  ]

  // Markdown components
  const MarkdownComponents = {
    h3: ({ node, ...props }: any) => {
      const text = props.children[0]?.toString().toLowerCase() || ''
      let icon = <Sparkles className="w-5 h-5 text-primary" />
      let colorClass = 'text-primary border-primary/20'

      if (text.includes('cause')) {
        icon = <Flame className="w-5 h-5 text-red-500" />
        colorClass = 'text-red-600 dark:text-red-400 border-red-200 dark:border-red-800'
      } else if (text.includes('scientific')) {
        icon = <Microscope className="w-5 h-5 text-blue-500" />
        colorClass = 'text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800'
      } else if (text.includes('ayurvedic')) {
        icon = <Leaf className="w-5 h-5 text-green-600" />
        colorClass = 'text-green-700 dark:text-green-400 border-green-200 dark:border-green-800'
      } else if (text.includes('golden')) {
        icon = <Lightbulb className="w-5 h-5 text-amber-500" />
        colorClass = 'text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800'
      }

      return (
        <div className={`flex items-center gap-2 mt-6 mb-3 pb-2 border-b ${colorClass} font-bold text-lg`}>
          {icon} <h3 {...props} />
        </div>
      )
    },
    ul: ({ node, ...props }: any) => <ul className="list-disc pl-5 space-y-1.5 mb-4 text-foreground/90" {...props} />,
    strong: ({ node, ...props }: any) => <span className="font-semibold text-primary" {...props} />,
    p: ({ node, ...props }: any) => <p className="mb-3 leading-relaxed text-foreground/90" {...props} />,
  }

  // ============ VOICE MODE UI ============
  if (voiceMode) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-purple-900/50 to-slate-900" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent" />
        <FloatingParticles />

        {/* Main Orb Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          className="relative z-10 flex flex-col items-center"
        >
          {/* Orb */}
          <div className="w-80 h-80 md:w-96 md:h-96 relative">
            <Orb
              hue={isSpeaking ? 120 : isListening ? 200 : 280}
              hoverIntensity={isSpeaking ? 0.8 : 0.4}
              rotateOnHover={true}
              forceHoverState={isListening || isSpeaking}
              backgroundColor="#0a0a1a"
            />

            {/* Center status indicator */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <motion.div
                animate={{
                  scale: isListening ? [1, 1.1, 1] : isSpeaking ? [1, 1.05, 1] : 1
                }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="flex flex-col items-center"
              >
                {isLoading ? (
                  <div className="flex gap-1">
                    {[...Array(3)].map((_, i) => (
                      <motion.div
                        key={i}
                        className="w-3 h-3 bg-white rounded-full"
                        animate={{ y: ['0%', '-50%', '0%'] }}
                        transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.1 }}
                      />
                    ))}
                  </div>
                ) : isSpeaking ? (
                  <Volume2 className="w-12 h-12 text-white/80" />
                ) : isListening ? (
                  <Mic className="w-12 h-12 text-white/80" />
                ) : (
                  <Heart className="w-12 h-12 text-white/80" fill="white" fillOpacity={0.3} />
                )}
              </motion.div>
            </div>
          </div>

          {/* Status Text */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mt-8"
          >
            <h2 className="text-3xl font-bold text-white mb-2">
              {isLoading ? 'Thinking...' : isSpeaking ? 'Speaking...' : isListening ? 'Listening...' : 'Voice Mode'}
            </h2>
            <p className="text-white/60 text-lg max-w-md">
              {isSpeaking
                ? 'Your AI health companion is responding'
                : isListening
                  ? 'Speak your health concern clearly'
                  : 'Tap the mic to start speaking'
              }
            </p>
          </motion.div>

          {/* Voice Transcript */}
          <AnimatePresence>
            {voiceTranscript && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-6 px-8 py-4 rounded-2xl bg-slate-800 border border-slate-700 max-w-lg"
              >
                <p className="text-white/90 text-lg italic">"{voiceTranscript}"</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Error Message */}
          {voiceError && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-4 text-red-400 bg-red-500/20 px-6 py-3 rounded-xl"
            >
              {voiceError}
            </motion.p>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-4 mt-10">
            {/* Main Voice Button */}
            {!isSpeaking && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  if (voiceTranscript && !isListening) {
                    handleVoiceMessage()
                  } else if (isListening) {
                    stopListening()
                    if (voiceTranscript) {
                      handleVoiceMessage()
                    }
                  } else {
                    startListening()
                  }
                }}
                disabled={isLoading}
                className={`w-20 h-20 rounded-full flex items-center justify-center transition-all shadow-2xl ${isListening
                  ? 'bg-red-500 hover:bg-red-600'
                  : 'bg-gradient-to-br from-primary to-blue-600 hover:from-primary/90 hover:to-blue-700'
                  }`}
              >
                {isListening ? (
                  <StopCircle className="w-10 h-10 text-white" />
                ) : (
                  <Mic className="w-10 h-10 text-white" />
                )}
              </motion.button>
            )}

            {/* Stop Speaking Button */}
            {isSpeaking && (
              <motion.button
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={stopSpeaking}
                className="w-20 h-20 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center shadow-2xl"
              >
                <StopCircle className="w-10 h-10 text-white" />
              </motion.button>
            )}
          </div>

          {/* Switch to Text Mode */}
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            onClick={exitVoiceMode}
            className="mt-8 flex items-center gap-2 px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-all border border-white/20"
          >
            <Keyboard className="w-5 h-5" />
            <span>Switch to Text Mode</span>
          </motion.button>
        </motion.div>
      </div>
    )
  }

  // ============ TEXT MODE UI ============
  return (
    <div className="min-h-screen flex flex-col items-center p-4 md:p-6 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-purple-50/30 to-indigo-50 dark:from-slate-900 dark:via-purple-900/20 dark:to-slate-900" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent" />
      </div>
      <FloatingParticles />

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-4xl mb-6"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <motion.div
              whileHover={{ scale: 1.05, rotate: 5 }}
              className="relative"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-primary to-blue-600 rounded-2xl blur-lg opacity-50" />
              <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center shadow-xl">
                <Heart className="w-7 h-7 text-white" fill="white" />
              </div>
            </motion.div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-primary via-purple-600 to-blue-600 bg-clip-text text-transparent">
                Holistic Wellness AI
              </h1>
              <p className="text-sm text-muted-foreground flex items-center gap-2 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                AI Health Companion Online
              </p>
            </div>
          </div>

          {/* Feature badges */}
          <div className="hidden md:flex items-center gap-3">
            {features.map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-card border border-border"
              >
                <f.icon className={`w-4 h-4 ${f.color}`} />
                <span className="text-xs font-medium text-muted-foreground">{f.label}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Main Chat Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="w-full max-w-4xl flex-1"
      >
        <Card className="h-[70vh] flex flex-col shadow-2xl rounded-3xl overflow-hidden border bg-card relative">
          {/* Gradient border effect */}
          <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/20 via-purple-500/10 to-blue-500/20 -z-10" />
          <div className="absolute inset-[1px] rounded-3xl bg-card -z-10" />

          {/* Messages Area */}
          <CardContent className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center p-6">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', delay: 0.2 }}
                  className="relative mb-8"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-full blur-2xl opacity-30 scale-150" />
                  <motion.div
                    animate={{ rotate: [0, 5, -5, 0] }}
                    transition={{ duration: 6, repeat: Infinity }}
                    className="relative w-24 h-24 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-full flex items-center justify-center shadow-2xl"
                  >
                    <Sparkles className="w-12 h-12 text-white" />
                  </motion.div>
                </motion.div>

                <motion.h2
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="text-2xl md:text-3xl font-bold mb-3 bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent"
                >
                  How can I help you today?
                </motion.h2>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="text-muted-foreground mb-8 max-w-md"
                >
                  Describe your symptoms or ask any health-related question. I combine modern medicine with holistic approaches.
                </motion.p>

                <div className="grid grid-cols-2 gap-3 w-full max-w-md">
                  {quickActions.map((action, i) => (
                    <motion.button
                      key={i}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 + i * 0.1 }}
                      whileHover={{ scale: 1.03, y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleSendMessage(action.text)}
                      className={`p-4 rounded-2xl bg-gradient-to-br ${action.color} border border-border hover:border-primary/30 transition-all text-left group`}
                    >
                      <div className="text-3xl mb-2 group-hover:scale-110 transition-transform inline-block">{action.icon}</div>
                      <div className="text-sm font-semibold text-foreground">{action.text}</div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground mt-1 group-hover:translate-x-1 transition-transform" />
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            <AnimatePresence>
              {messages.map((m) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                  className={`flex w-full gap-3 ${m.isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!m.isUser && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center flex-shrink-0 shadow-lg"
                    >
                      <Bot className="w-5 h-5 text-white" />
                    </motion.div>
                  )}

                  <div
                    className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-5 py-4 shadow-lg relative group ${m.isUser
                      ? 'bg-gradient-to-br from-primary to-blue-600 text-white rounded-br-sm'
                      : 'bg-card border border-border/50 rounded-bl-sm'
                      }`}
                  >
                    {m.isUser ? (
                      <p className="leading-relaxed">{m.text}</p>
                    ) : (
                      <div>
                        <div className="prose prose-sm dark:prose-invert max-w-none">
                          <ReactMarkdown remarkPlugins={[remarkGfm]} components={MarkdownComponents}>
                            {m.text}
                          </ReactMarkdown>
                        </div>
                        <button
                          onClick={() => playVoiceResponse(m.text)}
                          className="absolute -right-12 top-2 p-2 rounded-full hover:bg-primary/10 text-primary opacity-0 group-hover:opacity-100 transition-all"
                          title="Play Voice"
                        >
                          <Volume2 className="w-5 h-5" />
                        </button>
                      </div>
                    )}
                    <p className={`text-[10px] mt-2 ${m.isUser ? 'text-white/70' : 'text-muted-foreground'}`}>
                      {m.timestamp}
                    </p>
                  </div>

                  {m.isUser && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="w-10 h-10 rounded-2xl bg-gradient-to-br from-slate-600 to-slate-800 flex items-center justify-center flex-shrink-0 shadow-lg"
                    >
                      <User className="w-5 h-5 text-white" />
                    </motion.div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Typing Indicator */}
            <AnimatePresence>
              {isLoading && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex gap-3"
                >
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-lg">
                    <Bot className="w-5 h-5 text-white" />
                  </div>
                  <div className="bg-card border border-border/50 rounded-2xl px-5 py-4 flex items-center gap-3 shadow-lg">
                    <div className="flex gap-1">
                      {[...Array(3)].map((_, i) => (
                        <motion.div
                          key={i}
                          className="w-2.5 h-2.5 bg-primary rounded-full"
                          animate={{ y: ['0%', '-50%', '0%'] }}
                          transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.1 }}
                        />
                      ))}
                    </div>
                    <span className="text-sm text-muted-foreground">Analyzing your symptoms...</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <div ref={messagesEndRef} />
          </CardContent>

          {/* Input Bar */}
          <div className="p-4 bg-gradient-to-t from-card via-card to-card/50 border-t border-border/30">
            <div className="flex gap-3 items-center">
              {/* Voice Mode Button */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={startVoiceMode}
                className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 flex items-center justify-center shadow-lg transition-all"
                title="Voice Mode"
              >
                <Mic className="w-5 h-5 text-white" />
              </motion.button>

              {/* Text Input */}
              <div className="flex-1 relative">
                <Input
                  value={inputValue}
                  onChange={e => setInputValue(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                  placeholder="Type your health question..."
                  disabled={isLoading}
                  className="h-12 rounded-2xl bg-background/50 border-border/50 focus:border-primary pr-14 text-base placeholder:text-muted-foreground/50"
                />
                <Button
                  onClick={() => handleSendMessage()}
                  disabled={isLoading || !inputValue.trim()}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 rounded-xl p-0 bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-700 shadow-lg"
                >
                  <Send className="w-4 h-4 text-white" />
                </Button>
              </div>
            </div>

            {/* Records Toggle */}
            <div className="mt-3 flex justify-center">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setUseRecords(!useRecords)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full transition-all ${useRecords
                  ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                  : 'bg-card border border-border/50 text-muted-foreground hover:border-primary/30 hover:text-foreground'
                  }`}
              >
                <div className={`w-2.5 h-2.5 rounded-full transition-colors ${useRecords ? 'bg-emerald-500' : 'bg-muted-foreground/30'}`} />
                <span className="text-sm font-medium">
                  {useRecords ? '✓ Using Medical Records' : 'Enable Medical Records Access'}
                </span>
              </motion.button>
            </div>
          </div>
        </Card>
      </motion.div>
    </div>
  )
}