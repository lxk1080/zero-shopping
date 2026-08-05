# M3 — 购物车模块详细设计

> 实施阶段：P3 | 依赖：M1（需要 session 和 guestToken）

---

## 1. 功能范围

| 功能 | 说明 |
|------|------|
| 添加商品到购物车 | 游客和登录用户均可 |
| 修改数量 | +/- 按钮，最小 1 |
| 删除商品 | 单行删除按钮 |
| 游客购物车 | guest_cart cookie 标识 |
| 登录合并 | 登录时游客购物车自动合并到用户购物车 |
| 购物车数量角标 | Header 实时显示 |

---

## 2. guestToken 方案

### 2.1 游客标识生成与读取

```typescript
// lib/guest.ts
import { cookies } from 'next/headers'
import { randomUUID } from 'crypto'

const GUEST_COOKIE = 'guest_cart'

export async function getGuestToken(): Promise<string> {
  const cookieStore = await cookies()
  let token = cookieStore.get(GUEST_COOKIE)?.value
  if (!token) {
    token = randomUUID()
    cookieStore.set(GUEST_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30, // 30 天
      path: '/',
    })
  }
  return token
}

export async function getCartOwner(): Promise<
  { type: 'user'; userId: string } | { type: 'guest'; guestToken: string } | null
> {
  const user = await getSession()
  if (user) return { type: 'user', userId: user.id }
  const token = (await cookies()).get(GUEST_COOKIE)?.value
  if (token) return { type: 'guest', guestToken: token }
  return null // 无 cookie 且未登录（不自动生成，避免创建无用 token）
}

export async function removeGuestToken() {
  (await cookies()).delete(GUEST_COOKIE)
}
```

### 2.2 购物车数据读取

```typescript
// Server Component 中读取购物车
export async function getCartItems() {
  const owner = await getCartOwner()
  if (!owner) return []

  const where = owner.type === 'user'
    ? { userId: owner.userId }
    : { guestToken: owner.guestToken }

  return prisma.cartItem.findMany({
    where,
    include: {
      product: {
        select: { id: true, name: true, price: true, image: true, stock: true, status: true }
      }
    },
    orderBy: { createdAt: 'asc' },
  })
}

export async function getCartCount() {
  const owner = await getCartOwner()
  if (!owner) return 0

  const where = owner.type === 'user'
    ? { userId: owner.userId }
    : { guestToken: owner.guestToken }

  return prisma.cartItem.count({ where })
}
```

---

## 3. Server Actions (`lib/actions/cart.ts`)

### 3.1 addToCartAction

```
输入：productId, quantity(默认1)
校验：商品存在、status=ACTIVE、stock >= quantity
逻辑：
  ├── 游客 → getGuestToken() → upsert CartItem(guestToken, productId)
  │                         新加则创建，已存在则 quantity += 1
  ├── 登录 → upsert CartItem(userId, productId)
  │         已存在则 quantity += 1
  └── revalidatePath('/cart'), revalidatePath('/products/[id]')
```

### 3.2 updateCartItemAction

```
输入：itemId, newQuantity
权限：校验该 CartItem 属于当前用户或 guestToken
逻辑：
  ├── newQuantity <= 0 → 删除该行
  ├── newQuantity > stock → 返回 error
  └── prisma.cartItem.update({ quantity: newQuantity })
```

### 3.3 removeCartItemAction

```
输入：itemId
权限：同 updateCartItemAction
逻辑：prisma.cartItem.delete({ where: { id: itemId } })
```

### 3.4 clearCartAction

```
权限：当前用户或 guestToken
逻辑：prisma.cartItem.deleteMany({ where: { userId: xxx } })
使用场景：下单成功后调用
```

---

## 4. 登录合并逻辑（在 `loginAction` 内）

```typescript
// 登录成功后执行
async function mergeGuestCart(userId: string) {
  const guestToken = (await cookies()).get('guest_cart')?.value
  if (!guestToken) return

  const guestItems = await prisma.cartItem.findMany({
    where: { guestToken },
  })

  if (guestItems.length === 0) {
    // 删除空 cookie
    (await cookies()).delete('guest_cart')
    return
  }

  await prisma.$transaction(async (tx) => {
    for (const item of guestItems) {
      // 检查用户是否已有该商品
      const existing = await tx.cartItem.findFirst({
        where: { userId, productId: item.productId },
      })
      if (existing) {
        // 合并数量
        await tx.cartItem.update({
          where: { id: existing.id },
          data: { quantity: existing.quantity + item.quantity },
        })
      } else {
        // 转移归属
        await tx.cartItem.update({
          where: { id: item.id },
          data: { userId, guestToken: null },
        })
      }
    }
  })

  (await cookies()).delete('guest_cart')
}
```

---

## 5. 页面设计

### 5.1 购物车页 (`app/(store)/cart/page.tsx`)

- **Server Component** 主体
- 调用 `getCartItems()` 获取列表

**页面布局：**
```
┌──────────────────────────────────┐
│  购物车（N 件）                    │
├──────────────────────────────────┤
│  ┌──────┬───────────────────┐    │
│  │ 图片  │ 商品名             │    │
│  │      │ 单价：¥xx.xx       │    │
│  │      │ [- 数量 +] 删除    │    │
│  └──────┴───────────────────┘    │
│  ┌──────┬───────────────────┐    │
│  │ ...  │ ...               │    │
│  └──────┴───────────────────┘    │
├──────────────────────────────────┤
│  合计：¥xxx.xx                    │
│  [去结算]  （需登录才能点击）       │
└──────────────────────────────────┘
```

- 空态：`<Empty message="购物车是空的" link="/" linkText="去逛逛" />`

### 5.2 CartItemRow (`components/store/CartItemRow.tsx`)

- **Client Component**（操作按钮）
- 数量 +/- 按钮：`updateCartItemAction(itemId, quantity ± 1)`
- 数量直接输入框（可选）：防抖更新
- 删除按钮：`removeCartItemAction(itemId)`
- 显示：图片、名称、单价、小计
- 商品已下架或库存不足时，显示警告

### 5.3 结算按钮

- 未登录 → 点击跳 `/login?next=/checkout`
- 已登录 → 点击跳 `/checkout`
- 空购物车 → 按钮禁用

---

## 6. 鉴权说明

购物车的鉴权基于**数据归属**，不是路由拦截：

| 操作 | 鉴权方式 |
|------|----------|
| 查看购物车 | `getCartItems()` 自动按 userId 或 guestToken 查询 |
| 修改/删除 | 操作前校验 `cartItem.userId === session.userId` 或 `cartItem.guestToken === cookieValue` |
| 登录合并 | 在 `loginAction` 事务内，user 刚登录，直接操作其 guestToken 数据 |

---

## 7. 验收清单

- [ ] 游客点击"加入购物车" → 生成 guest_cart cookie → 购物车有数据
- [ ] 游客购物车页展示正确，数量修改/删除正常
- [ ] 游客刷新页面后购物车数据仍在（cookie 30 天有效）
- [ ] 游客登录 → 购物车合并到用户账户，cookie 被清除
- [ ] 游客登录前有商品 A × 2，用户已有 A × 1 → 合并后 A × 3
- [ ] 登录用户加购正常，跨设备同步（同一账户）
- [ ] Header 购物车角标数量正确
- [ ] 库存不足时加购/set 数量给出提示
- [ ] 商品下架后，购物车中对应行显示"已下架"警告
