import { prisma } from "@/lib/prisma";
import Link from "next/link";
import StatCard from "@/components/admin/StatCard";
import OrderStatusBadge from "@/components/shop/OrderStatusBadge";
import { sumItemCount } from "@/lib/orders";

// 仪表盘：统计概览 + 最近订单 + 快捷入口（layout 已做 ADMIN 校验）
export default async function AdminDashboardPage() {
  const [productCount, orderCount, pendingCount, salesAgg, recentOrders] =
    await Promise.all([
      prisma.product.count(),
      prisma.order.count(),
      prisma.order.count({
        where: { status: { in: ["PENDING", "PAID", "SHIPPED"] } },
      }),
      prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: { status: { in: ["PAID", "SHIPPED", "DELIVERED"] } },
      }),
      prisma.order.findMany({
        take: 8,
        orderBy: { id: "desc" },
        include: {
          user: { select: { id: true, email: true, name: true } },
          items: { select: { quantity: true } },
        },
      }),
    ]);

  const sales = salesAgg._sum.totalAmount ?? 0;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">仪表盘</h1>

      {/* 统计卡片 */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="商品总数"
          value={productCount}
          hint="全部在售商品"
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
            </svg>
          }
        />
        <StatCard
          label="订单总数"
          value={orderCount}
          hint="全部订单"
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
          }
        />
        <StatCard
          label="待处理订单"
          value={pendingCount}
          hint="待付款 / 已支付 / 已发货"
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <StatCard
          label="总销售额"
          value={`¥${sales.toLocaleString("zh-CN", { maximumFractionDigits: 2 })}`}
          hint="已支付订单合计"
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
      </div>

      {/* 最近订单 + 快捷入口 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900">最近订单</h2>
            <Link href="/admin/orders" className="text-sm text-blue-600 hover:underline">
              查看全部 →
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="rounded-lg border border-gray-200 bg-white py-12 text-center text-sm text-gray-400">
              暂无订单
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                    <th className="px-4 py-3">订单号</th>
                    <th className="px-4 py-3">用户</th>
                    <th className="px-4 py-3">金额</th>
                    <th className="px-4 py-3">件数</th>
                    <th className="px-4 py-3">状态</th>
                    <th className="px-4 py-3">时间</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((o) => (
                    <tr key={o.id} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-gray-500">#{o.id}</td>
                      <td className="px-4 py-3">{o.user?.email ?? "已删除用户"}</td>
                      <td className="px-4 py-3 text-right tabular-nums">¥{o.totalAmount.toFixed(2)}</td>
                      <td className="px-4 py-3 text-center">{sumItemCount(o.items)}</td>
                      <td className="px-4 py-3">
                        <OrderStatusBadge status={o.status} />
                      </td>
                      <td className="px-4 py-3 text-gray-500">
                        {o.createdAt.toLocaleString("zh-CN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 快捷入口 */}
        <div>
          <h2 className="mb-3 text-base font-semibold text-gray-900">快捷入口</h2>
          <div className="space-y-3">
            {[
              { href: "/admin/products", label: "商品管理", desc: "新增、编辑、删除商品" },
              { href: "/admin/orders", label: "订单管理", desc: "查看订单并处理状态流转" },
              { href: "/admin/categories", label: "分类管理", desc: "维护商品分类" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-4 shadow-sm transition hover:border-blue-300 hover:shadow"
              >
                <div>
                  <p className="font-medium text-gray-900">{item.label}</p>
                  <p className="mt-0.5 text-xs text-gray-400">{item.desc}</p>
                </div>
                <span className="text-blue-600">→</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
