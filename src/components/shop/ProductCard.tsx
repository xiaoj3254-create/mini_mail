import Link from "next/link";

interface ProductCardProps {
  product: {
    id: number;
    name: string;
    price: number;
    stock: number;
    images: string[];
    category?: { id: number; name: string; slug: string } | null;
  };
}

export default function ProductCard({ product }: ProductCardProps) {
  const image = product.images[0] || "/globe.svg";

  return (
    <Link
      href={`/products/${product.id}`}
      className="group block rounded-lg border border-gray-200 bg-white hover:shadow-md transition-shadow"
    >
      <div className="aspect-square overflow-hidden rounded-t-lg bg-gray-100">
        <img
          src={image}
          alt={product.name}
          className="h-full w-full object-cover group-hover:scale-105 transition-transform"
        />
      </div>
      <div className="p-4">
        <h3 className="text-sm font-medium text-gray-900 line-clamp-1">
          {product.name}
        </h3>
        {product.category && (
          <span className="mt-1 inline-block rounded bg-blue-50 px-2 py-0.5 text-xs text-blue-600">
            {product.category.name}
          </span>
        )}
        <div className="mt-2 flex items-center justify-between">
          <span className="text-lg font-bold text-red-500">
            ¥{product.price.toFixed(2)}
          </span>
          {product.stock === 0 ? (
            <span className="text-xs text-gray-400">已售罄</span>
          ) : (
            <span className="text-xs text-gray-400">库存 {product.stock}</span>
          )}
        </div>
      </div>
    </Link>
  );
}