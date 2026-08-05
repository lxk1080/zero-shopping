import Link from 'next/link'

export function Pagination({
  totalPages,
  currentPage,
  baseUrl,
}: {
  totalPages: number
  currentPage: number
  baseUrl: string
}) {
  if (totalPages <= 1) return null

  const pages: (number | '...')[] = []
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
      pages.push(i)
    } else if (pages[pages.length - 1] !== '...') {
      pages.push('...')
    }
  }

  const makeHref = (page: number) => {
    const url = new URL(baseUrl, 'http://x')
    if (page > 1) url.searchParams.set('page', String(page))
    else url.searchParams.delete('page')
    return url.pathname + url.search
  }

  return (
    <nav className="flex items-center justify-center gap-1 mt-8">
      {currentPage > 1 && (
        <Link href={makeHref(currentPage - 1)} className="px-3 py-1.5 text-sm text-zinc-600 hover:text-zinc-900 rounded-lg hover:bg-zinc-100">
          上一页
        </Link>
      )}
      {pages.map((p, i) =>
        p === '...' ? (
          <span key={`dots-${i}`} className="px-2 text-zinc-400">...</span>
        ) : (
          <Link
            key={p}
            href={makeHref(p)}
            className={`px-3 py-1.5 text-sm rounded-lg ${
              p === currentPage
                ? 'bg-zinc-900 text-white'
                : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
            }`}
          >
            {p}
          </Link>
        )
      )}
      {currentPage < totalPages && (
        <Link href={makeHref(currentPage + 1)} className="px-3 py-1.5 text-sm text-zinc-600 hover:text-zinc-900 rounded-lg hover:bg-zinc-100">
          下一页
        </Link>
      )}
    </nav>
  )
}
