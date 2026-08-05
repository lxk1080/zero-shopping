'use client'

import { useActionState } from 'react'
import { createOrderAction } from '@/lib/actions/order'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export function CheckoutForm() {
  const [state, dispatch] = useActionState(createOrderAction, null)

  return (
    <form action={dispatch} className="space-y-4">
      <h2 className="text-sm font-medium text-zinc-500">收货信息</h2>

      {state?.error && (
        <div className="bg-red-50 text-red-600 text-sm rounded-lg px-3 py-2">{state.error}</div>
      )}

      <div>
        <label htmlFor="name" className="block text-xs text-zinc-500 mb-1">收货人</label>
        <Input id="name" name="name" required placeholder="姓名" />
      </div>

      <div>
        <label htmlFor="phone" className="block text-xs text-zinc-500 mb-1">手机号</label>
        <Input id="phone" name="phone" required placeholder="11位手机号" />
      </div>

      <div>
        <label htmlFor="address" className="block text-xs text-zinc-500 mb-1">地址</label>
        <Input id="address" name="address" required placeholder="详细地址" />
      </div>

      <div>
        <label htmlFor="remark" className="block text-xs text-zinc-500 mb-1">备注（可选）</label>
        <Input id="remark" name="remark" placeholder="选填" />
      </div>

      <Button type="submit" className="w-full" size="lg">
        提交订单
      </Button>
    </form>
  )
}
