'use client'

import { useRouter } from 'next/navigation'
import { payOrderAction } from '@/lib/actions/order'
import { Button } from '@/components/ui/Button'

export function PayButton({ orderId }: { orderId: string }) {
  const router = useRouter()

  const handlePay = async () => {
    await payOrderAction(orderId)
    router.refresh()
  }

  return (
    <form action={handlePay}>
      <Button type="submit" variant="primary" className="w-full">
        模拟支付
      </Button>
    </form>
  )
}
