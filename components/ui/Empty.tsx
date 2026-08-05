import Link from 'next/link'

export function Empty({
  message = '暂无数据',
  link,
  linkText,
}: {
  message?: string
  link?: string
  linkText?: string
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <svg className="w-16 h-16 text-zinc-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
      </svg>
      <p className="text-zinc-500 text-sm">{message}</p>
      {link && linkText && (
        <Link href={link} className="mt-3 text-sm text-zinc-900 font-medium hover:underline">
          {linkText}
        </Link>
      )}
    </div>
  )
}
