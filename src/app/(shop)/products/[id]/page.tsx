import { notFound } from "next/navigation";
import Link from "next/link";
import { getProductById } from "@/lib/products";
import { parseImages } from "@/lib/images";
import AddToCartButton from "@/components/shop/AddToCartButton";

interface ProductDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { id } = await params;
  const productId = parseInt(id);

  if (isNaN(productId)) notFound();

  const product = await getProductById(productId);

  if (!product) notFound();

  const images: string[] = parseImages(product.images);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <nav className="mb-6 text-sm text-gray-500">
        <Link href="/products" className="hover:text-blue-600">商品列表</Link>
        <span className="mx-2">/</span>
        {product.category && (
          <>
            <Link href={`/products?category=${product.category.slug}`} className="hover:text-blue-600">
              {product.category.name}
            </Link>
            <span className="mx-2">/</span>
          </>
        )}
        <span className="text-gray-900">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-xl bg-gray-100">
          {images[0] ? (
            <img src={images[0]} alt={product.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-gray-400">暂无图片</div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          {product.category && (
            <span className="inline-block w-fit rounded bg-blue-50 px-3 py-1 text-sm text-blue-600">
              {product.category.name}
            </span>
          )}
          <h1 className="text-2xl font-bold text-gray-900">{product.name}</h1>
          <div className="text-3xl font-bold text-red-500">¥{product.price.toFixed(2)}</div>

          <div className="border-t pt-4">
            <p className="text-sm text-gray-500">
              库存状态：
              {product.stock > 0 ? (
                <span className="text-green-600">有货（{product.stock} 件）</span>
              ) : (
                <span className="text-red-500">已售罄</span>
              )}
            </p>
          </div>

          <div className="border-t pt-4">
            <AddToCartButton
              productId={product.id}
              productName={product.name}
              price={product.price}
              image={images[0] || ""}
              stock={product.stock}
            />
          </div>

          <div className="border-t pt-4">
            <h2 className="mb-2 text-sm font-medium text-gray-700">商品描述</h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-600">
              {product.description}
            </p>
          </div>
        </div>
      </div>

      {images.length > 1 && (
        <div className="mt-8">
          <h2 className="mb-4 text-lg font-medium text-gray-900">商品图片</h2>
          <div className="grid grid-cols-4 gap-4">
            {images.map((img, i) => (
              <div key={i} className="aspect-square overflow-hidden rounded-lg bg-gray-100">
                <img src={img} alt={`${product.name} ${i + 1}`} className="h-full w-full object-cover" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}