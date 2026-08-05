'use client'

import { useRouter } from 'next/navigation'
import { deleteProductAction } from '@/lib/actions/admin'

export function DeleteButton({ productId }: { productId: string }) {
  const router = useRouter()

  const handleDelete = async () => {
    if (!confirm('确定删除该商品？如有订单关联将改为下架。')) return
    await deleteProductAction(productId)
    router.refresh()
  }

  return (
    <form action={handleDelete}>
      <button type="submit" className="text-xs text-red-500 hover:text-red-700 px-1 cursor-pointer">
        删除
      </button>
    </form>
  )
}
