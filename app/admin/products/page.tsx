import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { formatPrice, PAGE_SIZE_ADMIN } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { Pagination } from '@/components/ui/Pagination'
import { DeleteButton } from './DeleteButton'
import Image from 'next/image'

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const sp = await searchParams
  const page = Math.max(1, parseInt(sp.page?.toString() || '1'))
  const q = sp.q?.toString() || ''

  const where: Record<string, unknown> = {}
  if (q) where.name = { contains: q }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE_ADMIN,
      take: PAGE_SIZE_ADMIN,
      include: { category: { select: { name: true } } },
    }),
    prisma.product.count({ where }),
  ])

  const totalPages = Math.ceil(total / PAGE_SIZE_ADMIN)
  const baseUrl = `/admin/products${q ? `?q=${encodeURIComponent(q)}` : ''}`

  return (
    <div className="max-w-5xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-zinc-900">商品管理</h1>
        <Link href="/admin/products/new">
          <Button>新增商品</Button>
        </Link>
      </div>

      {/* Search */}
      <form className="flex gap-2">
        <input name="q" defaultValue={q} placeholder="搜索商品..." className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm w-64" />
        <Button type="submit" variant="secondary" size="sm">搜索</Button>
      </form>

      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 text-zinc-500 text-xs">
              <th className="text-left px-4 py-2 font-medium">图片</th>
              <th className="text-left px-4 py-2 font-medium">名称</th>
              <th className="text-left px-4 py-2 font-medium">分类</th>
              <th className="text-right px-4 py-2 font-medium">价格</th>
              <th className="text-right px-4 py-2 font-medium">库存</th>
              <th className="text-center px-4 py-2 font-medium">状态</th>
              <th className="text-right px-4 py-2 font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-b border-zinc-50">
                <td className="px-4 py-2">
                  <div className="w-10 h-10 rounded bg-zinc-100 overflow-hidden relative">
                    <Image src={p.image} alt={p.name} fill className="object-cover" sizes="40px" />
                  </div>
                </td>
                <td className="px-4 py-2 text-zinc-900">{p.name}</td>
                <td className="px-4 py-2 text-zinc-500">{p.category.name}</td>
                <td className="px-4 py-2 text-right font-medium">{formatPrice(p.price)}</td>
                <td className="px-4 py-2 text-right">{p.stock}</td>
                <td className="px-4 py-2 text-center">
                  <span className={`text-xs ${p.status === 'ACTIVE' ? 'text-green-600' : 'text-zinc-400'}`}>
                    {p.status === 'ACTIVE' ? '上架' : '下架'}
                  </span>
                </td>
                <td className="px-4 py-2 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Link href={`/admin/products/${p.id}/edit`} className="text-xs text-zinc-500 hover:text-zinc-900 px-1">
                      编辑
                    </Link>
                    <DeleteButton productId={p.id} />
                  </div>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-zinc-400">暂无商品</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination totalPages={totalPages} currentPage={page} baseUrl={baseUrl} />
    </div>
  )
}
