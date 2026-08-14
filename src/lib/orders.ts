import { prisma } from "@/lib/prisma";
import { computeMembership } from "@/lib/membership";
import type { Order, OrderItem, Prisma } from "@prisma/client";

/** 业务错误：下单/支付/取消中可预期的错误，由路由层转成 4xx */
export class OrderError extends Error {}

/** 合法状态流转：key = 当前状态，value = 允许的目标状态（只能前进，不能倒退/复活） */
export const ORDER_TRANSITIONS: Record<string, string[]> = {
  PENDING: ["PAID", "CANCELLED"],
  PAID: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

/** 判断 from → to 是否是一次合法流转 */
export function canTransition(from: string, to: string): boolean {
  return (ORDER_TRANSITIONS[from] ?? []).includes(to);
}

/** 商品总件数（多个页面/接口复用，避免各自 reduce 产生分歧） */
export function sumItemCount(items: { quantity: number }[]): number {
  return items.reduce((sum, i) => sum + i.quantity, 0);
}

/** 归还订单占用的库存（事务 tx 内调用；商品已删除则跳过） */
export async function restoreStockForOrder(
  tx: Prisma.TransactionClient,
  items: { productId: number | null; quantity: number }[]
): Promise<void> {
  await Promise.all(
    items
      .filter((i) => i.productId !== null)
      .map((i) =>
        tx.product.update({
          where: { id: i.productId as number },
          data: { stock: { increment: i.quantity } },
        })
      )
  );
}

/** 订单状态 → UI 展示（中文标签 + Tailwind 配色） */
export const ORDER_STATUS: Record<string, { label: string; className: string }> = {
  PENDING:   { label: "待付款", className: "bg-yellow-100 text-yellow-700" },
  PAID:      { label: "已支付", className: "bg-blue-100 text-blue-700" },
  SHIPPED:   { label: "已发货", className: "bg-purple-100 text-purple-700" },
  DELIVERED: { label: "已完成", className: "bg-green-100 text-green-700" },
  CANCELLED: { label: "已取消", className: "bg-gray-100 text-gray-700" },
};

/** 订单明细项（前端消费结构） */
export interface OrderItemDto {
  id: number;
  productId: number | null;
  productName: string;
  price: number;
  quantity: number;
}

/** 订单 DTO（列表/详情共用） */
export interface OrderDto {
  id: number;
  status: string;
  originalAmount: number;
  discountRate: number;
  totalAmount: number;
  membershipLevel: number;
  createdAt: string;
  updatedAt: string;
  items: OrderItemDto[];
  itemCount: number; // 商品总件数
}

/** 把 Prisma 订单行转成 DTO（createdAt 转 ISO 字符串，附带商品总件数） */
export function toOrderDto(order: Order & { items: OrderItem[] }): OrderDto {
  return {
    id: order.id,
    status: order.status,
    originalAmount: order.originalAmount,
    discountRate: order.discountRate,
    totalAmount: order.totalAmount,
    membershipLevel: order.membershipLevel,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    items: order.items.map((it) => ({
      id: it.id,
      productId: it.productId,
      productName: it.productName,
      price: it.price,
      quantity: it.quantity,
    })),
    itemCount: sumItemCount(order.items),
  };
}

/** 当前用户的订单列表（倒序） */
export async function getOrderList(userId: number): Promise<OrderDto[]> {
  const orders = await prisma.order.findMany({
    where: { userId },
    include: { items: true },
    orderBy: { id: "desc" },
  });
  return orders.map(toOrderDto);
}

/** 订单详情（带归属校验：不是自己的订单返回 null） */
export async function getOrderDetail(userId: number, orderId: number): Promise<OrderDto | null> {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: { items: true },
  });
  return order ? toOrderDto(order) : null;
}

/** 下单金额计算：原价合计 → 按用户累计消费重算会员等级并应用折扣 */
export function calcOrderAmounts(
  items: { price: number; quantity: number }[],
  totalSpent: number
) {
  const originalAmount = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const tier = computeMembership(totalSpent);
  const totalAmount = Math.round(originalAmount * tier.discountRate * 100) / 100;
  return {
    originalAmount,
    discountRate: tier.discountRate,
    membershipLevel: tier.level,
    totalAmount,
  };
}
