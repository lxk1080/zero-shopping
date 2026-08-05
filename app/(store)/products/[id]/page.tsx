import Image from 'next/image'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { formatPrice } from '@/lib/utils'
import { AddToCartButton } from '@/components/store/AddToCartButton'
import { Badge } from '@/components/ui/Badge'

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  const product = await prisma.product.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      price: true,
      stock: true,
      image: true,
      images: true,
      description: true,
      sales: true,
      status: true,
      category: { select: { name: true, slug: true } },
    },
  })

  if (!product || product.status !== 'ACTIVE') {
    notFound()
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Image */}
        <div className="aspect-square bg-zinc-100 rounded-xl overflow-hidden relative">
          <Image
            src={product.image}
            alt={product.name}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 50vw"
            priority
          />
        </div>

        {/* Info */}
        <div className="space-y-4">
          <div>
            {product.category && (
              <Badge color="blue">{product.category.name}</Badge>
            )}
          </div>
          <h1 className="text-2xl font-bold text-zinc-900">{product.name}</h1>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-red-500">{formatPrice(product.price)}</span>
            <span className="text-sm text-zinc-400">已售 {product.sales}</span>
          </div>
          <p className="text-sm text-zinc-500">
            库存：{product.stock > 0 ? `${product.stock} 件` : '暂时缺货'}
          </p>
          {product.description && (
            <p className="text-sm text-zinc-600 leading-relaxed">{product.description}</p>
          )}
          <AddToCartButton
            productId={product.id}
            className="w-full !py-3 !text-base"
          />
        </div>
      </div>
    </div>
  )
}
