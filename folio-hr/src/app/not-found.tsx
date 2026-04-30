import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#F3F4F6] text-center px-4">
      <p className="text-6xl font-bold text-[#6347AE] mb-4" style={{ fontFamily: 'GuggenheimSans, sans-serif' }}>
        404
      </p>
      <h1 className="text-xl font-semibold text-[#1A1A1A] mb-2">Page not found</h1>
      <p className="text-sm text-[#3B414B] mb-6">
        The page you&apos;re looking for doesn&apos;t exist.
      </p>
      <Link
        href="/dashboard"
        className="inline-flex items-center px-4 py-2 rounded-lg bg-[#6347AE] text-white text-sm font-medium hover:bg-[#543C96] transition-colors"
      >
        Back to Dashboard
      </Link>
    </div>
  )
}
