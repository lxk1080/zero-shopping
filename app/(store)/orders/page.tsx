import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatPrice } from '@/lib/utils'
import { OrderStatusBadge } from '@/components/store/OrderStatusBadge'
import { Empty } from '@/components/ui/Empty'

export default async function OrdersPage() {
  const user = await requireUser()

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    include: { items: true },
  })

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-xl font-bold text-zinc-900 mb-6">我的订单</h1>

      {orders.length === 0 ? (
        <Empty message="暂无订单" link="/" linkText="去逛逛" />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.id}`}
              className="block bg-white rounded-xl border border-zinc-200 p-4 hover:border-zinc-300 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-zinc-400">{order.orderNo}</span>
                <OrderStatusBadge status={order.status} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-500">{order.items.length} 件商品</span>
                <span className="text-base font-bold text-zinc-900">{formatPrice(order.totalAmount)}</span>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                {order.createdAt.toLocaleDateString('zh-CN')} {order.createdAt.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
