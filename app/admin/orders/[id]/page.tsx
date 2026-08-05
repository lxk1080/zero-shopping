import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { formatPrice } from '@/lib/utils'
import { OrderStatusBadge } from '@/components/store/OrderStatusBadge'
import { UpdateStatusButton } from './UpdateStatusButton'
import Image from 'next/image'

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true, user: { select: { name: true, email: true } } },
  })

  if (!order) notFound()

  const transitions: Record<string, { status: string; label: string }[]> = {
    PENDING: [{ status: 'PAID', label: '标记已支付' }],
    PAID: [{ status: 'SHIPPED', label: '发货' }],
    SHIPPED: [{ status: 'COMPLETED', label: '完成' }],
    COMPLETED: [],
    CANCELLED: [],
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">订单详情</h1>
          <p className="text-xs text-zinc-400 mt-1">{order.orderNo}</p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      {/* User */}
      <div className="bg-white rounded-xl border border-zinc-200 p-4">
        <h3 className="text-sm font-medium text-zinc-500 mb-2">用户信息</h3>
        <p className="text-sm text-zinc-900">{order.user.name}（{order.user.email}）</p>
      </div>

      {/* Items */}
      <div className="bg-white rounded-xl border border-zinc-200 divide-y divide-zinc-100">
        {order.items.map((item) => (
          <div key={item.id} className="flex items-center gap-3 px-4 py-3">
            <div className="w-14 h-14 bg-zinc-100 rounded-lg overflow-hidden relative shrink-0">
              <Image src={item.productImage} alt={item.productName} fill className="object-cover" sizes="56px" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-zinc-900 truncate">{item.productName}</p>
              <p className="text-xs text-zinc-400">{formatPrice(item.price)} × {item.quantity}</p>
            </div>
            <span className="text-sm font-medium">{formatPrice(item.price * item.quantity)}</span>
          </div>
        ))}
      </div>

      {/* Receiver */}
      <div className="bg-white rounded-xl border border-zinc-200 p-4">
        <h3 className="text-sm font-medium text-zinc-500 mb-2">收货信息</h3>
        <p className="text-sm">{order.receiverName} {order.receiverPhone}</p>
        <p className="text-sm text-zinc-500 mt-1">{order.receiverAddr}</p>
        {order.remark && <p className="text-xs text-zinc-400 mt-1">备注：{order.remark}</p>}
      </div>

      {/* Total */}
      <div className="text-right">
        <span className="text-xl font-bold text-red-500">{formatPrice(order.totalAmount)}</span>
      </div>

      {/* Admin Actions */}
      {transitions[order.status].length > 0 && (
        <div className="flex gap-3">
          {transitions[order.status].map((t) => (
            <UpdateStatusButton key={t.status} orderId={order.id} newStatus={t.status} label={t.label} />
          ))}
        </div>
      )}
    </div>
  )
}
