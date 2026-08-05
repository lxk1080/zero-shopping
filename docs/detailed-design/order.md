# M4 — 订单模块详细设计

> 实施阶段：P4 | 依赖：M3（下单后清空购物车）

---

## 1. 功能范围

| 功能 | 路由 | 认证 |
|------|------|------|
| 结算页面 | `/checkout` | 必须登录 |
| 创建订单 | Server Action | 必须登录 |
| 订单列表 | `/orders` | 必须登录 |
| 订单详情 | `/orders/[id]` | 必须登录（归属校验） |
| 模拟支付 | Server Action | 订单归属人 |
| 取消订单 | Server Action | 订单归属人 |

---

## 2. 下单流程

```
用户 → 购物车页 [去结算] → /checkout
  │
  ├── Server Component：读取当前用户购物车
  │   ├── 购物车为空 → redirect('/cart')
  │   └── 展示商品清单 + 金额汇总
  │
  ├── CheckoutForm (Client Component)：
  │   填写收货信息 → useActionState(createOrderAction)
  │
  └── createOrderAction (最重要的事务)：
      ├── 1. requireUser()
      ├── 2. zod 校验收货信息
      ├── 3. $transaction：
      │     ├── 读取购物车（含产品当前信息）——锁定读
      │     ├── 校验每件商品：status=ACTIVE && stock >= quantity
      │     ├── 每件商品：stock -= quantity, sales += quantity
      │     ├── 生成订单号：MM + yyyyMMddHHmmss + 4位随机数
      │     ├── 创建 Order（快照收货信息、总金额）
      │     ├── 批量创建 OrderItem（快照商品名/图/价格）
      │     └── 清空用户购物车
      ├── 4. revalidatePath('/cart', '/orders', '/products/...')
      └── 5. redirect('/orders/' + orderId)
```

### 2.1 订单号生成

```typescript
function generateOrderNo(): string {
  const now = new Date()
  const prefix = 'MM'
  const date = now.toISOString().slice(0, 10).replace(/-/g, '').slice(2) // 260805
  const time = now.toTimeString().slice(0, 8).replace(/:/g, '')           // 143052
  const rand = Math.floor(Math.random() * 9000 + 1000).toString()         // 4位
  return `${prefix}${date}${time}${rand}`
}

// 冲突重试（极低概率）
async function createOrderNo(tx: Prisma.TransactionClient): Promise<string> {
  const orderNo = generateOrderNo()
  const exists = await tx.order.findUnique({ where: { orderNo } })
  if (exists) return createOrderNo(tx)  // 递归重试
  return orderNo
}
```

### 2.2 createOrderAction 事务细节

```typescript
const result = await prisma.$transaction(async (tx) => {
  // 1. 读购物车
  const cartItems = await tx.cartItem.findMany({
    where: { userId: session.user.id },
    include: { product: true },
  })
  if (cartItems.length === 0) throw new Error('购物车为空')

  // 2. 逐项校验
  for (const item of cartItems) {
    if (item.product.status !== 'ACTIVE') {
      throw new Error(`商品「${item.product.name}」已下架`)
    }
    if (item.product.stock < item.quantity) {
      throw new Error(`商品「${item.product.name}」库存不足，当前库存 ${item.product.stock}`)
    }
  }

  // 3. 扣库存 + 增销量
  for (const item of cartItems) {
    await tx.product.update({
      where: { id: item.productId },
      data: {
        stock: { decrement: item.quantity },
        sales: { increment: item.quantity },
      },
    })
  }

  // 4. 计算总金额
  const totalAmount = cartItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  )

  // 5. 创建订单
  const order = await tx.order.create({
    data: {
      orderNo: await createOrderNo(tx),
      userId: session.user.id,
      status: 'PENDING',
      totalAmount,
      receiverName: input.name,
      receiverPhone: input.phone,
      receiverAddr: input.address,
      remark: input.remark || '',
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

  // 6. 清空购物车
  await tx.cartItem.deleteMany({ where: { userId: session.user.id } })

  return order
})
```

---

## 3. Server Actions (`lib/actions/order.ts`)

### 3.1 createOrderAction

```
输入：{ name, phone, address, remark? }
校验：name 2~20, phone 11位数字, address 5~100
逻辑：上述 $transaction
返回：redirect('/orders/' + order.id)
异常：库存不足 / 商品下架 → 返回 error 信息（不回滚页面跳转）
```

