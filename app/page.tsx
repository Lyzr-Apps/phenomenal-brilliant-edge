'use client'

import { useState, useEffect, useRef } from 'react'
import { Settings, Send, Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'

interface Priority {
  rank: number
  title: string
  reason: string
  source: string
  deadline?: string
  urgency_score: number
  progress: number
}

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface AgentResponse {
  result: {
    type: 'context_stored' | 'question_answer' | 'priorities'
    message?: string
    priorities?: Priority[]
    answer?: string
    summary?: string
    confirmation?: string
  }
  status: string
  metadata: {
    timestamp: string
  }
}

export default function SecondBrainPage() {
  const [priorities, setPriorities] = useState<Priority[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const getProgressColor = (progress: number): string => {
    if (progress === 0) return 'bg-red-500'
    if (progress === 25) return 'bg-orange-500'
    if (progress === 50) return 'bg-amber-500'
    if (progress === 75) return 'bg-lime-500'
    return 'bg-green-500'
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!inputValue.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInputValue('')
    setLoading(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: inputValue,
          agent_id: '6944478d8c35493b7de6de1a',
        }),
      })

      const data = await response.json()

      if (data.success && data.response) {
        const result = data.response?.result ?? data.response

        let assistantContent = ''

        if (result.type === 'priorities' && result.priorities) {
          const updatedPriorities: Priority[] = result.priorities.map(
            (p: any) => ({
              ...p,
              progress: 0,
            })
          )
          setPriorities(updatedPriorities)

          assistantContent =
            result.message ||
            'Here are your top 3 priorities for today. Click on any card to track progress.'
        } else if (result.type === 'question_answer') {
          assistantContent =
            result.answer ||
            result.summary ||
            'I found relevant information for you. Check the sources above.'
        } else if (result.type === 'context_stored') {
          assistantContent =
            result.confirmation ||
            'Context stored successfully. I will remember this for future reference.'
        } else {
          assistantContent =
            typeof result === 'string' ? result : JSON.stringify(result, null, 2)
        }

        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: assistantContent,
          timestamp: new Date(),
        }

        setMessages((prev) => [...prev, assistantMessage])
      }
    } catch (error) {
      console.error('Error:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error processing your request. Please try again.',
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  const handlePriorityProgress = (index: number, progress: number) => {
    setPriorities((prev) =>
      prev.map((p, i) =>
        i === index
          ? { ...p, progress }
          : p
      )
    )
  }

  const handleClearContext = () => {
    setPriorities([])
    setMessages([])
    setSettingsOpen(false)
  }

  const suggestionChips = [
    "Generate today's priorities",
    "What's urgent?",
    "Sync my context",
  ]

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-8 py-6 flex items-center justify-between">
          <h1 className="text-3xl font-semibold text-gray-900">Second Brain</h1>
          <button
            onClick={() => setSettingsOpen(true)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Settings"
          >
            <Settings size={24} className="text-gray-700" />
          </button>
        </div>
      </div>

      {/* Priority Cards Row */}
      <div className="bg-white px-8 py-8 border-b border-gray-200">
        <div className="max-w-7xl mx-auto">
          {priorities.length > 0 ? (
            <div className="grid grid-cols-3 gap-4">
              {priorities.map((priority, index) => (
                <PriorityCard
                  key={index}
                  priority={priority}
                  onProgressChange={(progress) =>
                    handlePriorityProgress(index, progress)
                  }
                  getProgressColor={getProgressColor}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-4">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="bg-gray-200 rounded-xl h-32 flex items-center justify-center text-gray-500 text-sm font-medium"
                >
                  Ask to generate priorities
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Chat Interface */}
      <div className="flex-1 flex flex-col bg-white max-w-7xl mx-auto w-full">
        <div className="flex-1 overflow-y-auto px-8 py-8 space-y-6">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <div className="mb-8">
                <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                  Welcome to Second Brain
                </h2>
                <p className="text-gray-600">
                  Your personal work intelligence system. Start by asking me to generate your
                  priorities or dump any work context.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 justify-center">
                {suggestionChips.map((chip) => (
                  <button
                    key={chip}
                    onClick={() => {
                      setInputValue(chip)
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors text-sm font-medium"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-lg px-4 py-3 rounded-lg ${
                    message.role === 'user'
                      ? 'bg-gray-200 text-gray-900'
                      : 'bg-gray-100 text-gray-900 border border-gray-200'
                  }`}
                >
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                    {message.content}
                  </p>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input */}
        <div className="border-t border-gray-200 px-8 py-6">
          <form onSubmit={handleSendMessage} className="flex gap-3">
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Talk to your brain..."
              disabled={loading}
              className="flex-1 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-500"
            />
            <Button
              type="submit"
              disabled={loading || !inputValue.trim()}
              className="bg-gray-900 hover:bg-gray-800 text-white rounded-lg px-4 py-2"
            >
              <Send size={20} />
            </Button>
          </form>
        </div>
      </div>

      {/* Settings Modal */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="max-w-md">
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>Manage your integrations and context</DialogDescription>
          <Separator className="my-4" />

          <div className="space-y-4">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-900">Connected Integrations</h3>
              {['Notion', 'Gmail', 'Slack'].map((integration) => (
                <div key={integration} className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">{integration}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-xs text-green-600 font-medium">Connected</span>
                  </div>
                </div>
              ))}
            </div>

            <Separator className="my-4" />

            <Button
              onClick={handleClearContext}
              variant="outline"
              className="w-full border-red-300 text-red-600 hover:bg-red-50"
            >
              Clear All Context
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

interface PriorityCardProps {
  priority: Priority
  onProgressChange: (progress: number) => void
  getProgressColor: (progress: number) => string
}

function PriorityCard({
  priority,
  onProgressChange,
  getProgressColor,
}: PriorityCardProps) {
  const [showProgress, setShowProgress] = useState(false)
  const [copied, setCopied] = useState(false)

  const progressOptions = [0, 25, 50, 75, 100]

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation()
    navigator.clipboard.writeText(priority.title)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const getSourceIcon = (source: string) => {
    const iconClass = 'w-4 h-4'
    switch (source.toLowerCase()) {
      case 'notion':
        return '📄'
      case 'gmail':
        return '📧'
      case 'slack':
        return '💬'
      default:
        return '📌'
    }
  }

  return (
    <div
      className={`${getProgressColor(
        priority.progress
      )} rounded-xl p-6 cursor-pointer transition-all duration-300 relative group text-white shadow-lg hover:shadow-xl`}
      onClick={() => setShowProgress(!showProgress)}
    >
      <div className="flex justify-between items-start mb-3">
        <span className="text-sm font-bold opacity-80">#{priority.rank}</span>
        <button
          onClick={handleCopy}
          className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/20 hover:bg-white/30 p-1 rounded"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
        </button>
      </div>

      <h3
        className={`font-bold text-lg mb-4 ${
          priority.progress === 100 ? 'line-through opacity-60' : ''
        }`}
      >
        {priority.title}
      </h3>

      <div className="flex justify-between items-end">
        <span className="text-xs opacity-75">{getSourceIcon(priority.source)}</span>
        <span className="text-xs opacity-75">
          Score: {priority.urgency_score}
        </span>
      </div>

      {showProgress && (
        <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-gray-900 rounded-lg p-3 flex gap-2 z-50">
          {progressOptions.map((progress) => (
            <button
              key={progress}
              onClick={(e) => {
                e.stopPropagation()
                onProgressChange(progress)
                setShowProgress(false)
              }}
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                priority.progress === progress
                  ? 'bg-white text-gray-900 scale-110'
                  : 'bg-gray-700 text-white hover:bg-gray-600'
              }`}
            >
              {progress === 0 ? '0' : progress === 100 ? '✓' : progress / 25}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
