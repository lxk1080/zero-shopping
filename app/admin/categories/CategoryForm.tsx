'use client'

import { useActionState } from 'react'
import { useRouter } from 'next/navigation'
import { createCategoryAction } from '@/lib/actions/admin'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export function CategoryForm() {
  const [state, dispatch] = useActionState(createCategoryAction, null)
  const router = useRouter()

  return (
    <form
      action={async (fd) => {
        dispatch(fd)
        router.refresh()
      }}
      className="flex items-end gap-2 bg-white rounded-xl border border-zinc-200 p-3"
    >
      {state?.error && (
        <div className="text-xs text-red-500">{state.error}</div>
      )}
      <div className="w-16">
        <label className="text-xs text-zinc-400">排序</label>
        <Input name="sort" type="number" defaultValue="0" className="!py-1" />
      </div>
      <div className="flex-1">
        <label className="text-xs text-zinc-400">名称</label>
        <Input name="name" required placeholder="分类名" className="!py-1" />
      </div>
      <div className="flex-1">
        <label className="text-xs text-zinc-400">Slug</label>
        <Input name="slug" required placeholder="english-slug" className="!py-1" />
      </div>
      <Button type="submit" size="sm">添加</Button>
    </form>
  )
}
