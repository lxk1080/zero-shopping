import { z } from 'zod'

export const registerSchema = z.object({
  name: z.string().min(2, '昵称至少2个字符').max(20, '昵称最多20个字符'),
  email: z.string().email('请输入正确的邮箱地址'),
  password: z.string().min(6, '密码至少6个字符').max(50, '密码最多50个字符'),
})

export const loginSchema = z.object({
  email: z.string().min(1, '请输入邮箱'),
  password: z.string().min(1, '请输入密码'),
})

export const checkoutSchema = z.object({
  name: z.string().min(2, '姓名至少2个字符').max(20, '姓名最多20个字符'),
  phone: z.string().regex(/^1[3-9]\d{9}$/, '请输入正确的手机号'),
  address: z.string().min(5, '地址至少5个字符').max(100, '地址最多100个字符'),
  remark: z.string().max(200, '备注最多200个字符').optional(),
})

export const productSchema = z.object({
  name: z.string().min(2, '商品名称至少2个字符').max(50, '商品名称最多50个字符'),
  slug: z.string().min(1, 'Slug不能为空').regex(/^[a-z0-9-]+$/, 'Slug只能包含小写字母、数字和连字符'),
  categoryId: z.string().min(1, '请选择分类'),
  price: z.number({ invalid_type_error: '请输入价格' }).positive('价格必须大于0'),
  stock: z.number({ invalid_type_error: '请输入库存' }).int('库存必须为整数').nonnegative('库存不能为负数'),
  image: z.string().min(1, '请上传商品图片'),
  description: z.string().max(1000, '描述最多1000个字符').optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']),
})

export const categorySchema = z.object({
  name: z.string().min(1, '分类名称不能为空').max(20, '分类名称最多20个字符'),
  slug: z.string().min(1, 'Slug不能为空').regex(/^[a-z0-9-]+$/, 'Slug只能包含小写字母、数字和连字符'),
  sort: z.number({ invalid_type_error: '请输入排序号' }).int().nonnegative(),
})
