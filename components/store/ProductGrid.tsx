import { Empty } from '@/components/ui/Empty'
import { ProductCard } from './ProductCard'

type Product = {
  id: string
  name: string
  slug: string
  price: number
  image: string
  sales: number
  category: { name: string; slug: string } | null
}

export function ProductGrid({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return <Empty message="暂无商品" />
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  )
}
