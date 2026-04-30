export default function AppLoading() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-[#E5E7EB] border-t-[#6347AE] animate-spin" />
        <p className="text-sm text-[#6B7280]">Loading…</p>
      </div>
    </div>
  )
}
