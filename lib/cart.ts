import { prisma } from '@/lib/prisma'
import { getCartOwner } from '@/lib/guest'

export async function getCartItems() {
  const owner = await getCartOwner()
  if (!owner) return []

  const where =
    owner.type === 'user'
      ? { userId: owner.userId }
      : { guestToken: owner.guestToken }

  return prisma.cartItem.findMany({
    where,
    include: {
      product: {
        select: { id: true, name: true, price: true, image: true, stock: true, status: true },
      },
    },
    orderBy: { createdAt: 'asc' },
  })
}

export async function getCartCount() {
  const owner = await getCartOwner()
  if (!owner) return 0

  const where =
    owner.type === 'user'
      ? { userId: owner.userId }
      : { guestToken: owner.guestToken }

  return prisma.cartItem.count({ where })
}
