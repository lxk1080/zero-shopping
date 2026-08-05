import { prisma } from '@/lib/prisma'
import { ProductGrid } from '@/components/store/ProductGrid'
import { SearchBar } from '@/components/store/SearchBar'
import { Pagination } from '@/components/ui/Pagination'
import { PAGE_SIZE_STORE } from '@/lib/utils'

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const sp = await searchParams
  const q = sp.q?.toString() || ''
  const page = Math.max(1, parseInt(sp.page?.toString() || '1'))

  if (!q) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <SearchBar />
        <ProductGrid products={[]} />
      </div>
    )
  }

  const where = {
    status: 'ACTIVE' as const,
    name: { contains: q },
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { createdAt: 'desc' as const },
      skip: (page - 1) * PAGE_SIZE_STORE,
      take: PAGE_SIZE_STORE,
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        image: true,
        sales: true,
        category: { select: { name: true, slug: true } },
      },
    }),
    prisma.product.count({ where }),
  ])

  const totalPages = Math.ceil(total / PAGE_SIZE_STORE)

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <SearchBar defaultValue={q} />
      <p className="text-sm text-zinc-500">
        {q ? `搜索"${q}"，找到 ${total} 件商品` : ''}
      </p>
      <ProductGrid products={products} />
      <Pagination totalPages={totalPages} currentPage={page} baseUrl={`/search?q=${encodeURIComponent(q)}`} />
    </div>
  )
}
