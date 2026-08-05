// ===== 枚举类型（与 Prisma schema 同步） =====
export type Role = 'USER' | 'ADMIN'
export type ProductStatus = 'ACTIVE' | 'INACTIVE'
export type OrderStatus = 'PENDING' | 'PAID' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED'

// ===== 查询参数 =====
export type ProductQuery = {
  category?: string
  sort?: 'new' | 'price_asc' | 'price_desc' | 'sales'
  page?: number
  q?: string
}

// ===== 分页 =====
export type PaginatedResult<T> = {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

// ===== Server Action 返回 =====
export type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string }
