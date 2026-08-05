import { Badge } from '@/components/ui/Badge'

const STATUS_MAP: Record<string, { label: string; color: 'yellow' | 'blue' | 'purple' | 'green' | 'gray' }> = {
  PENDING: { label: '待支付', color: 'yellow' },
  PAID: { label: '已支付', color: 'blue' },
  SHIPPED: { label: '已发货', color: 'purple' },
  COMPLETED: { label: '已完成', color: 'green' },
  CANCELLED: { label: '已取消', color: 'gray' },
}

export function OrderStatusBadge({ status }: { status: string }) {
  const info = STATUS_MAP[status] || { label: status, color: 'gray' as const }
  return <Badge color={info.color}>{info.label}</Badge>
}
