'use client'

import { useState } from 'react'
import { Sparkles, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface Capability {
  id: string
  icon: string
  title: string
  description: string
  color: string
}

const CAPABILITIES: Capability[] = [
  {
    id: 'onboarding_insight',
    icon: '🎯',
    title: 'Onboarding Insights',
    description: 'Identify who needs attention',
    color: '#6347AE',
  },
  {
    id: 'attendance_insight',
    icon: '📊',
    title: 'Attendance Analysis',
    description: '7-day attendance trends',
    color: '#9A84D6',
  },
  {
    id: 'draft_announcement',
    icon: '📢',
    title: 'Draft Announcement',
    description: 'Write a company update',
    color: '#1D9E75',
  },
]

export function CopilotWidget() {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState('')
  const [activeCapability, setActiveCapability] = useState<string | null>(null)
  const [announcementTopic, setAnnouncementTopic] = useState('')

  async function runCapability(
    capability: string,
    context?: Record<string, unknown>
  ) {
    setLoading(true)
    setResponse('')
    setActiveCapability(capability)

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
        setResponse(prev => prev + decoder.decode(value))
      }
    } catch {
      setResponse('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleClose() {
    setOpen(false)
    setActiveCapability(null)
    setResponse('')
    setAnnouncementTopic('')
  }

  function handleBack() {
    setActiveCapability(null)
    setResponse('')
    setAnnouncementTopic('')
  }

  return (
    <>
      {/* Floating Action Button */}
      <button
        onClick={() => (open ? handleClose() : setOpen(true))}
        className="fixed bottom-6 right-6 z-50 w-12 h-12 rounded-full bg-brand-400 hover:bg-brand-primary text-white shadow-lg transition-all flex items-center justify-center"
        aria-label={open ? 'Close AI Copilot' : 'Open AI Copilot'}
      >
        {open ? <X className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
      </button>

      {/* Slide-over Panel */}
      {open && (
        <div className="fixed right-0 top-0 bottom-0 z-40 w-[380px] bg-white shadow-2xl flex flex-col border-l border-app-border">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-app-border">
            <div>
              <h3 className="font-semibold text-content-primary text-sm">Folio AI</h3>
              <p className="text-[10px] text-content-tertiary">Powered by Claude</p>
            </div>
            <button onClick={handleClose} aria-label="Close panel">
              <X className="h-4 w-4 text-brand-400" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4">
            {!activeCapability ? (
              /* Capability Cards */
              <div className="space-y-3">
                <p className="text-xs text-content-tertiary">
                  What can I help you with?
                </p>
                {CAPABILITIES.map(cap => (
                  <button
                    key={cap.id}
                    onClick={() => {
                      if (cap.id === 'draft_announcement') {
                        setActiveCapability('draft_announcement')
                      } else {
                        runCapability(cap.id)
                      }
                    }}
                    className="w-full text-left p-3 rounded-xl border border-app-border hover:bg-brand-100 hover:border-brand-primary transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{cap.icon}</span>
                      <div>
                        <p className="text-sm font-medium text-content-primary">
                          {cap.title}
                        </p>
                        <p className="text-xs text-content-tertiary">
                          {cap.description}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : activeCapability === 'draft_announcement' && !response ? (
              /* Announcement Topic Input */
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-content-primary mb-2">
                    What&apos;s the announcement about?
                  </p>
                  <Input
                    placeholder="e.g. Office closed on Dec 25, New health benefits..."
                    value={announcementTopic}
                    onChange={e => setAnnouncementTopic(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && announcementTopic.trim()) {
                        runCapability('draft_announcement', {
                          topic: announcementTopic,
                        })
                      }
                    }}
                  />
                </div>
                <Button
                  onClick={() =>
                    runCapability('draft_announcement', {
                      topic: announcementTopic,
                    })
                  }
                  disabled={!announcementTopic.trim() || loading}
                  className="w-full bg-brand-400 hover:bg-brand-primary text-white"
                >
                  Generate Draft
                </Button>
                <button
                  onClick={handleBack}
                  className="text-xs text-brand-primary hover:underline"
                >
                  Back
                </button>
              </div>
            ) : (
              /* Response Area */
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <button
                    onClick={handleBack}
                    className="text-xs text-brand-primary hover:underline"
                  >
                    Back
                  </button>
                  {!loading && response && (
                    <button
                      onClick={() => navigator.clipboard.writeText(response)}
                      className="text-xs text-brand-primary hover:text-brand-400"
                    >
                      Copy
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
        </div>
      )}
    </>
  )
}
