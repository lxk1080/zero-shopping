/** DB 分 → 显示元 */
export function formatPrice(cents: number): string {
  return `¥${(cents / 100).toFixed(2)}`
}

export const PAGE_SIZE_STORE = 12
export const PAGE_SIZE_ADMIN = 20

export const SORT_OPTIONS = [
  { value: 'new', label: '最新' },
  { value: 'price_asc', label: '价格 ↑' },
  { value: 'price_desc', label: '价格 ↓' },
  { value: 'sales', label: '销量' },
] as const

export type SortValue = (typeof SORT_OPTIONS)[number]['value']

export function getSortOrderBy(sort?: string) {
  switch (sort) {
    case 'price_asc': return { price: 'asc' as const }
    case 'price_desc': return { price: 'desc' as const }
    case 'sales': return { sales: 'desc' as const }
    default: return { createdAt: 'desc' as const }
  }
}
