'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { updateCartItemAction, removeCartItemAction } from '@/lib/actions/cart'
import { formatPrice } from '@/lib/utils'

type CartItem = {
  id: string
  quantity: number
  product: {
    id: string
    name: string
    price: number
    image: string
    stock: number
    status: string
  }
}

export function CartItemRow({ item }: { item: CartItem }) {
  const router = useRouter()
  const isOffline = item.product.status !== 'ACTIVE'

  const handleQuantity = async (newQty: number) => {
    await updateCartItemAction(item.id, newQty)
    router.refresh()
  }

  const handleRemove = async () => {
    await removeCartItemAction(item.id)
    router.refresh()
  }

  return (
    <div className={`flex items-center gap-4 py-4 border-b border-zinc-100 ${isOffline ? 'opacity-60' : ''}`}>
      {/* Image */}
      <div className="w-20 h-20 bg-zinc-100 rounded-lg overflow-hidden relative shrink-0">
        <Image
          src={item.product.image}
          alt={item.product.name}
          fill
          className="object-cover"
          sizes="80px"
        />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <h3 className="text-sm font-medium text-zinc-900 truncate">{item.product.name}</h3>
        {isOffline && <p className="text-xs text-red-500 mt-0.5">已下架</p>}
        <p className="text-sm text-red-500 mt-1">{formatPrice(item.product.price)}</p>
      </div>

      {/* Quantity */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => handleQuantity(item.quantity - 1)}
          className="w-7 h-7 rounded border border-zinc-300 flex items-center justify-center text-zinc-600 hover:bg-zinc-50 text-sm cursor-pointer"
          disabled={item.quantity <= 1}
        >
          -
        </button>
        <span className="w-8 text-center text-sm">{item.quantity}</span>
        <button
          onClick={() => handleQuantity(item.quantity + 1)}
          className="w-7 h-7 rounded border border-zinc-300 flex items-center justify-center text-zinc-600 hover:bg-zinc-50 text-sm cursor-pointer"
          disabled={item.quantity >= item.product.stock}
        >
          +
        </button>
      </div>

      {/* Subtotal */}
      <span className="text-sm font-medium text-zinc-900 w-20 text-right">
        {formatPrice(item.product.price * item.quantity)}
      </span>

      {/* Remove */}
      <button
        onClick={handleRemove}
        className="text-zinc-400 hover:text-red-500 transition-colors cursor-pointer shrink-0"
        title="删除"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}
