'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/auth'
import { productSchema, categorySchema } from '@/lib/validations'

// ========== 商品 ==========

export async function createProductAction(
  prevState: { error?: string } | null,
  formData: FormData,
) {
  await requireAdmin()

  const raw = {
    name: formData.get('name')?.toString() || '',
    slug: formData.get('slug')?.toString() || '',
    categoryId: formData.get('categoryId')?.toString() || '',
    price: Number(formData.get('price') || 0),
    stock: Number(formData.get('stock') || 0),
    image: formData.get('image')?.toString() || '',
    description: formData.get('description')?.toString() || '',
    status: (formData.get('status')?.toString() || 'ACTIVE') as 'ACTIVE' | 'INACTIVE',
  }

  const parsed = productSchema.safeParse(raw)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  await prisma.product.create({
    data: { ...parsed.data, price: Math.round(parsed.data.price * 100) }, // 元→分
  })

  revalidatePath('/')
  revalidatePath('/admin/products')
  redirect('/admin/products')
}

export async function updateProductAction(
  prevState: { error?: string } | null,
  formData: FormData,
) {
  await requireAdmin()

  const id = formData.get('id')?.toString() || ''

  const raw = {
    name: formData.get('name')?.toString() || '',
    slug: formData.get('slug')?.toString() || '',
    categoryId: formData.get('categoryId')?.toString() || '',
    price: Number(formData.get('price') || 0),
    stock: Number(formData.get('stock') || 0),
    image: formData.get('image')?.toString() || '',
    description: formData.get('description')?.toString() || '',
    status: (formData.get('status')?.toString() || 'ACTIVE') as 'ACTIVE' | 'INACTIVE',
  }

  const parsed = productSchema.safeParse(raw)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  await prisma.product.update({
    where: { id },
    data: { ...parsed.data, price: Math.round(parsed.data.price * 100) },
  })

  revalidatePath('/')
  revalidatePath('/admin/products')
  revalidatePath(`/products/${id}`)
  redirect('/admin/products')
}

export async function deleteProductAction(productId: string) {
  await requireAdmin()

  try {
    await prisma.product.delete({ where: { id: productId } })
  } catch {
    // 有关联订单则下架
    await prisma.product.update({
      where: { id: productId },
      data: { status: 'INACTIVE' },
    })
  }

  revalidatePath('/admin/products')
  revalidatePath('/')
  return { success: true }
}

// ========== 分类 ==========

export async function createCategoryAction(
  prevState: { error?: string } | null,
  formData: FormData,
) {
  await requireAdmin()

  const raw = {
    name: formData.get('name')?.toString() || '',
    slug: formData.get('slug')?.toString() || '',
    sort: Number(formData.get('sort') || 0),
  }
  const parsed = categorySchema.safeParse(raw)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  await prisma.category.create({ data: parsed.data })

  revalidatePath('/admin/categories')
  revalidatePath('/')
  return { success: true }
}

export async function updateCategoryAction(
  prevState: { error?: string } | null,
  formData: FormData,
) {
  await requireAdmin()

  const id = formData.get('id')?.toString() || ''
  const raw = {
    name: formData.get('name')?.toString() || '',
    slug: formData.get('slug')?.toString() || '',
    sort: Number(formData.get('sort') || 0),
  }
  const parsed = categorySchema.safeParse(raw)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  await prisma.category.update({ where: { id }, data: parsed.data })

  revalidatePath('/admin/categories')
  revalidatePath('/')
  return { success: true }
}

export async function deleteCategoryAction(id: string) {
  await requireAdmin()

  const productCount = await prisma.product.count({ where: { categoryId: id } })
  if (productCount > 0) {
    return { error: '该分类下有商品，无法删除' }
  }

  await prisma.category.delete({ where: { id } })

  revalidatePath('/admin/categories')
  revalidatePath('/')
  return { success: true }
}

// ========== 订单 ==========

export async function updateOrderStatusAction(orderId: string, newStatus: string) {
  await requireAdmin()

  const order = await prisma.order.findUnique({ where: { id: orderId } })
  if (!order) return { error: '订单不存在' }

  // 状态流转校验
  const validTransitions: Record<string, string[]> = {
    PENDING: ['PAID', 'CANCELLED'],
    PAID: ['SHIPPED', 'CANCELLED'],
    SHIPPED: ['COMPLETED'],
  }
  const allowed = validTransitions[order.status]
  if (!allowed?.includes(newStatus)) {
    return { error: '不可执行此操作' }
  }

  await prisma.order.update({
    where: { id: orderId },
    data: {
      status: newStatus,
      ...(newStatus === 'PAID' ? { paidAt: new Date() } : {}),
    },
  })

  revalidatePath(`/admin/orders/${orderId}`)
  revalidatePath('/admin/orders')
  return { success: true }
}
