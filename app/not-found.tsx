import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="text-center space-y-4">
        <h1 className="text-6xl font-bold text-zinc-200">404</h1>
        <p className="text-zinc-500">页面不存在</p>
        <Link
          href="/"
          className="inline-block text-sm font-medium text-zinc-900 hover:underline"
        >
          返回首页
        </Link>
      </div>
    </div>
  )
}
