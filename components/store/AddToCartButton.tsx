'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { addToCartAction } from '@/lib/actions/cart'

export function AddToCartButton({
  productId,
  className = '',
}: {
  productId: string
  className?: string
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [showFeedback, setShowFeedback] = useState(false)

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setLoading(true)
    const formData = new FormData()
    formData.set('productId', productId)
    formData.set('quantity', '1')
    await addToCartAction(null, formData)
    setLoading(false)
    setShowFeedback(true)
    setTimeout(() => setShowFeedback(false), 1500)
    router.refresh()
  }

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className={`rounded-lg bg-zinc-900 text-white px-4 py-2 text-sm font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50 cursor-pointer ${className}`}
    >
      {loading ? (
        <span className="flex items-center gap-1">
          <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </span>
      ) : showFeedback ? (
        '已加入购物车 ✓'
      ) : (
        '加入购物车'
      )}
    </button>
  )
}
