import React, { useState, useRef, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Send,
  AlertTriangle,
  Mic,
  Bot,
  User,
  Sparkles,
  Leaf,
  Microscope,
  Lightbulb,
  Flame,
  Volume2,
  StopCircle
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useAuth } from '@/hooks/useAuth'

// --- WEB SPEECH API SETUP ---
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

interface Message {
  id: string
  text: string
  isUser: boolean
  timestamp: string
}

export function Chat() {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()

  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [useRecords, setUseRecords] = useState(false)

  // Voice States
  const [isListening, setIsListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [voiceError, setVoiceError] = useState<string | null>(null)

  // REFS for "Keep Alive" Logic
  const recognitionRef = useRef<any>(null)
  const shouldListenRef = useRef(false) // Tracks if user WANTS to listen
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // --- 1. INFINITE SPEECH RECOGNITION ---
  const startListening = () => {
    setVoiceError(null)
    if (!shouldListenRef.current) {
      setInputValue("")
    }

    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert("Voice input is not supported. Please use Chrome.")
      return
    }

    // 1. Set Intent to TRUE
    shouldListenRef.current = true
    setIsListening(true)

    // 2. Initialize
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SpeechRecognition()

    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = i18n.language || 'en-US'

    recognition.onstart = () => {
      console.log("🎤 Mic active")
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
        setInputValue(currentText)
      }
    }

    recognition.onerror = (event: any) => {
      console.warn("Speech Warning:", event.error)
      if (event.error === 'no-speech') return

      if (event.error === 'not-allowed') {
        shouldListenRef.current = false
        setIsListening(false)
        setVoiceError("Microphone denied.")
      }
    }

    recognition.onend = () => {
      // ⚡ FIX: WAIT 100ms BEFORE RESTARTING
      // This gives the browser time to release the mic resource
      if (shouldListenRef.current) {
        console.log("🔄 Browser stopped mic. Restarting in 100ms...")
        setTimeout(() => {
          if (shouldListenRef.current) {
            try {
              recognition.start()
            } catch (e) {
              console.error("Restart failed", e)
            }
          }
        }, 100) // <--- THE MAGIC DELAY
      } else {
        console.log("🛑 Mic stopped by user")
        setIsListening(false)
      }
    }

    recognitionRef.current = recognition
    recognition.start()
  }

  const stopListening = () => {
    shouldListenRef.current = false // <--- Intent set to FALSE
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      setIsListening(false)
    }
  }

  // --- 2. TEXT TO SPEECH ---
  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()

      const cleanText = text
        .replace(/###/g, "")
        .replace(/\*\*/g, "")
        .replace(/\*/g, "")
        .replace(/[-]/g, "")
        .replace(/The Cause/g, "First, let's look at the cause.")
        .replace(/Scientific Solution/g, "From a medical perspective,")

      const utterance = new SpeechSynthesisUtterance(cleanText)
      const voices = window.speechSynthesis.getVoices()
      const preferredVoice = voices.find(v => v.name.includes("Google") || v.name.includes("Zira"))

      if (preferredVoice) utterance.voice = preferredVoice

      utterance.rate = 0.9
      utterance.onstart = () => setIsSpeaking(true)
      utterance.onend = () => setIsSpeaking(false)
      utterance.onerror = () => setIsSpeaking(false)

      window.speechSynthesis.speak(utterance)
    }
  }

  const stopSpeaking = () => {
    window.speechSynthesis.cancel()
    setIsSpeaking(false)
  }

  // --- 3. CHAT LOGIC ---
  const addMessage = (text: string, isUser: boolean) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      text,
      isUser,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
    setMessages((prev) => [...prev, newMessage])
  }

  const handleSendMessage = async (overrideText?: string) => {
    // Stop mic immediately
    stopListening()

    // Determine what text to use
    const textToSend = overrideText || inputValue

    // 🔍 DEBUG LOG: Check your browser console (F12) to see this
    console.log("🚀 Attempting to send:", textToSend)

    if (!textToSend.trim()) {
      console.warn("⚠️ Send cancelled: Text was empty")
      return
    }

    addMessage(textToSend, true)
    // ... rest of the function ...
    setInputValue('')
    setIsLoading(true)

    try {
      const response = await fetch('http://127.0.0.1:5000/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          language: i18n.language || 'en',
          user_id: user?.id,
          use_records: useRecords
        })
      })

      const result = await response.json()

      if (result.success) {
        addMessage(result.response, false)
        speakText(result.response)
      } else {
        addMessage(`⚠️ System Notice: ${result.error}`, false)
      }
    } catch (error) {
      addMessage("❌ Connection Error: Ensure the Python AI server is running.", false)
    } finally {
      setIsLoading(false)
    }
  }

  const quickActions = ["Severe Headache", "Stomach Pain", "High Fever", "Anxiety Relief"]

  // --- MARKDOWN COMPONENT ---
  const MarkdownComponents = {
    h3: ({ node, ...props }: any) => {
      const text = props.children[0]?.toString().toLowerCase() || ""
      let icon = <Sparkles className="w-5 h-5 text-primary" />
      let colorClass = "text-primary border-primary/20"

      if (text.includes("cause")) { icon = <Flame className="w-5 h-5 text-red-500" />; colorClass = "text-red-600 border-red-200" }
      else if (text.includes("scientific")) { icon = <Microscope className="w-5 h-5 text-blue-500" />; colorClass = "text-blue-600 border-blue-200" }
      else if (text.includes("ayurvedic")) { icon = <Leaf className="w-5 h-5 text-green-600" />; colorClass = "text-green-700 border-green-200" }
      else if (text.includes("golden")) { icon = <Lightbulb className="w-5 h-5 text-amber-500" />; colorClass = "text-amber-600 border-amber-200" }

      return (
        <div className={`flex items-center gap-2 mt-6 mb-3 pb-2 border-b ${colorClass} font-bold text-lg`}>
          {icon} <h3 {...props} />
        </div>
      )
    },
    ul: ({ node, ...props }: any) => <ul className="list-disc pl-5 space-y-1 mb-4 text-gray-700" {...props} />,
    strong: ({ node, ...props }: any) => <span className="font-semibold text-gray-900 bg-gray-100 px-1 rounded" {...props} />,
    p: ({ node, ...props }: any) => <p className="mb-3 text-gray-700 leading-relaxed" {...props} />,
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center p-4 md:p-6">

      {/* HEADER */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-4xl mb-6 flex items-center justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <span className="bg-primary/10 p-2 rounded-lg text-primary"><Bot className="w-6 h-6" /></span>
            Holistic Wellness AI
          </h1>
          <p className="text-slate-500 text-sm mt-1 ml-12">Voice-Enabled Health Companion</p>
        </div>
        {isSpeaking && (
          <Button variant="outline" size="sm" onClick={stopSpeaking} className="animate-pulse border-red-200 text-red-600 hover:bg-red-50 flex gap-2">
            <StopCircle className="w-4 h-4" /> Stop Speaking
          </Button>
        )}
      </motion.div>

      {/* CHAT CARD */}
      <Card className="glass-card w-full max-w-4xl h-[75vh] flex flex-col shadow-2xl border-white/20 rounded-3xl overflow-hidden relative">

        {/* LISTENING OVERLAY */}
        <AnimatePresence>
          {isListening && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-white/95 backdrop-blur-sm flex flex-col items-center justify-center"
            >
              <motion.div
                animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 1.5 }}
                className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mb-6"
              >
                <Mic className="w-10 h-10 text-primary" />
              </motion.div>
              <h3 className="text-2xl font-bold text-slate-800 mb-2">I am listening...</h3>
              <p className="text-slate-500">Speak your symptoms clearly</p>
              {voiceError && <p className="text-red-500 mt-4 bg-red-50 px-4 py-2 rounded-lg text-sm">{voiceError}</p>}

              <Button
                variant="destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  // 🔧 FIX: Pass 'inputValue' directly here
                  // This forces it to send the text currently on the screen
                  handleSendMessage(inputValue);
                }}
                className="mt-8 rounded-full px-8"
              >
                Done / Send
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MESSAGES AREA */}
        <CardContent className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 scrollbar-thin scrollbar-thumb-slate-200">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center p-8">
              <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-6"><Sparkles className="w-8 h-8 text-emerald-600" /></div>
              <h2 className="text-xl font-semibold text-slate-800 mb-2">How can I help you today?</h2>
              <div className="grid grid-cols-2 gap-3 w-full max-w-md mt-6">
                {quickActions.map((action, i) => (
                  <Button key={i} variant="outline" className="h-auto py-3 justify-start px-4" onClick={() => handleSendMessage(action)}>{action}</Button>
                ))}
              </div>
            </div>
          )}

          <AnimatePresence>
            {messages.map((m) => (
              <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex w-full gap-3 ${m.isUser ? 'justify-end' : 'justify-start'}`}>
                {!m.isUser && <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1"><Bot className="w-4 h-4 text-emerald-700" /></div>}

                <div className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-5 py-4 shadow-sm relative group ${m.isUser ? 'bg-slate-800 text-white rounded-br-none' : 'bg-white border border-slate-100 rounded-bl-none'}`}>
                  {m.isUser ? <p className="leading-relaxed">{m.text}</p> : (
                    <div>
                      <div className="prose prose-sm max-w-none text-slate-700">
                        <ReactMarkdown remarkPlugins={[remarkGfm]} components={MarkdownComponents}>{m.text}</ReactMarkdown>
                      </div>
                      <button onClick={() => speakText(m.text)} className="absolute -right-8 top-2 p-1.5 rounded-full text-slate-400 hover:text-primary opacity-0 group-hover:opacity-100 transition-opacity" title="Read Aloud">
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                  <p className={`text-[10px] mt-2 text-right ${m.isUser ? 'text-slate-400' : 'text-slate-300'}`}>{m.timestamp}</p>
                </div>
                {m.isUser && <div className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center flex-shrink-0 mt-1"><User className="w-4 h-4 text-slate-600" /></div>}
              </motion.div>
            ))}
          </AnimatePresence>

          {isLoading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center"><Bot className="w-4 h-4 text-emerald-700" /></div>
              <div className="bg-white border border-slate-100 rounded-2xl px-4 py-3 flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce delay-75" />
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce delay-150" />
                <span className="text-xs text-slate-400 ml-2">Analyzing records...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </CardContent>

        {/* INPUT BAR */}
        <div className="p-4 bg-white border-t border-slate-100">
          <div className="flex gap-2 relative">
            <Button
              variant="outline"
              onClick={(e) => { e.preventDefault(); isListening ? stopListening() : startListening(); }}
              className={`rounded-full w-12 h-12 p-0 flex-shrink-0 border-slate-200 transition-all ${isListening ? "bg-red-50 border-red-500 text-red-500 animate-pulse" : "hover:border-primary hover:bg-primary/5 hover:text-primary"}`}
            >
              {isListening ? <StopCircle className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </Button>

            <Input value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()} placeholder="Type or tap the mic to speak..." disabled={isLoading} className="pl-4 pr-12 h-12 rounded-full border-slate-200 focus:border-primary bg-slate-50" />

            <Button onClick={() => handleSendMessage()} disabled={isLoading || !inputValue.trim()} className="absolute right-1 top-1 h-10 w-10 rounded-full p-0 bg-primary hover:bg-primary/90">
              <Send className="w-4 h-4 text-white" />
            </Button>
          </div>

          {/* PERMISSION TOGGLE */}
          <div className="mt-3 flex flex-col items-center gap-2">
            <div
              onClick={() => setUseRecords(!useRecords)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full cursor-pointer border transition-all select-none ${useRecords ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-50 border-slate-200 text-slate-400'}`}
            >
              <div className={`w-3 h-3 rounded-full transition-colors ${useRecords ? 'bg-emerald-500' : 'bg-slate-300'}`} />
              <span className="text-xs font-medium">{useRecords ? "Reading Medical Records ON" : "Reading Medical Records OFF"}</span>
            </div>
            <p className="text-[10px] text-slate-400 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> AI advice. Not a diagnosis.</p>
          </div>
        </div>
      </Card>
    </div>
  )
}