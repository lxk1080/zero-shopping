import Link from 'next/link'
import { prisma } from '@/lib/prisma'

export async function CategoryFilter({ current }: { current?: string }) {
  const categories = await prisma.category.findMany({ orderBy: { sort: 'asc' } })

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      <Link
        href="/"
        className={`shrink-0 px-3 py-1.5 text-sm rounded-full transition-colors ${
          !current
            ? 'bg-zinc-900 text-white'
            : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
        }`}
      >
        全部
      </Link>
      {categories.map((cat) => (
        <Link
          key={cat.id}
          href={`/?category=${cat.slug}`}
          className={`shrink-0 px-3 py-1.5 text-sm rounded-full transition-colors ${
            current === cat.slug
              ? 'bg-zinc-900 text-white'
              : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
          }`}
        >
          {cat.name}
        </Link>
      ))}
    </div>
  )
}
