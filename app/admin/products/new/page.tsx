import { prisma } from '@/lib/prisma'
import { ProductForm } from '@/components/admin/ProductForm'

export default async function NewProductPage() {
  const categories = await prisma.category.findMany({ orderBy: { sort: 'asc' } })

  return (
    <div className="max-w-lg space-y-4">
      <h1 className="text-xl font-bold text-zinc-900">新增商品</h1>
      <ProductForm categories={categories} />
    </div>
  )
}
