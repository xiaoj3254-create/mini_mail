import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getOrderList } from "@/lib/orders";
import OrderStatusBadge from "@/components/shop/OrderStatusBadge";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const orders = await getOrderList(session.userId);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">我的订单</h1>

      {orders.length === 0 ? (
        <div className="py-20 text-center">
          <p className="mb-4 text-gray-400">暂无订单</p>
          <Link href="/products" className="text-blue-600 hover:underline">
            去逛逛 →
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
          {orders.map((o) => (
            <Link
              key={o.id}
              href={`/orders/${o.id}`}
              className="flex items-center justify-between px-4 py-3 hover:bg-gray-50"
            >
              <div>
                <p className="font-medium text-gray-900">订单 #{o.id}</p>
                <p className="text-sm text-gray-400">
                  {new Date(o.createdAt).toLocaleString("zh-CN")} · {o.itemCount} 件商品
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-gray-900">¥{o.totalAmount.toFixed(2)}</span>
                <OrderStatusBadge status={o.status} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
