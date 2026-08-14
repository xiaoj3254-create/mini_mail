import { getProducts, getCategoriesWithCount, parseProductPage } from "@/lib/products";
import { parseImages } from "@/lib/images";
import ProductCard from "@/components/shop/ProductCard";
import SearchBar from "@/components/shop/SearchBar";
import CategoryFilter from "@/components/shop/CategoryFilter";
import Pagination from "@/components/ui/Pagination";

interface ProductsPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const { search, category, page } = parseProductPage(params);

  const [productResult, categories] = await Promise.all([
    getProducts({ search, category, page }),
    getCategoriesWithCount(),
  ]);

  const { data: products, total, totalPages } = productResult;

  const searchParamsRecord: Record<string, string> = {};
  if (search) searchParamsRecord.search = search;
  if (category) searchParamsRecord.category = category;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">商品列表</h1>

      <div className="mb-6 space-y-4">
        <SearchBar />
        <CategoryFilter categories={categories} />
      </div>

      <p className="mb-4 text-sm text-gray-500">共 {total} 件商品</p>

      {products.length === 0 ? (
        <div className="py-20 text-center text-gray-400">暂无商品</div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={{
                id: p.id,
                name: p.name,
                price: p.price,
                stock: p.stock,
                images: parseImages(p.images),
                category: p.category,
              }}
            />
          ))}
        </div>
      )}

      <div className="mt-8">
        <Pagination page={page} totalPages={totalPages} searchParams={searchParamsRecord} />
      </div>
    </div>
  );
}