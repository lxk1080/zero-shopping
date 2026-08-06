'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { requireUser } from '@/lib/auth'
import { checkoutSchema } from '@/lib/validations'
import { getCartItems } from '@/lib/cart'

function generateOrderNo(): string {
  const now = new Date()
  const date = now.toISOString().slice(2, 10).replace(/-/g, '') // 260805
  const time = now.toTimeString().slice(0, 8).replace(/:/g, '') // 143052
  const rand = Math.floor(Math.random() * 9000 + 1000).toString()
  return `MM${date}${time}${rand}`
}

export async function createOrderAction(
  prevState: { error?: string } | null,
  formData: FormData,
) {
  const user = await requireUser()

  // 1. 校验收货信息
  const raw = {
    name: formData.get('name')?.toString() || '',
    phone: formData.get('phone')?.toString() || '',
    address: formData.get('address')?.toString() || '',
    remark: formData.get('remark')?.toString() || '',
  }
  const parsed = checkoutSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  // 2. 获取购物车
  const cartItems = await getCartItems()
  if (cartItems.length === 0) {
    return { error: '购物车为空' }
  }

  // 3. 事务：校验 → 扣库存 → 建单 → 清购物车
  let orderId = ''
  try {
    const order = await prisma.$transaction(async (tx) => {
      // 逐项校验
      for (const item of cartItems) {
        const product = await tx.product.findUnique({ where: { id: item.productId } })
        if (!product || product.status !== 'ACTIVE') {
          throw new Error(`商品「${item.product.name}」已下架`)
        }
        if (product.stock < item.quantity) {
          throw new Error(`商品「${item.product.name}」库存不足，当前库存 ${product.stock}`)
        }
      }

      // 扣库存 + 增销量
      for (const item of cartItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: { decrement: item.quantity },
            sales: { increment: item.quantity },
          },
        })
      }

      // 计算总金额
      const totalAmount = cartItems.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0,
      )

      // 生成不重复订单号
      let orderNo = generateOrderNo()
      while (await tx.order.findUnique({ where: { orderNo } })) {
        orderNo = generateOrderNo()
      }

      // 创建订单
      const order = await tx.order.create({
        data: {
          orderNo,
          userId: user.id,
          totalAmount,
          receiverName: parsed.data.name,
          receiverPhone: parsed.data.phone,
          receiverAddr: parsed.data.address,
          remark: parsed.data.remark || '',
          items: {
            create: cartItems.map((item) => ({
              productId: item.productId,
              productName: item.product.name,
              productImage: item.product.image,
              price: item.product.price,
              quantity: item.quantity,
            })),
          },
        },
      })

      // 清空购物车
      await tx.cartItem.deleteMany({ where: { userId: user.id } })

      return order
    })

    orderId = order.id
  } catch (e) {
    if (e instanceof Error) {
      return { error: e.message }
    }
    return { error: '下单失败，请重试' }
  }

  revalidatePath('/cart')
  revalidatePath('/orders')
  revalidatePath('/')

  redirect(`/orders/${orderId}`)
}

export async function payOrderAction(orderId: string) {
  const user = await requireUser()

  const order = await prisma.order.findUnique({ where: { id: orderId } })
  if (!order || order.userId !== user.id) {
    return { error: '订单不存在' }
  }
  if (order.status !== 'PENDING') {
    return { error: '订单状态不正确' }
  }

  await prisma.order.update({
    where: { id: orderId },
    data: { status: 'PAID', paidAt: new Date() },
  })

  revalidatePath(`/orders/${orderId}`)
  return { success: true }
}

export async function cancelOrderAction(orderId: string) {
  const user = await requireUser()

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  })
  if (!order || order.userId !== user.id) {
    return { error: '订单不存在' }
  }
  if (order.status !== 'PENDING' && order.status !== 'PAID') {
    return { error: '当前状态不可取消' }
  }

  await prisma.$transaction(async (tx) => {
    // 回补库存
    for (const item of order.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      })
    }
    // 改状态
    await tx.order.update({
      where: { id: orderId },
      data: { status: 'CANCELLED' },
    })
  })

  revalidatePath(`/orders/${orderId}`)
  return { success: true }
}
