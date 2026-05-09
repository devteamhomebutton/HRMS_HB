import { PersonForm } from '@/components/people/PersonForm'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function AddPersonPage() {
  return (
    <div className="max-w-2xl">
      {/* Back link */}
      <Link
        href="/people"
        className="inline-flex items-center gap-1.5 text-sm text-[#6B7280] hover:text-[#1A1A1A] mb-6 transition-colors"
      >
        <ArrowLeft size={14} />
        Back to People
      </Link>

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#1A1A1A] tracking-tight">Add person</h1>
        <p className="text-[#3B414B] text-sm mt-1">
          Create a new team member and kick off their onboarding
        </p>
      </div>

      <PersonForm mode="create" />
    </div>
  )
}