### 3.2 payOrderAction（模拟支付）

```
输入：orderId
权限：订单归属人 && status === 'PENDING'
逻辑：prisma.order.update({ status: 'PAID', paidAt: new Date() })
返回：revalidatePath('/orders/[id]')
```

> **模拟支付**：直接置 PAID，不调用任何外部接口。

### 3.3 cancelOrderAction

```
输入：orderId
权限：订单归属人 && status IN ('PENDING', 'PAID')
逻辑：$transaction：
  ├── 订单状态 → CANCELLED
  └── 每件 OrderItem → 对应 Product stock += quantity（回补库存）
返回：revalidatePath('/orders/[id]')
```

> 注意：不是删除订单，是改为 CANCELLED 状态。库存需要回补。

### 3.4 订单操作权限校验

```typescript
async function getOwnOrder(orderId: string) {
  const user = await requireUser()
  const order = await prisma.order.findUnique({ where: { id: orderId } })
  if (!order) throw new Error('订单不存在')
  if (order.userId !== user.id) throw new Error('无权操作')
  return order
}
```

---

## 4. 页面设计

### 4.1 结算页 (`app/(store)/checkout/page.tsx`)

- **Server Component**：读取购物车，空车 redirect
- 展示：商品清单（只读）+ 金额汇总
- **CheckoutForm** (Client Component)：`useActionState(createOrderAction, null)`
- 表单字段：收货人姓名、手机号、地址、备注（可选）
- 提交按钮：`[提交订单]`

### 4.2 订单列表 (`app/(store)/orders/page.tsx`)

- **Server Component**
- `requireUser()` → 查用户所有订单，`orderBy: { createdAt: 'desc' }`
- 分页（pageSize=10）

**每条订单卡片：**
```
┌──────────────────────────────────────────────┐
│  订单号：MM2608051430521234                    │
│  状态：[待支付] / [已支付] / [已取消] ...      │
│  金额：¥xxx.xx   |   商品数：N 件              │
│  时间：2026-08-05 14:30                        │
│                          [查看详情]            │
└──────────────────────────────────────────────┘
```

- 空态：`<Empty message="暂无订单" link="/" linkText="去逛逛" />`

### 4.3 订单详情 (`app/(store)/orders/[id]/page.tsx`)

- **Server Component**
- `getOwnOrder(id)` → 展示完整订单信息

**页面内容：**
1. 订单状态（OrderStatusBadge）
2. 订单号、创建时间、支付时间
3. 商品列表（OrderItem × N）：名称、图片、单价、数量、小计
4. 收货信息：姓名、电话、地址
5. 金额汇总：商品总计
6. 操作按钮：
   - PENDING → [去支付] + [取消订单]
   - PAID → [取消订单]
   - 其他状态 → 无操作按钮

### 4.4 OrderStatusBadge (`components/store/OrderStatusBadge.tsx`)

```typescript
const STATUS_MAP = {
  PENDING:   { label: '待支付', color: 'yellow' },
  PAID:      { label: '已支付', color: 'blue' },
  SHIPPED:   { label: '已发货', color: 'purple' },
  COMPLETED: { label: '已完成', color: 'green' },
  CANCELLED: { label: '已取消', color: 'gray' },
}
```

---

## 5. 校验 Schema

```typescript
export const checkoutSchema = z.object({
  name: z.string().min(2, '姓名至少2个字符').max(20, '姓名最多20个字符'),
  phone: z.string().regex(/^1[3-9]\d{9}$/, '请输入正确的手机号'),
  address: z.string().min(5, '地址至少5个字符').max(100, '地址最多100个字符'),
  remark: z.string().max(200, '备注最多200个字符').optional(),
})
```

---

## 6. 验收清单

- [ ] 购物车有商品 + 已登录 → 点击"去结算" → 进入结算页
- [ ] 填写收货信息 → 提交订单 → 创建成功，跳转订单详情
- [ ] 下单后：库存扣减正确、购物车清空、订单商品快照正确
- [ ] 库存不足时下单 → 返回错误提示
- [ ] 模拟支付：PENDING → PAID，记录 paidAt
- [ ] 取消订单（PENDING/PAID）：状态变 CANCELLED，库存回补
- [ ] 订单列表按时间倒序，分页正常
- [ ] 订单归属校验：用户 A 无法查看用户 B 的订单
- [ ] 收货信息在订单详情中展示正确
