import { prisma } from "@/lib/prisma";
import { sumItemCount } from "@/lib/orders";
import OrderStatusBadge from "@/components/shop/OrderStatusBadge";
import OrderStatusButtons from "@/components/admin/OrderStatusButtons";

// 订单管理：Server 列表容器 + Client 状态流转按钮（layout 已做 ADMIN 校验）
export default async function AdminOrdersPage() {
  const orders = await prisma.order.findMany({
    include: {
      user: { select: { id: true, email: true, name: true } },
      items: { select: { quantity: true } },
    },
    orderBy: { id: "desc" },
  });

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">订单管理</h1>

      <p className="mb-4 text-sm text-gray-500">共 {orders.length} 笔订单</p>

      {orders.length === 0 ? (
        <div className="py-20 text-center text-gray-400">暂无订单</div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">订单号</th>
                <th className="px-4 py-3">用户</th>
                <th className="px-4 py-3 text-right">金额</th>
                <th className="px-4 py-3 text-center">件数</th>
                <th className="px-4 py-3">状态</th>
                <th className="px-4 py-3">下单时间</th>
                <th className="px-4 py-3">操作</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr
                  key={o.id}
                  className={`border-b last:border-0 hover:bg-gray-50 ${
                    o.status === "PENDING" ? "bg-yellow-50/60" : ""
                  }`}
                >
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">#{o.id}</td>
                  <td className="px-4 py-3">{o.user?.email ?? "已删除用户"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    ¥{o.totalAmount.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-center">{sumItemCount(o.items)}</td>
                  <td className="px-4 py-3">
                    <OrderStatusBadge status={o.status} />
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {o.createdAt.toLocaleString("zh-CN")}
                  </td>
                  <td className="px-4 py-3">
                    <OrderStatusButtons orderId={o.id} status={o.status} />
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
