import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getCartItems } from "@/lib/cart";
import CartItemRow from "@/components/shop/CartItemRow";
import SubmitOrderButton from "@/components/shop/SubmitOrderButton";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  const session = await getSession();
  const userId = session?.userId;
  const items = userId ? await getCartItems(userId) : [];

  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">购物车</h1>

      {items.length === 0 ? (
        <div className="py-20 text-center">
          <p className="mb-4 text-gray-400">购物车是空的</p>
          <Link
            href="/products"
            className="text-blue-600 hover:underline"
          >
            去逛逛 →
          </Link>
        </div>
      ) : (
        <>
          <div className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
            {items.map((item) => (
              <CartItemRow key={item.id} item={item} />
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between rounded-lg border border-gray-200 bg-white p-4">
            <div>
              <p className="text-sm text-gray-500">共 {totalCount} 件商品</p>
              <p className="text-lg font-bold text-gray-900">
                总价：
                <span className="text-red-500">¥{total.toFixed(2)}</span>
              </p>
            </div>
            <SubmitOrderButton />
          </div>
        </>
      )}
    </div>
  );
}
