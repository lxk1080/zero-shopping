import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { getCartItems } from '@/lib/cart'
import { formatPrice } from '@/lib/utils'
import { CheckoutForm } from './CheckoutForm'
import { Empty } from '@/components/ui/Empty'
import Image from 'next/image'

export default async function CheckoutPage() {
  const user = await requireUser()
  const items = await getCartItems()

  if (items.length === 0) {
    redirect('/cart')
  }

  const totalAmount = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  )

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-xl font-bold text-zinc-900 mb-6">结算</h1>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        {/* 商品清单 */}
        <div className="md:col-span-3 space-y-3">
          <h2 className="text-sm font-medium text-zinc-500">商品清单</h2>
          <div className="bg-white rounded-xl border border-zinc-200 divide-y divide-zinc-100">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                <div className="w-14 h-14 bg-zinc-100 rounded-lg overflow-hidden relative shrink-0">
                  <Image
                    src={item.product.image}
                    alt={item.product.name}
                    fill
                    className="object-cover"
                    sizes="56px"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-zinc-900 truncate">{item.product.name}</p>
                  <p className="text-xs text-zinc-400">{formatPrice(item.product.price)} × {item.quantity}</p>
                </div>
                <span className="text-sm font-medium text-zinc-900">
                  {formatPrice(item.product.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>
          <div className="flex justify-end text-lg font-bold">
            合计：<span className="text-red-500">{formatPrice(totalAmount)}</span>
          </div>
        </div>

        {/* 收货信息表 */}
        <div className="md:col-span-2">
          <CheckoutForm />
        </div>
      </div>
    </div>
  )
}
