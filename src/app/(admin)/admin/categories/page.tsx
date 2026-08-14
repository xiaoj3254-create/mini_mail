import { prisma } from "@/lib/prisma";
import CategoryForm from "@/components/admin/CategoryForm";
import DeleteButton from "@/components/admin/DeleteButton";

// 分类管理：Server 列表容器 + Client 新增表单/删除按钮（layout 已做 ADMIN 校验）
export default async function AdminCategoriesPage() {
  const categories = await prisma.category.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { id: "asc" },
  });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">分类管理</h1>
        <CategoryForm />
      </div>

      <p className="mb-4 text-sm text-gray-500">共 {categories.length} 个分类</p>

      {categories.length === 0 ? (
        <div className="py-20 text-center text-gray-400">暂无分类</div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">分类</th>
                <th className="px-4 py-3">标识 slug</th>
                <th className="px-4 py-3">描述</th>
                <th className="px-4 py-3 text-center">商品数</th>
                <th className="px-4 py-3">操作</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">{c.name}</p>
                    <p className="text-xs text-gray-400">ID: {c.id}</p>
                  </td>
                  <td className="px-4 py-3">
                    <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">
                      {c.slug}
                    </code>
                  </td>
                  <td className="max-w-xs truncate px-4 py-3 text-gray-600">
                    {c.description ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-center tabular-nums">
                    {c._count.products}
                  </td>
                  <td className="px-4 py-3">
                    <DeleteButton
                      url={`/api/admin/categories/${c.id}`}
                      message="确定删除该分类吗？"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
