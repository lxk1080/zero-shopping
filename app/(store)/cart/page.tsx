import Link from 'next/link'
import { getCartItems } from '@/lib/cart'
import { getSession } from '@/lib/auth'
import { formatPrice } from '@/lib/utils'
import { CartItemRow } from '@/components/store/CartItemRow'
import { Empty } from '@/components/ui/Empty'
import { Button } from '@/components/ui/Button'

export default async function CartPage() {
  const items = await getCartItems()
  const session = await getSession()

  const totalAmount = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  )

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-xl font-bold text-zinc-900 mb-6">
        购物车{items.length > 0 && `（${items.length} 件）`}
      </h1>

      {items.length === 0 ? (
        <Empty message="购物车是空的" link="/" linkText="去逛逛" />
      ) : (
        <>
          {/* List */}
          <div className="bg-white rounded-xl border border-zinc-200 px-4">
            {items.map((item) => (
              <CartItemRow key={item.id} item={item} />
            ))}
          </div>

          {/* Summary */}
          <div className="mt-6 bg-white rounded-xl border border-zinc-200 px-4 py-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-zinc-500">
                合计
              </span>
              <span className="text-xl font-bold text-red-500">
                {formatPrice(totalAmount)}
              </span>
            </div>

            {/* Checkout */}
            {session ? (
              <Button className="w-full mt-4" size="lg">
                <Link href="/checkout" className="block w-full">去结算</Link>
              </Button>
            ) : (
              <div className="mt-4 text-center">
                <Link href="/login?next=/checkout" className="text-sm text-zinc-900 font-medium hover:underline">
                  登录后结算
                </Link>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
