'use client'

import { useActionState, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createProductAction, updateProductAction } from '@/lib/actions/admin'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import Image from 'next/image'

type Category = { id: string; name: string }

type Props = {
  categories: Category[]
  defaultValues?: {
    id: string
    name: string
    slug: string
    categoryId: string
    price: number
    stock: number
    image: string
    description: string
    status: string
  }
}

export function ProductForm({ categories, defaultValues }: Props) {
  const isEdit = !!defaultValues
  const action = isEdit ? updateProductAction : createProductAction
  const [state, dispatch] = useActionState(action, null)
  const [imageUrl, setImageUrl] = useState(defaultValues?.image || '')
  const [uploading, setUploading] = useState(false)

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (data.url) setImageUrl(data.url)
      else alert(data.error)
    } catch {
      alert('上传失败')
    }
    setUploading(false)
  }

  return (
    <form action={dispatch} className="space-y-4 max-w-lg">
      {state?.error && (
        <div className="bg-red-50 text-red-600 text-sm rounded-lg px-3 py-2">{state.error}</div>
      )}

      {isEdit && <input type="hidden" name="id" value={defaultValues!.id} />}

      <div>
        <label className="block text-sm text-zinc-500 mb-1">商品名称</label>
        <Input name="name" required defaultValue={defaultValues?.name} placeholder="商品名称" />
      </div>

      <div>
        <label className="block text-sm text-zinc-500 mb-1">Slug</label>
        <Input name="slug" required defaultValue={defaultValues?.slug} placeholder="english-slug" />
      </div>

      <div>
        <label className="block text-sm text-zinc-500 mb-1">分类</label>
        <select name="categoryId" required defaultValue={defaultValues?.categoryId} className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm">
          <option value="">选择分类</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-zinc-500 mb-1">价格（元）</label>
          <Input name="price" type="number" step="0.01" min="0.01" required defaultValue={defaultValues ? (defaultValues.price / 100).toFixed(2) : ''} />
        </div>
        <div>
          <label className="block text-sm text-zinc-500 mb-1">库存</label>
          <Input name="stock" type="number" min="0" required defaultValue={defaultValues?.stock} />
        </div>
      </div>

      <div>
        <label className="block text-sm text-zinc-500 mb-1">商品图片</label>
        <div className="flex items-center gap-3">
          <Input name="image" required value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="粘贴图片URL 或 上传" />
          <label className="shrink-0 px-3 py-2 border border-zinc-300 rounded-lg text-sm cursor-pointer hover:bg-zinc-50">
            {uploading ? '上传中...' : '上传'}
            <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
          </label>
        </div>
        {imageUrl && (
          <div className="mt-2 w-24 h-24 rounded-lg overflow-hidden bg-zinc-100 relative">
            <Image src={imageUrl} alt="预览" fill className="object-cover" sizes="96px" />
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm text-zinc-500 mb-1">描述</label>
        <textarea name="description" rows={3} defaultValue={defaultValues?.description} className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
      </div>

      <div>
        <label className="block text-sm text-zinc-500 mb-1">状态</label>
        <select name="status" defaultValue={defaultValues?.status || 'ACTIVE'} className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm">
          <option value="ACTIVE">上架</option>
          <option value="INACTIVE">下架</option>
        </select>
      </div>

      <Button type="submit" className="w-full">{isEdit ? '保存修改' : '创建商品'}</Button>
    </form>
  )
}
