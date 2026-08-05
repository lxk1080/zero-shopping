import Image from 'next/image'
import Link from 'next/link'
import { formatPrice } from '@/lib/utils'
import { AddToCartButton } from './AddToCartButton'

type Product = {
  id: string
  name: string
  slug: string
  price: number
  image: string
  sales: number
  category: { name: string; slug: string } | null
}

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link href={`/products/${product.id}`} className="group block">
      <div className="aspect-square bg-zinc-100 rounded-lg overflow-hidden relative">
        <Image
          src={product.image}
          alt={product.name}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-300"
          sizes="(max-width: 768px) 50vw, 33vw"
        />
      </div>
      <div className="mt-3 space-y-1">
        <h3 className="text-sm font-medium text-zinc-900 line-clamp-1 group-hover:underline">
          {product.name}
        </h3>
        <div className="flex items-center gap-2">
          <span className="text-base font-semibold text-red-500">{formatPrice(product.price)}</span>
          <span className="text-xs text-zinc-400">已售 {product.sales}</span>
        </div>
        <AddToCartButton
          productId={product.id}
          className="w-full mt-2 !py-1.5 !text-xs"
        />
      </div>
    </Link>
  )
}
