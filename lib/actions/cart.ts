'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { getGuestToken, getCartOwner, removeGuestToken } from '@/lib/guest'

// ========== 加购 ==========

export async function addToCartAction(
  prevState: { error?: string } | null,
  formData: FormData,
) {
  const productId = formData.get('productId')?.toString() || ''
  const qty = parseInt(formData.get('quantity')?.toString() || '1')

  if (!productId) return { error: '缺少商品信息' }

  const product = await prisma.product.findUnique({ where: { id: productId } })
  if (!product || product.status !== 'ACTIVE') {
    return { error: '商品不存在或已下架' }
  }
  if (product.stock < qty) {
    return { error: '库存不足' }
  }

  const session = await getSession()

  if (session) {
    const existing = await prisma.cartItem.findFirst({
      where: { userId: session.id, productId },
    })
    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + qty },
      })
    } else {
      await prisma.cartItem.create({
        data: { userId: session.id, productId, quantity: qty },
      })
    }
  } else {
    const guestToken = await getGuestToken()
    const existing = await prisma.cartItem.findFirst({
      where: { guestToken, productId },
    })
    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + qty },
      })
    } else {
      await prisma.cartItem.create({
        data: { guestToken, productId, quantity: qty },
      })
    }
  }

  revalidatePath('/')
  revalidatePath('/cart')
  revalidatePath('/products/[id]')

  return { success: true }
}

// ========== 修改数量 ==========

export async function updateCartItemAction(itemId: string, newQuantity: number) {
  const owner = await getCartOwner()
  if (!owner) return { error: '未登录' }

  const where = owner.type === 'user'
    ? { id: itemId, userId: owner.userId }
    : { id: itemId, guestToken: owner.guestToken }

  const item = await prisma.cartItem.findFirst({ where, include: { product: true } })
  if (!item) return { error: '购物车项不存在' }

  if (newQuantity <= 0) {
    await prisma.cartItem.delete({ where: { id: itemId } })
  } else {
    if (newQuantity > item.product.stock) return { error: '库存不足' }
    await prisma.cartItem.update({ where: { id: itemId }, data: { quantity: newQuantity } })
  }

  revalidatePath('/cart')
  return { success: true }
}

// ========== 删除 ==========

export async function removeCartItemAction(itemId: string) {
  const owner = await getCartOwner()
  if (!owner) return { error: '未登录' }

  const where = owner.type === 'user'
    ? { id: itemId, userId: owner.userId }
    : { id: itemId, guestToken: owner.guestToken }

  const item = await prisma.cartItem.findFirst({ where })
  if (!item) return { error: '购物车项不存在' }

  await prisma.cartItem.delete({ where: { id: itemId } })

  revalidatePath('/cart')
  return { success: true }
}

// ========== 清空 ==========

export async function clearCartAction() {
  const owner = await getCartOwner()
  if (!owner) return { error: '未登录' }

  const where = owner.type === 'user'
    ? { userId: owner.userId }
    : { guestToken: owner.guestToken }

  await prisma.cartItem.deleteMany({ where })

  revalidatePath('/cart')
  return { success: true }
}

// ========== 登录合并 ==========

export async function mergeGuestCart(userId: string) {
  const { cookies } = await import('next/headers')
  const guestToken = (await cookies()).get('guest_cart')?.value
  if (!guestToken) return

  const guestItems = await prisma.cartItem.findMany({ where: { guestToken } })
  if (guestItems.length === 0) {
    await removeGuestToken()
    return
  }

  await prisma.$transaction(async (tx) => {
    const toDelete: string[] = []
    for (const item of guestItems) {
      const existing = await tx.cartItem.findFirst({
        where: { userId, productId: item.productId },
      })
      if (existing) {
        await tx.cartItem.update({
          where: { id: existing.id },
          data: { quantity: existing.quantity + item.quantity },
        })
        toDelete.push(item.id)
      } else {
        await tx.cartItem.update({
          where: { id: item.id },
          data: { userId, guestToken: null },
        })
      }
    }
  })

  await removeGuestToken()
}
