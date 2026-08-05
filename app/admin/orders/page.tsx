import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { formatPrice, PAGE_SIZE_ADMIN } from '@/lib/utils'
import { Pagination } from '@/components/ui/Pagination'
import { OrderStatusBadge } from '@/components/store/OrderStatusBadge'

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const sp = await searchParams
  const page = Math.max(1, parseInt(sp.page?.toString() || '1'))
  const status = sp.status?.toString() || ''

  const where: Record<string, unknown> = {}
  if (status) where.status = status

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE_ADMIN,
      take: PAGE_SIZE_ADMIN,
      include: { user: { select: { name: true } } },
    }),
    prisma.order.count({ where }),
  ])

  const totalPages = Math.ceil(total / PAGE_SIZE_ADMIN)

  const statuses = ['', 'PENDING', 'PAID', 'SHIPPED', 'COMPLETED', 'CANCELLED']
  const statusLabels: Record<string, string> = { '': '全部', PENDING: '待支付', PAID: '已支付', SHIPPED: '已发货', COMPLETED: '已完成', CANCELLED: '已取消' }

  return (
    <div className="max-w-5xl space-y-4">
      <h1 className="text-xl font-bold text-zinc-900">订单管理</h1>

      {/* Status filter */}
      <div className="flex gap-2">
        {statuses.map((s) => (
          <Link
            key={s}
            href={`/admin/orders${s ? `?status=${s}` : ''}`}
            className={`px-3 py-1 text-xs rounded-full transition-colors ${
              status === s ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
            }`}
          >
            {statusLabels[s]}
          </Link>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 text-zinc-500 text-xs">
              <th className="text-left px-4 py-2 font-medium">订单号</th>
              <th className="text-left px-4 py-2 font-medium">用户</th>
              <th className="text-right px-4 py-2 font-medium">金额</th>
              <th className="text-center px-4 py-2 font-medium">状态</th>
              <th className="text-right px-4 py-2 font-medium">时间</th>
              <th className="text-right px-4 py-2 font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b border-zinc-50">
                <td className="px-4 py-2 text-xs text-zinc-400 font-mono">{o.orderNo}</td>
                <td className="px-4 py-2 text-zinc-600">{o.user.name}</td>
                <td className="px-4 py-2 text-right font-medium">{formatPrice(o.totalAmount)}</td>
                <td className="px-4 py-2 text-center"><OrderStatusBadge status={o.status} /></td>
                <td className="px-4 py-2 text-right text-xs text-zinc-400">{o.createdAt.toLocaleDateString('zh-CN')}</td>
                <td className="px-4 py-2 text-right">
                  <Link href={`/admin/orders/${o.id}`} className="text-xs text-zinc-500 hover:text-zinc-900">详情</Link>
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-zinc-400">暂无订单</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination totalPages={totalPages} currentPage={page} baseUrl={`/admin/orders${status ? `?status=${status}` : ''}`} />
    </div>
  )
}
