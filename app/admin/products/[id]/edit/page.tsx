import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { ProductForm } from '@/components/admin/ProductForm'

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [product, categories] = await Promise.all([
    prisma.product.findUnique({ where: { id } }),
    prisma.category.findMany({ orderBy: { sort: 'asc' } }),
  ])

  if (!product) notFound()

  return (
    <div className="max-w-lg space-y-4">
      <h1 className="text-xl font-bold text-zinc-900">编辑商品</h1>
      <ProductForm
        categories={categories}
        defaultValues={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          categoryId: product.categoryId,
          price: product.price,
          stock: product.stock,
          image: product.image,
          description: product.description,
          status: product.status,
        }}
      />
    </div>
  )
}
