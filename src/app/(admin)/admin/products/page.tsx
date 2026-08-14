import { prisma } from "@/lib/prisma";
import { parseImages } from "@/lib/images";
import ProductForm from "@/components/admin/ProductForm";
import DeleteButton from "@/components/admin/DeleteButton";

// 商品管理：Server 列表容器 + Client 表单/删除按钮（layout 已做 ADMIN 校验）
export default async function AdminProductsPage() {
  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      include: { category: { select: { id: true, name: true } } },
      orderBy: { id: "desc" },
    }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">商品管理</h1>
        <ProductForm categories={categories} />
      </div>

      <p className="mb-4 text-sm text-gray-500">共 {products.length} 件商品</p>

      {products.length === 0 ? (
        <div className="py-20 text-center text-gray-400">暂无商品</div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">商品</th>
                <th className="px-4 py-3">分类</th>
                <th className="px-4 py-3 text-right">价格</th>
                <th className="px-4 py-3 text-right">库存</th>
                <th className="px-4 py-3">操作</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const images = parseImages(p.images);
                return (
                  <tr key={p.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {images.length > 0 ? (
                          <img
                            src={images[0]}
                            alt={p.name}
                            className="h-12 w-12 rounded-lg border border-gray-100 object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-400">
                            无图
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-gray-900">{p.name}</p>
                          <p className="text-xs text-gray-400">ID: {p.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">{p.category?.name ?? "-"}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      ¥{p.price.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {p.stock <= 0 ? (
                        <span className="font-semibold text-red-600">缺货</span>
                      ) : p.stock <= 5 ? (
                        <span className="text-orange-600">{p.stock} · 低库存</span>
                      ) : (
                        p.stock
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-4">
                        <ProductForm
                          categories={categories}
                          initial={{
                            id: p.id,
                            name: p.name,
                            description: p.description,
                            price: p.price,
                            stock: p.stock,
                            images,
                            categoryId: p.categoryId,
                          }}
                        />
                        <DeleteButton
                          url={`/api/admin/products/${p.id}`}
                          message="确定删除该商品吗？"
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
