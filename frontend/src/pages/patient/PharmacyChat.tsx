import { useState, useRef, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import {
    Send,
    Mic,
    Bot,
    StopCircle,
    ShieldCheck,
    Pill
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useAuth } from '@/hooks/useAuth'

interface Message {
    id: string
    text: string
    isUser: boolean
    timestamp: string
}

function VoiceWaveform() {
    return (
        <div className="flex items-center gap-1 h-12">
            {[...Array(5)].map((_, i) => (
                <motion.div
                    key={i}
                    className="w-1 bg-gradient-to-t from-indigo-500 to-blue-500 rounded-full"
                    animate={{
                        height: ['20%', `${40 + Math.random() * 60}%`, '20%'],
                    }}
                    transition={{
                        duration: 0.8 + Math.random() * 0.4,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: i * 0.1,
                    }}
                />
            ))}
        </div>
    )
}

export function PharmacyChat() {
    const { i18n } = useTranslation()
    const { user } = useAuth()

    const [messages, setMessages] = useState<Message[]>([])
    const [inputValue, setInputValue] = useState('')
    const [isLoading, setIsLoading] = useState(false)

    // Voice states
    const [isListening, setIsListening] = useState(false)
    const [isSpeaking, setIsSpeaking] = useState(false)
    const [voiceError, setVoiceError] = useState<string | null>(null)

    const recognitionRef = useRef<any>(null)
    const shouldListenRef = useRef(false)
    const messagesEndRef = useRef<HTMLDivElement>(null)

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }

    useEffect(() => {
        scrollToBottom()
    }, [messages])

    const startListening = () => {
        setVoiceError(null)
        if (!shouldListenRef.current) setInputValue('')
        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            setVoiceError('Voice input not supported.')
            return
        }

        shouldListenRef.current = true
        setIsListening(true)
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
        const recognition = new SpeechRecognition()
        recognition.continuous = true
        recognition.interimResults = true
        recognition.lang = i18n.language === 'hi' ? 'hi-IN' : 'en-US'

        recognition.onresult = (event: any) => {
            let currentText = ''
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                currentText += event.results[i][0].transcript
            }
            if (currentText) setInputValue(currentText)
        }

        recognition.onerror = (event: any) => {
            setIsListening(false)
            setVoiceError(`Voice error: ${event.error}`)
        }

        recognition.onend = () => {
            if (shouldListenRef.current) {
                setTimeout(() => recognition.start(), 100)
            } else {
                setIsListening(false)
            }
        }

        recognitionRef.current = recognition
        recognition.start()
    }

    const stopListening = () => {
        shouldListenRef.current = false
        if (recognitionRef.current) {
            recognitionRef.current.stop()
            setIsListening(false)
        }
    }

    const speakText = (text: string) => {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel()
            const cleanText = text.replace(/[#*_-]/g, '').trim()
            const utterance = new SpeechSynthesisUtterance(cleanText)
            utterance.onstart = () => setIsSpeaking(true)
            utterance.onend = () => setIsSpeaking(false)
            window.speechSynthesis.speak(utterance)
        }
    }

    const handleSendMessage = async (overrideText?: string) => {
        stopListening()
        const textToSend = overrideText || inputValue
        if (!textToSend.trim()) return

        const newMessage = {
            id: Date.now().toString(),
            text: textToSend,
            isUser: true,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
        setMessages(prev => [...prev, newMessage])
        setInputValue('')
        setIsLoading(true)

        try {
            const response = await fetch('http://localhost:8000/pharmacy/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: textToSend,
                    patient_id: user?.id,
                    language: i18n.language || 'en',
                }),
            })
            const result = await response.json()
            if (result.success) {
                const aiMessage = {
                    id: (Date.now() + 1).toString(),
                    text: result.response,
                    isUser: false,
                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                }
                setMessages(prev => [...prev, aiMessage])
                speakText(result.response)
            } else {
                setMessages(prev => [...prev, {
                    id: Date.now().toString(),
                    text: `⚠️ ${result.error || "I'm having trouble connecting to pharmacy records. Please try again."}`,
                    isUser: false,
                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                }])
            }
        } catch (error) {
            setMessages(prev => [...prev, {
                id: Date.now().toString(),
                text: "❌ Service connection failed. Please ensure the backend is running.",
                isUser: false,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            }])
        } finally {
            setIsLoading(false)
        }
    }

    const quickActions = [
        { text: 'Medicines for Cough', icon: '💊' },
        { text: 'Check Paracetamol Stock', icon: '📦' },
        { text: 'Refill My Meds', icon: '🔄' },
        { text: 'Side Effects Query', icon: '❓' },
    ]

    const MarkdownComponents = {
        h3: ({ node, ...props }: any) => (
            <div className="flex items-center gap-2 mt-4 mb-2 font-bold text-lg text-indigo-600 border-b border-indigo-100 pb-1">
                <Pill className="w-5 h-5" /> <h3 {...props} />
            </div>
        ),
        ul: ({ node, ...props }: any) => <ul className="list-disc pl-5 space-y-1 mb-4" {...props} />,
        strong: ({ node, ...props }: any) => <span className="font-semibold text-indigo-700 bg-indigo-50 px-1 rounded" {...props} />,
    }

    return (
        <div className="min-h-screen flex flex-col items-center p-4 md:p-6 bg-slate-50/50">
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-4xl mb-6 flex items-center justify-between"
            >
                <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-500 flex items-center justify-center shadow-lg">
                        <ShieldCheck className="w-7 h-7 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-blue-600">Expert Pharmacy Agent</h1>
                        <p className="text-sm text-muted-foreground">Clinical Pharmacist AI Companion</p>
                    </div>
                </div>
            </motion.div>

            <Card className="w-full max-w-4xl h-[75vh] flex flex-col shadow-xl rounded-3xl overflow-hidden border-indigo-100 bg-white relative">
                <AnimatePresence>
                    {isListening && (
                        <motion.div className="absolute inset-0 z-50 bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
                            <VoiceWaveform />
                            <h3 className="text-2xl font-bold mt-6">Listening...</h3>
                            <p className="text-muted-foreground mt-2">Describe your symptoms or ask about medicines</p>
                            <div className="mt-8 flex gap-3">
                                <Button variant="outline" onClick={stopListening} className="rounded-full px-8">Stop</Button>
                                <Button onClick={() => handleSendMessage()} className="rounded-full px-8 bg-indigo-600">Analyze</Button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <CardContent className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
                    {messages.length === 0 && (
                        <div className="h-full flex flex-col items-center justify-center text-center">
                            <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mb-6">
                                <Pill className="w-10 h-10 text-indigo-500" />
                            </div>
                            <h2 className="text-xl font-semibold text-slate-800 mb-6">How can I assist you with your medications?</h2>
                            <div className="grid grid-cols-2 gap-3 w-full max-w-lg">
                                {quickActions.map((action, i) => (
                                    <button key={i} onClick={() => handleSendMessage(action.text)} className="p-4 rounded-2xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all text-left group">
                                        <span className="text-xl mb-1 block">{action.icon}</span>
                                        <span className="text-sm font-medium text-slate-700 group-hover:text-indigo-700">{action.text}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {messages.map(m => (
                        <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex gap-3 ${m.isUser ? 'justify-end' : 'justify-start'}`}>
                            {!m.isUser && <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0 mt-1"><Bot className="w-4 h-4 text-indigo-600" /></div>}
                            <div className={`max-w-[85%] rounded-2xl px-5 py-3 shadow-sm ${m.isUser ? 'bg-indigo-600 text-white' : 'bg-slate-50 border border-slate-100'}`}>
                                <div className="prose prose-sm max-w-none">
                                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={MarkdownComponents}>{m.text}</ReactMarkdown>
                                </div>
                                <span className={`text-[10px] mt-1 block opacity-60`}>{m.timestamp}</span>
                            </div>
                        </motion.div>
                    ))}
                    {isLoading && <div className="flex gap-2 items-center text-xs text-muted-foreground ml-10"><Bot className="w-4 h-4 animate-bounce" /> Analyzing records...</div>}
                    <div ref={messagesEndRef} />
                </CardContent>

                <div className="p-4 border-t border-slate-100 bg-slate-50/30">
                    <div className="flex gap-2">
                        <Button variant="ghost" onClick={startListening} className={`rounded-full w-12 h-12 p-0 bg-white border ${isListening ? 'border-red-500 text-red-500' : 'border-indigo-100 text-indigo-600'}`}>{isListening ? <StopCircle /> : <Mic />}</Button>
                        <Input value={inputValue} onChange={e => setInputValue(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendMessage()} placeholder="Ask about medicines or health advice..." className="rounded-full bg-white h-12" />
                        <Button onClick={() => handleSendMessage()} className="rounded-full w-12 h-12 p-0 bg-indigo-600 shadow-lg shadow-indigo-200"><Send className="w-5 h-5" /></Button>
                    </div>
                </div>
            </Card>
        </div>
    )
}
