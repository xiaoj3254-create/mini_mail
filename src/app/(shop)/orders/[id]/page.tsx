import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getOrderDetail } from "@/lib/orders";
import { MEMBERSHIP_TIERS } from "@/lib/membership";
import OrderStatusBadge from "@/components/shop/OrderStatusBadge";
import OrderActions from "@/components/shop/OrderActions";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const id = parseInt((await params).id);
  if (isNaN(id)) notFound();

  const order = await getOrderDetail(session.userId, id);
  if (!order) notFound();

  const tier = MEMBERSHIP_TIERS.find((t) => t.level === order.membershipLevel);
  const discountText = order.discountRate >= 1 ? "无折扣" : `${(order.discountRate * 10).toFixed(1)} 折`;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-2 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">订单 #{order.id}</h1>
        <OrderStatusBadge status={order.status} />
      </div>
      <p className="mb-6 text-sm text-gray-400">
        下单时间：{new Date(order.createdAt).toLocaleString("zh-CN")}
      </p>

      {/* 商品明细 */}
      <div className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
        {order.items.map((item) => (
          <div key={item.id} className="flex items-center justify-between px-4 py-3">
            <span className="text-gray-900">{item.productName}</span>
            <span className="text-sm text-gray-500">
              ¥{item.price.toFixed(2)} × {item.quantity}
            </span>
            <span className="font-medium text-gray-900">
              ¥{(item.price * item.quantity).toFixed(2)}
            </span>
          </div>
        ))}
      </div>

      {/* 金额合计 */}
      <div className="mt-4 rounded-lg border border-gray-200 bg-white p-4 text-sm">
        <div className="flex justify-between py-1">
          <span className="text-gray-500">商品原价</span>
          <span>¥{order.originalAmount.toFixed(2)}</span>
        </div>
        <div className="flex justify-between py-1">
          <span className="text-gray-500">会员折扣</span>
          <span>{discountText}</span>
        </div>
        <div className="flex justify-between py-1">
          <span className="text-gray-500">会员等级</span>
          <span>{tier?.name ?? `级别${order.membershipLevel}`}</span>
        </div>
        <div className="mt-1 flex justify-between border-t border-gray-100 pt-2">
          <span className="font-medium text-gray-900">实付金额</span>
          <span className="text-lg font-bold text-red-500">¥{order.totalAmount.toFixed(2)}</span>
        </div>
      </div>

      {/* 操作区 */}
      <div className="mt-6 flex justify-end">
        <OrderActions orderId={order.id} status={order.status} />
      </div>
    </div>
  );
}
