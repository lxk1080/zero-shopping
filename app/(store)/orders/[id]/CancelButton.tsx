'use client'

import { useRouter } from 'next/navigation'
import { cancelOrderAction } from '@/lib/actions/order'
import { Button } from '@/components/ui/Button'

export function CancelButton({ orderId }: { orderId: string }) {
  const router = useRouter()

  const handleCancel = async () => {
    if (!confirm('确定取消订单吗？')) return
    await cancelOrderAction(orderId)
    router.refresh()
  }

  return (
    <form action={handleCancel}>
      <Button type="submit" variant="secondary" className="w-full">
        取消订单
      </Button>
    </form>
  )
}
