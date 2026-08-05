import { prisma } from '@/lib/prisma'
import { CategoryForm } from './CategoryForm'
import { DeleteCatButton } from './DeleteCatButton'

export default async function AdminCategoriesPage() {
  const categories = await prisma.category.findMany({ orderBy: { sort: 'asc' } })

  return (
    <div className="max-w-lg space-y-4">
      <h1 className="text-xl font-bold text-zinc-900">分类管理</h1>

      {/* Add new */}
      <CategoryForm />

      {/* List */}
      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        {categories.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-zinc-400">暂无分类</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-100 text-zinc-500 text-xs">
                <th className="text-left px-4 py-2 font-medium w-16">排序</th>
                <th className="text-left px-4 py-2 font-medium">名称</th>
                <th className="text-left px-4 py-2 font-medium">Slug</th>
                <th className="text-right px-4 py-2 font-medium w-24">操作</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.id} className="border-b border-zinc-50 last:border-0">
                  <td className="px-4 py-2 text-zinc-500">{cat.sort}</td>
                  <td className="px-4 py-2 text-zinc-900">{cat.name}</td>
                  <td className="px-4 py-2 text-zinc-400 font-mono text-xs">{cat.slug}</td>
                  <td className="px-4 py-2 text-right">
                    <DeleteCatButton id={cat.id} name={cat.name} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
