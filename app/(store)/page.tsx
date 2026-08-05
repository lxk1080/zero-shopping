import { prisma } from '@/lib/prisma'
import { CategoryFilter } from '@/components/store/CategoryFilter'
import { ProductGrid } from '@/components/store/ProductGrid'
import { SortSelect } from '@/components/store/SortSelect'
import { Pagination } from '@/components/ui/Pagination'
import { getSortOrderBy, PAGE_SIZE_STORE } from '@/lib/utils'

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const sp = await searchParams
  const category = sp.category?.toString()
  const sort = sp.sort?.toString()
  const page = Math.max(1, parseInt(sp.page?.toString() || '1'))

  // Build where
  const where: Record<string, unknown> = { status: 'ACTIVE' }
  if (category) {
    where.category = { slug: category }
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: getSortOrderBy(sort),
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
      {/* Category Filter */}
      <CategoryFilter current={category} />

      {/* Sort + Count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-500">共 {total} 件商品</p>
        <SortSelect currentSort={sort || 'new'} />
      </div>

      {/* Product Grid */}
      <ProductGrid products={products} />

      {/* Pagination */}
      <Pagination totalPages={totalPages} currentPage={page} baseUrl={`/${category ? `?category=${category}` : ''}`} />
    </div>
  )
}
