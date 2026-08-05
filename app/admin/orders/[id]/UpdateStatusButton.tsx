'use client'

import { useRouter } from 'next/navigation'
import { updateOrderStatusAction } from '@/lib/actions/admin'
import { Button } from '@/components/ui/Button'

export function UpdateStatusButton({
  orderId,
  newStatus,
  label,
}: {
  orderId: string
  newStatus: string
  label: string
}) {
  const router = useRouter()

  const handleUpdate = async () => {
    await updateOrderStatusAction(orderId, newStatus)
    router.refresh()
  }

  const variant = newStatus === 'CANCELLED' ? 'danger' as const
    : newStatus === 'SHIPPED' ? 'primary' as const
    : 'primary' as const

  return (
    <form action={handleUpdate} className="flex-1">
      <Button type="submit" variant={variant} className="w-full">
        {label}
      </Button>
    </form>
  )
}
