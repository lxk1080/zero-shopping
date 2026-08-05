import { prisma } from '@/lib/prisma'
import { formatPrice } from '@/lib/utils'

export default async function AdminDashboard() {
  const [productCount, orderCount, pendingCount] = await Promise.all([
    prisma.product.count(),
    prisma.order.count(),
    prisma.order.count({ where: { status: 'PENDING' } }),
  ])

  const recentOrders = await prisma.order.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: { user: { select: { name: true } } },
  })

  return (
    <div className="max-w-5xl space-y-6">
      <h1 className="text-xl font-bold text-zinc-900">仪表盘</h1>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <p className="text-sm text-zinc-500">商品总数</p>
          <p className="text-2xl font-bold text-zinc-900 mt-1">{productCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <p className="text-sm text-zinc-500">订单总数</p>
          <p className="text-2xl font-bold text-zinc-900 mt-1">{orderCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <p className="text-sm text-zinc-500">待处理订单</p>
          <p className="text-2xl font-bold text-yellow-600 mt-1">{pendingCount}</p>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-xl border border-zinc-200">
        <div className="px-4 py-3 border-b border-zinc-100">
          <h2 className="text-sm font-medium text-zinc-900">最新订单</h2>
        </div>
        {recentOrders.length === 0 ? (
          <p className="px-4 py-8 text-sm text-zinc-400 text-center">暂无订单</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-100 text-zinc-500 text-xs">
                <th className="text-left px-4 py-2 font-medium">订单号</th>
                <th className="text-left px-4 py-2 font-medium">用户</th>
                <th className="text-right px-4 py-2 font-medium">金额</th>
                <th className="text-right px-4 py-2 font-medium">状态</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((o) => (
                <tr key={o.id} className="border-b border-zinc-50 last:border-0">
                  <td className="px-4 py-2 text-xs text-zinc-400 font-mono">{o.orderNo}</td>
                  <td className="px-4 py-2 text-zinc-600">{o.user.name}</td>
                  <td className="px-4 py-2 text-right font-medium">{formatPrice(o.totalAmount)}</td>
                  <td className="px-4 py-2 text-right">
                    <span className={`text-xs ${o.status === 'PENDING' ? 'text-yellow-600' : o.status === 'PAID' ? 'text-blue-600' : 'text-zinc-400'}`}>
                      {{ PENDING: '待支付', PAID: '已支付', SHIPPED: '已发货', COMPLETED: '已完成', CANCELLED: '已取消' }[o.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
