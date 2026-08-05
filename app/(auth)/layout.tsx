import Link from 'next/link'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="text-2xl font-bold text-zinc-900">
            Mini Mall
          </Link>
          <p className="text-zinc-500 mt-1 text-sm">微型电商</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-zinc-200 p-6">
          {children}
        </div>
      </div>
    </div>
  )
}
