import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { FileQuestion } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="w-12 h-12 rounded-xl bg-brand-100 flex items-center justify-center mb-4">
        <FileQuestion className="h-6 w-6 text-brand-primary" />
      </div>
      <h2 className="text-lg font-semibold text-content-primary mb-2">Page not found</h2>
      <p className="text-sm text-content-secondary mb-6 max-w-sm">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <Button asChild variant="outline">
        <Link href="/dashboard">Back to Dashboard</Link>
      </Button>
    </div>
  )
}
