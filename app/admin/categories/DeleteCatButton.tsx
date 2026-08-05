'use client'

import { useRouter } from 'next/navigation'
import { deleteCategoryAction } from '@/lib/actions/admin'

export function DeleteCatButton({ id, name }: { id: string; name: string }) {
  const router = useRouter()

  const handleDelete = async () => {
    if (!confirm(`确定删除分类「${name}」？`)) return
    const result = await deleteCategoryAction(id)
    if (result && 'error' in result) {
      alert(result.error)
    }
    router.refresh()
  }

  return (
    <form action={handleDelete}>
      <button type="submit" className="text-xs text-red-500 hover:text-red-700 cursor-pointer">
        删除
      </button>
    </form>
  )
}
