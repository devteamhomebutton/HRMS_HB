'use client'

import { useState } from 'react'
import { Sparkles, Send, ArrowLeft, Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import Link from 'next/link'

interface Capability {
  id: string
  icon: string
  title: string
  description: string
}

const CAPABILITIES: Capability[] = [
  {
    id: 'onboarding_insight',
    icon: '\uD83C\uDFAF',
    title: 'Onboarding Insights',
    description: 'Identify employees who need attention in their onboarding journey',
  },
  {
    id: 'attendance_insight',
    icon: '\uD83D\uDCCA',
    title: 'Attendance Analysis',
    description: 'Analyze 7-day attendance trends and spot potential issues',
  },
  {
    id: 'draft_announcement',
    icon: '\uD83D\uDCE2',
    title: 'Draft Announcement',
    description: 'Generate a professional company announcement on any topic',
  },
  {
    id: 'generic',
    icon: '\uD83D\uDCAC',
    title: 'Ask Folio AI',
    description: 'Ask any HR-related question and get helpful guidance',
  },
]

export default function AICopilotPage() {
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState('')
  const [activeCapability, setActiveCapability] = useState<string | null>(null)
  const [inputText, setInputText] = useState('')
  const [copied, setCopied] = useState(false)

  async function runCapability(
    capability: string,
    context?: Record<string, unknown>
  ) {
    setLoading(true)
    setResponse('')

    try {
      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ capability, context }),
      })

      if (!res.ok) throw new Error('Failed')

      const reader = res.body?.getReader()
      const decoder = new TextDecoder()

      if (!reader) return

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        setResponse((prev) => prev + decoder.decode(value))
      }
    } catch {
      setResponse('Something went wrong. Please check your API key and try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleCapabilityClick(id: string) {
    setActiveCapability(id)
    setResponse('')
    setInputText('')

    if (id !== 'draft_announcement' && id !== 'generic') {
      runCapability(id)
    }
  }

  function handleSubmit() {
    if (!inputText.trim()) return

    if (activeCapability === 'draft_announcement') {
      runCapability('draft_announcement', { topic: inputText })
    } else if (activeCapability === 'generic') {
      runCapability('generic', { message: inputText })
    }
  }

  function handleBack() {
    setActiveCapability(null)
    setResponse('')
    setInputText('')
  }

  function handleCopy() {
    navigator.clipboard.writeText(response)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const activeInfo = CAPABILITIES.find((c) => c.id === activeCapability)

  return (
    <div className="max-w-3xl">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-brand-primary/10 flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-brand-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-content-primary tracking-tight">
              AI Copilot
            </h1>
            <p className="text-content-secondary text-sm">
              Powered by Claude &mdash; your intelligent HR assistant
            </p>
          </div>
        </div>
      </div>

      {!activeCapability ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {CAPABILITIES.map((cap) => (
            <button
              key={cap.id}
              onClick={() => handleCapabilityClick(cap.id)}
              className="text-left p-5 rounded-xl border border-app-border bg-white hover:bg-brand-100 hover:border-brand-primary transition-all shadow-sm group"
            >
              <span className="text-2xl mb-3 block">{cap.icon}</span>
              <p className="text-sm font-semibold text-content-primary group-hover:text-brand-primary transition-colors">
                {cap.title}
              </p>
              <p className="text-xs text-content-tertiary mt-1 leading-relaxed">
                {cap.description}
              </p>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Back + title */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleBack}
              className="text-brand-primary hover:text-brand-primary-hover transition-colors"
            >
              <ArrowLeft size={18} />
            </button>
            <div className="flex items-center gap-2">
              <span className="text-lg">{activeInfo?.icon}</span>
              <h2 className="text-base font-semibold text-content-primary">
                {activeInfo?.title}
              </h2>
            </div>
          </div>

          {/* Input for announcement / generic */}
          {(activeCapability === 'draft_announcement' || activeCapability === 'generic') &&
            !response && (
              <div className="bg-white rounded-xl border border-app-border p-6 shadow-sm">
                <p className="text-sm font-medium text-content-primary mb-3">
                  {activeCapability === 'draft_announcement'
                    ? "What's the announcement about?"
                    : 'What would you like to know?'}
                </p>
                <div className="flex gap-2">
                  <Input
                    placeholder={
                      activeCapability === 'draft_announcement'
                        ? 'e.g. Office closed on Dec 25, New health benefits...'
                        : 'e.g. What is our leave policy?'
                    }
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSubmit()
                    }}
                  />
                  <Button
                    onClick={handleSubmit}
                    disabled={!inputText.trim() || loading}
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

          {/* Response */}
          {(response || loading) && (
            <div className="bg-white rounded-xl border border-app-border p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs font-medium text-content-tertiary uppercase tracking-wide">
                  AI Response
                </p>
                {!loading && response && (
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1 text-xs text-brand-primary hover:text-brand-primary-hover transition-colors"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3 w-3" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copy
                      </>
                    )}
                  </button>
                )}
              </div>
              <div className="text-sm text-content-primary leading-relaxed whitespace-pre-wrap">
                {response}
                {loading && (
                  <span className="inline-block w-1.5 h-4 bg-brand-primary animate-pulse ml-0.5" />
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
